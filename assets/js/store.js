/* 存储层：localStorage 单键持久化 + 旧存档默认值兜底 + 导出导入
 * 高中理科版：记录每节的掌握度与复习历史（间隔重复）
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};
  var KEY = 'gaokao_selfstudy_v1';

  function defaults() {
    return {
      subject: 'bio',              // 当前学科 bio|phy
      study: {},                   // sid -> { step, learned, mastered, lastReview, box, due }
      stats: {
        daily: {},                 // 'YYYY-MM-DD' -> { learned, reviewed, right, wrong, sec }
        streak: { count: 0, lastDay: '' },
        totals: { learned: 0, reviewed: 0, sessions: 0 }
      },
      quiz: {
        wrong: {},                 // qid -> { count, last, reviewed }  错题本
        stats: { total: 0, right: 0 },
        history: []                // 最近 20 次组卷 {date, mode, total, right}
      },
      settings: {
        goal: 5, showFx: true, theme: 'light',
        ai: { provider: 'deepseek', endpoint: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat', key: '' }
      },
      version: 3
    };
  }

  function fill(obj, def) {
    Object.keys(def).forEach(function (k) {
      if (obj[k] == null) obj[k] = (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k])) ? JSON.parse(JSON.stringify(def[k])) : def[k];
      else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k])) fill(obj[k], def[k]);
    });
    return obj;
  }

  var Store = MC.Store = {
    data: defaults(),

    load: function () {
      try {
        var raw = root.localStorage && root.localStorage.getItem(KEY);
        this.data = raw ? fill(JSON.parse(raw), defaults()) : defaults();
      } catch (e) { this.data = defaults(); }
      return this.data;
    },

    save: function () {
      try { root.localStorage && root.localStorage.setItem(KEY, JSON.stringify(this.data)); }
      catch (e) { MC.Core && MC.Core.toast('存储失败：浏览器禁用了本地存储'); }
    },

    setSubject: function (s) { this.data.subject = s; this.save(); },

    // 取得某节学习记录，不存在则建默认
    rec: function (sid) {
      if (!this.data.study[sid]) {
        this.data.study[sid] = { step: 0, learned: false, mastered: 0, lastReview: '', box: 0, due: '' };
      }
      return this.data.study[sid];
    },

    // 记录一次学习步骤
    setStep: function (sid, step) { var r = this.rec(sid); r.step = Math.max(0, Math.min(3, step)); this.save(); },

    // 标记已学
    markLearned: function (sid) {
      var r = this.rec(sid);
      if (!r.learned) {
        r.learned = true;
        this.data.stats.totals.learned++;
        this._daily().learned++;
      }
      r.lastReview = MC.Core.today();
      this.save();
    },

    // 自评掌握度：0未掌握 1模糊 2掌握；用 box 做间隔重复
    rate: function (sid, level) {
      var r = this.rec(sid);
      var d = this._daily();
      if (level === 2) { r.mastered++; r.box = Math.min(5, r.box + 1); d.right++; }
      else { r.mastered = Math.max(0, r.mastered - 1); r.box = 0; d.wrong++; }
      r.lastReview = MC.Core.today();
      r.due = this._dueDate(r.box);
      this.save();
    },

    _dueDate: function (box) {
      var intervals = [0, 1, 2, 4, 7, 15]; // 天
      var d = new Date();
      d.setDate(d.getDate() + (intervals[box] || 0));
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    },

    _daily: function () {
      var t = MC.Core.today();
      if (!this.data.stats.daily[t]) this.data.stats.daily[t] = { learned: 0, reviewed: 0, right: 0, wrong: 0, sec: 0 };
      // 连续天数
      var st = this.data.stats.streak;
      if (st.lastDay !== t) {
        var y = new Date(); y.setDate(y.getDate() - 1);
        var ystr = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
        st.count = (st.lastDay === ystr) ? st.count + 1 : 1;
        st.lastDay = t;
      }
      return this.data.stats.daily[t];
    },

    // 待复习列表（due <= 今天 且已学）
    dueList: function () {
      var today = MC.Core.today(), out = [];
      Object.keys(this.data.study).forEach(function (sid) {
        var r = this.data.study[sid];
        if (r.learned && r.due && r.due <= today) out.push(sid);
      }, this);
      return out;
    },

    // 薄弱项：自评未掌握次数高或 box=0
    weakList: function (n) {
      return Object.keys(this.data.study).map(function (sid) {
        return { sid: sid, box: this.data.study[sid].box, mastered: this.data.study[sid].mastered };
      }, this).filter(function (x) { return x.box <= 1; })
        .sort(function (a, b) { return a.box - b.box || a.mastered - b.mastered; })
        .slice(0, n || 10);
    },

    // ===== 刷题题库 =====
    // 记录一次作答：错题入库 / 连续答对2次移出；答错联动该知识点进入复习计划
    quizRecord: function (qid, ok, sid) {
      var qd = this.data.quiz;
      qd.stats.total++;
      if (ok) qd.stats.right++;
      var w = qd.wrong[qid];
      if (!ok) {
        if (!w) w = qd.wrong[qid] = { count: 0, last: '', reviewed: 0 };
        w.count++; w.last = MC.Core.today(); w.reviewed = 0;
        if (sid) this._quizWeak(sid, false);
      } else {
        if (sid) this._quizWeak(sid, true);
        if (w) {
          w.reviewed++;
          if (w.reviewed >= 2) delete qd.wrong[qid];
        }
      }
      this.save();
    },

    // 刷题对知识点复习状态的影响（不改自评掌握次数，避免污染自评数据）
    _quizWeak: function (sid, ok) {
      var r = this.rec(sid);
      r.box = ok ? Math.min(5, r.box + 1) : 0;
      r.due = this._dueDate(r.box);
      r.lastReview = MC.Core.today();
    },

    // 错题本列表（可按学科过滤）
    wrongIds: function (subject) {
      var ids = Object.keys(this.data.quiz.wrong);
      if (!subject || !MC.Quiz) return ids;
      return ids.filter(function (id) {
        var q = MC.Quiz.byId[id];
        return q && q.subject === subject;
      });
    },

    removeWrong: function (qid) { delete this.data.quiz.wrong[qid]; this.save(); },

    quizHistory: function (mode, total, right) {
      this.data.quiz.history.unshift({ date: MC.Core.today(), mode: mode, total: total, right: right });
      this.data.quiz.history = this.data.quiz.history.slice(0, 20);
      this.save();
    },

    quizStat: function () {
      var qd = this.data.quiz;
      return {
        total: qd.stats.total, right: qd.stats.right,
        rate: qd.stats.total ? Math.round(qd.stats.right / qd.stats.total * 100) : 0,
        wrong: Object.keys(qd.wrong).length,
        sessions: qd.history.length
      };
    },

    exportJSON: function () { return JSON.stringify(this.data, null, 2); },

    importJSON: function (text) {
      try {
        var obj = fill(JSON.parse(text), defaults());
        this.data = obj; this.save(); return true;
      } catch (e) { return false; }
    },

    reset: function () { this.data = defaults(); this.save(); }
  };

})(typeof window !== 'undefined' ? window : globalThis);

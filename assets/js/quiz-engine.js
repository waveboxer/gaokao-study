/* 刷题引擎 · 逻辑层（不碰 DOM）
 * 出题：章节 / 薄弱项 / 随机 / 错题重做 / 难度进阶
 * 判分：单选 / 多选 / 判断 / 填空（同义词 + 模糊匹配）
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function uniq(a) {
    var seen = {}, out = [];
    a.forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; out.push(x); } });
    return out;
  }

  // 答案规范化：去空格标点、全角转半角、常用数学写法统一
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[　\s，,。．\.、；;：:（）()\[\]【】"'""'']/g, '')
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[Ａ-Ｚ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/½/g, '1/2').replace(/√/g, 'sqrt')
      .replace(/−/g, '-').replace(/－/g, '-').replace(/∕/g, '/');
  }

  var Quiz = MC.Quiz = {
    all: [],
    byId: {},
    bySid: {},
    byChapter: {},
    bySubject: { bio: [], phy: [] },
    MODE: {
      random: '随机综合', chapter: '按章节', weak: '薄弱项专练',
      wrong: '错题重做', hard: '难度进阶'
    },

    buildIndex: function () {
      this.all = MC.QUIZ || [];
      this.byId = {}; this.bySid = {}; this.byChapter = {};
      this.bySubject = { bio: [], phy: [] };
      var self = this;
      this.all.forEach(function (q) {
        self.byId[q.id] = q;
        (self.bySid[q.sid] = self.bySid[q.sid] || []).push(q);
        (self.byChapter[q.sid.slice(0, -2)] = self.byChapter[q.sid.slice(0, -2)] || []).push(q);
        if (self.bySubject[q.subject]) self.bySubject[q.subject].push(q);
      });
      return this;
    },

    // 组卷。opt: {subject, cid, sids, ids, limit}
    pick: function (mode, opt) {
      opt = opt || {};
      var sub = opt.subject || (MC.Store && MC.Store.data.subject) || 'bio';
      var pool = [];
      if (mode === 'chapter') {
        pool = (this.byChapter[opt.cid] || []).slice();
      } else if (mode === 'wrong') {
        var byId = this.byId;
        pool = (opt.ids || []).map(function (id) { return byId[id]; }).filter(Boolean);
      } else if (mode === 'weak') {
        var sids = opt.sids || [];
        sids.forEach(function (sid) { pool = pool.concat(this.bySid[sid] || []); }, this);
        pool = uniq(pool).filter(function (q) { return q.subject === sub; });
      } else if (mode === 'hard') {
        pool = this.bySubject[sub].filter(function (q) { return q.diff === 3; });
        if (pool.length < 4) pool = pool.concat(this.bySubject[sub].filter(function (q) { return q.diff === 2; }));
      } else {
        pool = this.bySubject[sub].slice();
      }
      pool = uniq(pool);
      var out = shuffle(pool).slice(0, opt.limit || 10);
      return out;
    },

    // 判分。resp: number | number[] | boolean | string[]
    check: function (q, resp) {
      var ok = false, detail = '';
      if (q.type === 'single') {
        ok = (resp === q.ans);
      } else if (q.type === 'multi') {
        var a = (q.ans || []).slice().sort().join(',');
        var b = (Array.isArray(resp) ? resp : []).slice().sort().join(',');
        ok = (a === b && b.length > 0);
      } else if (q.type === 'judge') {
        ok = (resp === q.ans);
      } else if (q.type === 'blank') {
        var inputs = (Array.isArray(resp) ? resp : [resp]).map(norm).filter(Boolean);
        var hit = 0;
        (q.ans || []).forEach(function (group) {
          var keys = String(group).split('|').map(norm).filter(Boolean);
          var matched = keys.some(function (k) {
            return inputs.some(function (v) {
              return v === k || (k.length > 1 && v.indexOf(k) >= 0) || (v.length > 1 && k.indexOf(v) >= 0);
            });
          });
          if (matched) hit++;
        });
        ok = (hit === q.ans.length && hit > 0);
        detail = '填对 ' + hit + '/' + q.ans.length + ' 空';
      }
      return { ok: ok, detail: detail, answer: this.answerText(q) };
    },

    answerText: function (q) {
      if (q.type === 'single') {
        var i = q.ans;
        return 'ABCDEFGH'[i] + '. ' + (q.opts[i] || '');
      }
      if (q.type === 'multi') {
        return (q.ans || []).map(function (i) { return 'ABCDEFGH'[i]; }).join('、');
      }
      if (q.type === 'judge') return q.ans ? '正确' : '错误';
      return (q.ans || []).map(function (g) { return String(g).split('|')[0]; }).join('、');
    },

    optionLabel: function (i) { return 'ABCDEFGH'[i] || '?'; },

    // 章节题数统计（供章节选择页用）
    chapterCounts: function (subject) {
      var out = {};
      (this.bySubject[subject] || []).forEach(function (q) {
        var cid = q.sid.slice(0, -2);
        out[cid] = (out[cid] || 0) + 1;
      });
      return out;
    },

    shuffle: shuffle
  };

})(typeof window !== 'undefined' ? window : globalThis);

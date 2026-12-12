/* 逻辑层：四步学习状态机（学→忆→练→结），不碰 DOM
 * 知识点数据本身即"学"与"忆"的内容；练习用遮盖回忆 + 自评掌握度
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  var STEPS = [
    { id: 'learn', name: '学', sub: '知识点+公式' },
    { id: 'recall', name: '忆', sub: '遮盖回忆' },
    { id: 'rate', name: '练', sub: '自评掌握' },
    { id: 'done', name: '结', sub: '结算入库' }
  ];

  var Study = MC.Study = {
    steps: STEPS,
    sid: null,

    // 全库索引 sid -> {section, chapter, book, subject}
    index: {},

    buildIndex: function () {
      var idx = {};
      [MC.BIO, MC.PHY].forEach(function (sub) {
        if (!sub) return;
        sub.books.forEach(function (b) {
          b.chapters.forEach(function (c) {
            c.sections.forEach(function (s) {
              idx[s.id] = { section: s, chapter: c, book: b, subject: sub.id };
            });
          });
        });
      });
      this.index = idx;
      return idx;
    },

    get: function (sid) { return this.index[sid] || null; },

    open: function (sid) {
      if (!this.index[sid]) return null;
      this.sid = sid;
      var r = MC.Store.rec(sid);
      MC.Store.setStep(sid, r.step);
      return r;
    },

    step: function () { return MC.Store.rec(this.sid).step; },

    next: function () {
      var r = MC.Store.rec(this.sid);
      var n = Math.min(3, r.step + 1);
      MC.Store.setStep(this.sid, n);
      return n;
    },

    // 下一节（同章 → 同册下一章 → 下一册；跨科不自动跳）
    nextSectionId: function (sid) {
      var cur = this.index[sid];
      if (!cur) return null;
      var sub = cur.subject === 'bio' ? MC.BIO : MC.PHY;
      var flat = [];
      sub.books.forEach(function (b) { b.chapters.forEach(function (c) { c.sections.forEach(function (s) { flat.push(s.id); }); }); });
      var i = flat.indexOf(sid);
      return (i >= 0 && i < flat.length - 1) ? flat[i + 1] : null;
    },

    // 完成结算
    finish: function (sid, level) {
      MC.Store.markLearned(sid);
      MC.Store.rate(sid, level);
      MC.Store.data.stats.totals.sessions++;
      MC.Store.save();
    },

    // 今日目标进度
    todayProgress: function () {
      var d = MC.Store._daily();
      var goal = MC.Store.data.settings.goal;
      return { done: d.learned, goal: goal, pct: MC.Core.pct(d.learned, goal) };
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);

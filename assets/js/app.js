/* 启动层：路由（状态变量切换视图）+ 全局事件委托 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};
  var C = MC.Core, S = MC.Store, T = MC.Study, UI = MC.UI;
  var currentSid = null;
  var curView = 'home';

  function go(view) {
    curView = view;
    if (view === 'home') UI.home();
    else if (view === 'catalog') UI.catalog();
    else if (view === 'review') UI.review();
    else if (view === 'report') UI.report();
    else if (view === 'settings') UI.settings();
    else if (view === 'labs') UI.labs();
    else if (view === 'quiz') UI.quizHub();
    else if (view === 'quiz-chapters') UI.quizChapters();
    else if (view === 'quiz-wrong') UI.quizWrong();
    else if (view === 'quiz-result') UI.quizResult();
    else if (view === 'ask') UI.ask();
  }

  function onAction(act, el) {
    switch (act) {
      case 'home': go('home'); break;
      case 'catalog': go('catalog'); break;
      case 'review': go('review'); break;
      case 'report': go('report'); break;
      case 'settings': go('settings'); break;
      case 'labs': go('labs'); break;
      case 'lab': UI.lab(el.getAttribute('data-id')); break;
      case 'quiz': go('quiz'); break;
      case 'quiz-chapters': go('quiz-chapters'); break;
      case 'quiz-wrong': go('quiz-wrong'); break;
      case 'quiz-start': UI.quizStart(el.getAttribute('data-mode')); break;
      case 'quiz-chapter': UI.quizRun('chapter', { subject: S.data.subject, cid: el.getAttribute('data-cid') }); break;
      case 'quiz-next': UI.quizNext(); break;
      case 'quiz-redo-one': UI.quizRun('wrong', { subject: S.data.subject, ids: [el.getAttribute('data-id')] }); break;
      case 'quiz-wrong-remove': S.removeWrong(el.getAttribute('data-id')); C.toast('已移出错题本'); UI.quizWrong(); break;
      case 'quiz-pdf': UI.quizPdf(el.getAttribute('data-scope'), el.getAttribute('data-ans') === '1'); break;
      case 'pdf-print': root.print(); break;
      case 'quiz-xlsx':
        var size = MC.Export.exportWrong();
        C.toast('错题本已导出（' + (size / 1024).toFixed(1) + ' KB）');
        break;
      case 'ask': go('ask'); break;
      case 'ask-clear': UI.askClear(); break;
      case 'ask-quick': UI.askSend(el.getAttribute('data-q')); break;
      case 'ask-send':
        var askInput = C.$('#ask-input');
        UI.askSend(askInput ? askInput.value : '');
        if (askInput) askInput.value = '';
        break;
      case 'ask-question':
        UI.quizRun('wrong', { subject: S.data.subject, ids: [el.getAttribute('data-id')] });
        break;
      case 'ai-test':
        UI.aiTest();
        break;
      case 'switch-subject':
        S.setSubject(S.data.subject === 'bio' ? 'phy' : 'bio');
        C.toast('已切换到' + (S.data.subject === 'phy' ? '物理' : '生物'));
        go(curView === 'quiz' || curView === 'quiz-chapters' || curView === 'quiz-wrong' ? 'quiz' : 'home');
        break;
      case 'study':
        currentSid = el.getAttribute('data-sid');
        UI.study(currentSid);
        break;
      case 'next-step':
        T.next();
        UI.sectionView(currentSid);
        break;
      case 'reveal':
        el.classList.toggle('revealed');
        el.querySelector('.reveal-tag').textContent = el.classList.contains('revealed') ? '收起 ‹' : '点击揭示 ›';
        break;
      case 'rate':
        T.finish(currentSid, parseInt(el.getAttribute('data-level'), 10));
        S.setStep(currentSid, 3);
        C.toast('已记录，进入结算');
        UI.sectionView(currentSid);
        break;
      case 'toggle-book':
        var bid = el.getAttribute('data-book');
        var body = document.getElementById('book-' + bid);
        if (body) body.style.display = body.style.display === 'none' ? 'block' : 'none';
        break;
      case 'export':
        var blob = new Blob([S.exportJSON()], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = '自学数据-' + C.today() + '.json';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        C.toast('已导出到下载目录');
        break;
      case 'reset':
        if (root.confirm('确定清空所有学习进度？此操作不可恢复。')) { S.reset(); C.toast('已清空'); go('home'); }
        break;
    }
  }

  function boot() {
    var rootEl = document.getElementById('app');
    UI.mount(rootEl);
    S.load();
    T.buildIndex();
    MC.Quiz.buildIndex();

    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (el) onAction(el.getAttribute('data-act'), el);
    });

    // 恢复上次学习位置：若有进行中的节则回学习页，否则首页
    var lastSid = null, lastStep = -1;
    Object.keys(S.data.study).forEach(function (sid) {
      var r = S.data.study[sid];
      if (r.learned && r.step < 3 && r.step > 0 && r.lastReview === C.today()) {
        if (r.step > lastStep) { lastStep = r.step; lastSid = sid; }
      }
    });
    if (lastSid && lastStep > 0) { currentSid = lastSid; UI.study(lastSid); }
    else UI.home();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(typeof window !== 'undefined' ? window : globalThis);

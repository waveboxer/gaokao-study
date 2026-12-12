/* 视图层：首页 / 章节目录 / 学习四步 / 报告 / 设置 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};
  var C = MC.Core, S = MC.Store, T = MC.Study;
  var UI = MC.UI = {};
  var appRoot = null;
  var askMsgs = [];

  UI.mount = function (el) { appRoot = el; };

  function render(html) {
    appRoot.innerHTML = html;
    window.scrollTo(0, 0);
    C.renderFormulas(appRoot);
  }

  function subject() { return S.data.subject === 'phy' ? MC.PHY : MC.BIO; }
  function otherId() { return S.data.subject === 'phy' ? 'bio' : 'phy'; }

  // 找第一节未学的 sid，用于"继续学习"
  function continueSid() {
    var sub = subject(), all = [];
    sub.books.forEach(function (b) { b.chapters.forEach(function (c) { c.sections.forEach(function (s) { all.push(s.id); }); }); });
    for (var i = 0; i < all.length; i++) { var r = S.data.study[all[i]]; if (!r || !r.learned) return all[i]; }
    // 全学完则第一个待复习
    var due = S.dueList();
    return due.length ? due[0] : all[0];
  }

  // ============ 首页 ============
  UI.home = function () {
    var sub = subject();
    var prog = T.todayProgress();
    var due = S.dueList().length;
    var learnedCount = 0, totalCount = 0;
    sub.books.forEach(function (b) { b.chapters.forEach(function (c) { c.sections.forEach(function (s) {
      totalCount++; if (S.data.study[s.id] && S.data.study[s.id].learned) learnedCount++;
    }); }); });
    var overall = C.pct(learnedCount, totalCount);
    var sid = continueSid();
    var item = T.get(sid);
    var st = S.data.stats.streak;

    render([
      '<div class="hero">',
      '  <div class="hero-top"><span class="brand">高中理科自学助手</span>',
      '    <button class="switch" data-act="switch-subject">切换 ' + (S.data.subject === 'bio' ? '物理' : '生物') + ' ›</button></div>',
      '  <div class="hero-sub">' + C.esc(sub.name) + ' · ' + sub.version + '</div>',
      '  <div class="hero-bar"><div class="hero-bar-fill" style="width:' + overall + '%"></div></div>',
      '  <div class="hero-meta">已学 ' + learnedCount + '/' + totalCount + ' 节 · 总进度 ' + overall + '%</div>',
      '</div>',

      '<div class="stat-row">',
      '  <div class="stat"><b>' + prog.done + '</b><span>今日已学</span></div>',
      '  <div class="stat"><b>' + due + '</b><span>待复习</span></div>',
      '  <div class="stat"><b>' + st.count + '</b><span>连续天数</span></div>',
      '</div>',

      '<div class="card cta-card" data-act="study" data-sid="' + sid + '">',
      '  <div class="cta-label">继续学习</div>',
      '  <div class="cta-title">' + C.esc(item ? item.section.name : '开始学习') + '</div>',
      '  <div class="cta-sub">' + (item ? C.esc(item.book.name) + ' · ' + C.esc(item.chapter.name) : '') + '</div>',
      '  <div class="cta-go">进入学习 →</div>',
      '</div>',

      '<div class="grid-menu">',
      '  <div class="menu-item accent" data-act="ask"><span class="mi-ico">✦</span><b>AI 答疑</b><small>知识库问答 · 可接大模型</small></div>',
      '  <div class="menu-item" data-act="catalog"><span class="mi-ico">▤</span><b>章节目录</b><small>' + sub.books.length + ' 册 · 浏览知识点</small></div>',
      '  <div class="menu-item accent" data-act="quiz"><span class="mi-ico">✎</span><b>刷题题库</b><small>' + ((MC.QUIZ || []).filter(function(x){return x.subject===S.data.subject;}).length) + ' 道题 · 错题本联动</small></div>',
      '  <div class="menu-item accent" data-act="labs"><span class="mi-ico">⚗</span><b>实验模拟</b><small>' + ((MC.LABS || []).filter(function(x){return x.subject===S.data.subject;}).length) + ' 个交互实验 · 带图</small></div>',
      '  <div class="menu-item" data-act="review"><span class="mi-ico">↻</span><b>复习巩固</b><small>' + due + ' 节待复习</small></div>',
      '  <div class="menu-item" data-act="report"><span class="mi-ico">◔</span><b>学习报告</b><small>薄弱项与统计</small></div>',
      '  <div class="menu-item" data-act="settings"><span class="mi-ico">⚙</span><b>设置</b><small>目标·数据·关于</small></div>',
      '</div>'
    ].join(''));
  };

  // ============ 章节目录 ============
  UI.catalog = function () {
    var sub = subject();
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>' + C.esc(sub.name) + ' · 目录</h2>',
      '  <button data-act="switch-subject" class="switch-mini">' + (S.data.subject === 'bio' ? '生物' : '物理') + '</button></div>'
    ];
    sub.books.forEach(function (b, bi) {
      html.push('<div class="book-block" data-book="' + b.id + '">');
      html.push('<div class="book-head" data-act="toggle-book" data-book="' + b.id + '"><span class="book-dot" style="background:' + b.color + '"></span><b>' + C.esc(b.name) + '</b><small>' + C.esc(b.grade) + ' · ' + b.chapters.length + '章</small><span class="caret">▾</span></div>');
      html.push('<div class="book-body" id="book-' + b.id + '" style="display:' + (bi === 0 ? 'block' : 'none') + '">');
      b.chapters.forEach(function (c) {
        html.push('<div class="chap"><div class="chap-name">' + C.esc(c.name) + '</div>');
        c.sections.forEach(function (s) {
          var r = S.data.study[s.id];
          var state = r && r.learned ? (r.mastered >= 2 ? '✓ 已掌握' : '◐ 已学') : '○ 未学';
          var cls = r && r.learned ? (r.mastered >= 2 ? 'done' : 'learning') : '';
          html.push('<div class="sec ' + cls + '" data-act="study" data-sid="' + s.id + '"><span>' + C.esc(s.name) + '</span><em>' + state + '</em></div>');
        });
        html.push('</div>');
      });
      html.push('</div></div>');
    });
    html.push('</div>');
    render(html.join(''));
  };

  // ============ 学习页 ============
  UI.study = function (sid) {
    T.open(sid);
    UI.sectionView(sid);
  };

  UI.sectionView = function (sid) {
    var item = T.get(sid);
    if (!item) { UI.home(); return; }
    var s = item.section;
    var r = S.rec(sid);
    var step = r.step;
    var meta = '';

    var head = [
      '<div class="bar"><button data-act="home" class="back">‹ 首页</button><h2>' + C.esc(s.name) + '</h2></div>',
      '<div class="study-meta">' + C.esc(item.book.name) + ' · ' + C.esc(item.chapter.name) + ' · ' + s.level + '级掌握要求</div>',
      '<div class="steps">'
    ];
    T.steps.forEach(function (st, i) {
      var cls = i === step ? 'active' : (i < step ? 'passed' : '');
      head.push('<div class="step ' + cls + '"><b>' + st.name + '</b><small>' + st.sub + '</small></div>');
    });
    head.push('</div><div class="study-body">');

    var body = [];

    if (step === 0) {
      // 学：核心知识点 + 公式
      body.push('<h3 class="sec-h">核心知识点</h3><ol class="kp-list">');
      s.kp.forEach(function (k, i) { body.push('<li><span class="kp-n">' + (i + 1) + '</span>' + C.esc(k) + '</li>'); });
      body.push('</ol>');
      if (s.fx && s.fx.length && S.data.settings.showFx) {
        body.push('<h3 class="sec-h">核心公式</h3><div class="fx-box">');
        s.fx.forEach(function (f) { body.push('<div class="fx-item"><span class="fx-slot" data-tex="' + C.attr(f) + '"></span></div>'); });
        body.push('</div>');
      }
      body.push('<button class="big-btn" data-act="next-step">我学完了 →</button>');
    }

    if (step === 1) {
      // 忆：遮盖回忆——显示 kp 但关键词打码，点击揭示
      body.push('<h3 class="sec-h">遮盖回忆</h3><p class="hint">先自己回忆，再点开核对。</p><div class="recall-list">');
      s.kp.forEach(function (k, i) {
        var masked = maskText(k);
        body.push('<div class="recall-item" data-act="reveal"><div class="masked">' + masked + '</div><div class="origin">' + C.esc(k) + '</div><span class="reveal-tag">点击揭示 ›</span></div>');
      });
      body.push('</div>');
      if (s.trap) body.push('<div class="trap-box"><b>⚠ 易错点</b><p>' + C.esc(s.trap) + '</p></div>');
      body.push('<button class="big-btn" data-act="next-step">回忆完毕 →</button>');
    }

    if (step === 2) {
      // 练：自评掌握度
      body.push('<h3 class="sec-h">掌握度自评</h3><p class="hint">对照上面的知识点和易错点，诚实评价。</p>');
      if (s.trap) body.push('<div class="trap-box soft"><b>易错点复查</b><p>' + C.esc(s.trap) + '</p></div>');
      body.push('<div class="rate-row">');
      body.push('<button class="rate-btn r0" data-act="rate" data-level="0"><b>还没掌握</b><small>加入薄弱项，安排复习</small></button>');
      body.push('<button class="rate-btn r1" data-act="rate" data-level="1"><b>有点模糊</b><small>短期复习巩固</small></button>');
      body.push('<button class="rate-btn r2" data-act="rate" data-level="2"><b>已掌握</b><small>按间隔拉长复习</small></button>');
      body.push('</div>');
    }

    if (step === 3) {
      // 结：结算
      var lvl = r.mastered >= 2 ? '掌握良好' : (r.box > 0 ? '继续巩固' : '需要复习');
      body.push('<div class="result-card"><div class="result-ico">✓</div><h3>本节完成</h3>');
      body.push('<p>' + C.esc(s.name) + '</p>');
      body.push('<div class="result-stat"><div><b>' + s.kp.length + '</b><span>知识点</span></div><div><b>' + r.mastered + '</b><span>掌握次数</span></div><div><b>' + lvl + '</b><span>当前状态</span></div></div>');
      var nx = T.nextSectionId(sid);
      body.push('<button class="big-btn" data-act="study" data-sid="' + (nx || sid) + '">' + (nx ? '下一节 →' : '已是最后一节') + '</button>');
      body.push('<button class="ghost-btn" data-act="home">返回首页</button></div>');
    }

    head.push(body.join(''));
    head.push('</div>');
    render(head.join(''));
  };

  // 遮盖：把长词/关键术语用 ▒ 替换（保留标点与短词）
  function maskText(text) {
    var tokens = text.split(/([，。、；：（）\s]+)/);
    return tokens.map(function (t) {
      if (/^[，。、；：（）\s]+$/.test(t) || t.length <= 2) return C.esc(t);
      var keep = Math.min(2, Math.ceil(t.length / 3));
      return C.esc(t.slice(0, keep)) + '<span class="mask">' + '█'.repeat(Math.max(2, t.length - keep)) + '</span>';
    }).join('');
  }

  // ============ 实验模拟 ============
  var labParams = {}; // 当前实验参数

  UI.labs = function () {
    var sub = S.data.subject;
    var list = (MC.LABS || []).filter(function (e) { return e.subject === sub; });
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>实验模拟 · ' + (sub === 'bio' ? '生物' : '物理') + '</h2>',
      '  <button data-act="switch-subject" class="switch-mini">' + (sub === 'bio' ? '生物' : '物理') + '</button></div>',
      '<p class="lead">共 ' + list.length + ' 个交互实验，拖滑块看变化。点开对照原理与结论。</p>',
      '<div class="lab-grid">'
    ];
    list.forEach(function (e) {
      html.push('<div class="lab-card" data-act="lab" data-id="' + e.id + '">');
      html.push('<div class="lab-thumb">' + MC.LabDraw.draw(e, defaultParams(e)) + '</div>');
      html.push('<div class="lab-card-foot"><b>' + C.esc(e.name) + '</b><small>' + C.esc(e.book) + '</small></div></div>');
    });
    html.push('</div>');
    render(html.join(''));
  };

  function defaultParams(e) {
    var p = {};
    (e.params || []).forEach(function (x) { p[x.key] = x.def; });
    return p;
  }

  UI.lab = function (id) {
    var e = (MC.LABS || []).find(function (x) { return x.id === id; });
    if (!e) { UI.labs(); return; }
    labParams = defaultParams(e);
    UI.labView(e);
  };

  UI.labView = function (e) {
    var controls = (e.params || []).map(function (p) {
      if (p.type === 'select') {
        var opts = p.options.map(function (o) {
          return '<option value="' + o[0] + '"' + (o[0] === labParams[p.key] ? ' selected' : '') + '>' + C.esc(o[1]) + '</option>';
        }).join('');
        return '<div class="lab-ctrl"><label>' + C.esc(p.label) + '</label><select data-param="' + p.key + '">' + opts + '</select></div>';
      }
      return '<div class="lab-ctrl"><label>' + C.esc(p.label) + ' <b id="val-' + p.key + '">' + labParams[p.key] + ' ' + C.esc(p.unit || '') + '</b></label>' +
        '<input type="range" data-param="' + p.key + '" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + labParams[p.key] + '"></div>';
    }).join('');

    var stepsHtml = (e.steps || []).map(function (s, i) { return '<li>' + C.esc(s) + '</li>'; }).join('');

    var html = [
      '<div class="bar"><button data-act="labs" class="back">‹ 实验列表</button><h2>' + C.esc(e.name) + '</h2></div>',
      '<div class="lab-stage" id="lab-stage">' + MC.LabDraw.draw(e, labParams) + '</div>',
      '<div class="lab-controls">' + (controls || '<p class="hint">该实验为示意演示</p>') + '</div>',
      '<div class="lab-info">',
      '  <div class="lab-block"><h3>实验原理</h3><p>' + C.esc(e.principle) + '</p></div>',
      '  <div class="lab-block"><h3>操作步骤</h3><ol class="lab-steps">' + stepsHtml + '</ol></div>',
      '  <div class="lab-block conclusion"><h3>关键结论</h3><p>' + C.esc(e.conclusion) + '</p></div>',
      '</div>'
    ].join('');
    render(html);

    // 绑定滑块/下拉：实时重绘
    C.$$('.lab-controls [data-param]', appRoot).forEach(function (input) {
      var evt = input.tagName === 'SELECT' ? 'change' : 'input';
      input.addEventListener(evt, function () {
        var key = this.getAttribute('data-param');
        var val = this.tagName === 'SELECT' ? this.value : parseFloat(this.value);
        labParams[key] = val;
        // 更新数值显示
        var vEl = document.getElementById('val-' + key);
        if (vEl) {
          var def = (e.params || []).find(function (x) { return x.key === key; });
          vEl.textContent = val + ' ' + C.esc(def.unit || '');
        }
        // 重绘图形
        document.getElementById('lab-stage').innerHTML = MC.LabDraw.draw(e, labParams);
      });
    });
  };

  // ============ 刷题题库 ============
  var qs = null;       // 当前答题会话
  var lastResult = null; // 最近一次组卷结果

  function renderQuiz(html) {
    var y = window.scrollY;
    appRoot.innerHTML = html;
    window.scrollTo(0, y);
    C.renderFormulas(appRoot);
  }

  UI.quizHub = function () {
    var st = S.quizStat();
    var hist = S.data.quiz.history.slice(0, 5);
    var sub = S.data.subject;
    var weakN = S.weakList(20).filter(function (w) {
      var it = T.get(w.sid); return it && it.subject === sub;
    }).length;
    var modes = [
      { mode: 'random', ico: '⚡', name: '随机综合', desc: '全册随机抽题 · 检验整体掌握', act: 'quiz-start' },
      { mode: 'chapter', ico: '▤', name: '按章节', desc: '指定章节 · 集中突破', act: 'quiz-chapters' },
      { mode: 'weak', ico: '◎', name: '薄弱项专练', desc: weakN + ' 个薄弱知识点定向出题', act: 'quiz-start' },
      { mode: 'wrong', ico: '✕', name: '错题本', desc: st.wrong + ' 道错题 · 连对2次移出', act: 'quiz-wrong' },
      { mode: 'hard', ico: '▲', name: '难度进阶', desc: '较难题目 · 冲刺压轴', act: 'quiz-start' }
    ];
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>刷题题库</h2>',
      '  <button data-act="switch-subject" class="switch-mini">' + (sub === 'bio' ? '生物' : '物理') + '</button></div>',
      '<div class="stat-row">',
      '  <div class="stat"><b>' + st.total + '</b><span>累计作答</span></div>',
      '  <div class="stat"><b>' + st.rate + '%</b><span>正确率</span></div>',
      '  <div class="stat"><b>' + st.wrong + '</b><span>错题本</span></div>',
      '</div>',
      '<div class="quiz-mode-list">'
    ];
    modes.forEach(function (m) {
      html.push('<div class="quiz-mode ' + (m.mode === 'wrong' && st.wrong ? 'hot' : '') + '" data-act="' + m.act + '" data-mode="' + m.mode + '">');
      html.push('<span class="qm-ico">' + m.ico + '</span><div class="qm-body"><b>' + m.name + '</b><small>' + C.esc(m.desc) + '</small></div><span class="qm-go">›</span></div>');
    });
    html.push('</div><p class="hint center">每组 10 题 · 四种题型 · 答错自动进错题本</p>');
    html.push('<div class="export-strip"><div class="es-head"><b>导出题库</b><small>排版成 A4 文档 · 浏览器另存为 PDF</small></div>'
      + '<div class="es-btns">'
      + '<button data-act="quiz-pdf" data-scope="subject" data-ans="0">本科 · 题目版</button>'
      + '<button data-act="quiz-pdf" data-scope="subject" data-ans="1">本科 · 答案版</button>'
      + '<button data-act="quiz-pdf" data-scope="all" data-ans="1">两科合订</button>'
      + '</div></div>');
    if (hist.length) {
      html.push('<h3 class="sec-h">最近练习</h3><div class="quiz-history">');
      hist.forEach(function (h) {
        html.push('<div class="qh-item"><b>' + C.esc(MC.Quiz.MODE[h.mode] || h.mode) + '</b><small>' + h.date + '</small><em>' + h.right + '/' + h.total + '</em></div>');
      });
      html.push('</div>');
    }
    render(html.join(''));
  };

  // 题库打印视图：浏览器"另存为 PDF"即可导出
  UI.quizPdf = function (scope, withAns) {
    var label = scope === 'all' ? '生物 + 物理合订' : (S.data.subject === 'bio' ? '高中生物' : '高中物理');
    var html = [
      '<div class="bar no-print"><button data-act="quiz" class="back">‹ 题库</button><h2>题库导出</h2>',
      '  <button data-act="pdf-print" class="pdf-print-btn">打印 / 存为 PDF</button></div>',
      '<div class="pdf-tip no-print"><b>' + C.esc(label) + ' · ' + (withAns ? '含答案与解析' : '纯题目') + '</b>',
      '  <p>在打印窗口的目标打印机中选择「另存为 PDF」/「Microsoft Print to PDF」。A4 排版，题目不会被分页截断。</p>',
      '  <div class="pdf-tip-btns"><button data-act="quiz-pdf" data-scope="' + scope + '" data-ans="' + (withAns ? 0 : 1) + '">切换到' + (withAns ? '题目版' : '答案版') + '</button>',
      '  <button data-act="quiz">返回题库</button></div></div>',
      '<div class="pdf-doc">' + MC.Export.printHtml({ subject: scope, withAnswers: withAns, withExp: withAns }) + '</div>'
    ];
    render(html.join(''));
  };

  UI.quizChapters = function () {
    var sub = S.data.subject;
    var subData = subject();
    var counts = MC.Quiz.chapterCounts(sub);
    var html = [
      '<div class="bar"><button data-act="quiz" class="back">‹ 题库</button><h2>选择章节</h2>',
      '  <button data-act="switch-subject" class="switch-mini">' + (sub === 'bio' ? '生物' : '物理') + '</button></div>',
      '<p class="lead">按章节集中练习，点开即随机抽 10 题。</p>'
    ];
    var any = false;
    subData.books.forEach(function (b) {
      var chs = b.chapters.filter(function (c) { return counts[c.id]; });
      if (!chs.length) return;
      any = true;
      html.push('<div class="book-block"><div class="book-head"><span class="book-dot" style="background:' + b.color + '"></span><b>' + C.esc(b.name) + '</b><small>' + chs.length + ' 章有题</small></div><div class="book-body">');
      chs.forEach(function (c) {
        html.push('<div class="quiz-chap" data-act="quiz-chapter" data-cid="' + c.id + '"><span>' + C.esc(c.name) + '</span><em>' + counts[c.id] + ' 题 ›</em></div>');
      });
      html.push('</div></div>');
    });
    if (!any) html.push('<div class="empty small"><p>当前学科暂无章节题目。</p></div>');
    render(html.join(''));
  };

  // 启动一组练习：组装 opt 后交给组卷引擎
  UI.quizStart = function (mode) {
    var sub = S.data.subject;
    var opt = { subject: sub };
    if (mode === 'weak') opt.sids = S.weakList(20).map(function (w) { return w.sid; });
    if (mode === 'wrong') opt.ids = S.wrongIds(sub);
    var list = MC.Quiz.pick(mode, opt);
    if (!list.length) {
      C.toast(mode === 'wrong' ? '错题本是空的，先做几组题吧' : '该模式下暂无题目');
      return;
    }
    UI.quizRun(mode, opt, list);
  };

  UI.quizRun = function (mode, opt, list) {
    qs = {
      mode: mode, list: list || MC.Quiz.pick(mode, opt), i: 0,
      right: 0, wrong: 0, results: [], checked: false, resp: null, answer: null
    };
    initResp();
    UI.quizView();
  };

  function initResp() {
    if (!qs) return;
    var q = qs.list[qs.i];
    qs.checked = false; qs.answer = null;
    qs.resp = q.type === 'multi' ? [] : (q.type === 'blank' ? (q.ans || []).map(function () { return ''; }) : null);
  }

  UI.quizView = function () {
    if (!qs) { UI.quizHub(); return; }
    var q = qs.list[qs.i];
    var opts = q.type === 'judge' ? ['正确', '错误'] : q.opts;
    var total = qs.list.length;
    var pct = Math.round((qs.i + 1) / total * 100);
    var diff = ['', '基础', '中等', '较难'][q.diff] || '基础';
    var typeName = { single: '单选题', multi: '多选题', judge: '判断题', blank: '填空题' }[q.type];
    var html = [
      '<div class="bar"><button data-act="quiz" class="back">‹ 题库</button><h2>' + C.esc(MC.Quiz.MODE[qs.mode] || '练习') + '</h2>',
      '  <span class="quiz-count">' + (qs.i + 1) + ' / ' + total + '</span></div>',
      '<div class="quiz-progress"><div style="width:' + pct + '%"></div></div>',
      '<div class="quiz-card">',
      '  <div class="quiz-tags"><span class="qt-type">' + typeName + '</span><span class="qt-diff d' + q.diff + '">' + diff + '</span></div>',
      '  <div class="quiz-stem">' + C.esc(q.q) + '</div>'
    ];

    if (q.type === 'blank') {
      html.push('<div class="blank-list">');
      q.ans.forEach(function (_, i) {
        html.push('<div class="blank-row"><span>第 ' + (i + 1) + ' 空</span><input class="blank-input" data-bi="' + i + '" value="' + C.esc(qs.resp[i] || '') + '" placeholder="输入答案"' + (qs.checked ? ' disabled' : '') + '></div>');
      });
      html.push('</div>');
    } else {
      html.push('<div class="opt-list">');
      opts.forEach(function (o, i) {
        var cls = 'opt';
        var ansIdx = q.type === 'judge' ? (q.ans ? 0 : 1) : q.ans;
        if (qs.checked) {
          var chosen = q.type === 'multi' ? (qs.resp || []).indexOf(i) >= 0 : qs.resp === i;
          if (i === ansIdx) cls += ' opt-right';
          else if (chosen) cls += ' opt-wrong';
        } else if (q.type === 'multi' && (qs.resp || []).indexOf(i) >= 0) {
          cls += ' opt-sel';
        }
        html.push('<div class="' + cls + '" data-qi="' + i + '"><span class="opt-k">' + MC.Quiz.optionLabel(i) + '</span><span class="opt-t">' + C.esc(o) + '</span><span class="opt-mark"></span></div>');
      });
      html.push('</div>');
    }

    if (qs.checked) {
      var a = qs.answer;
      html.push('<div class="quiz-feedback ' + (a.ok ? 'ok' : 'no') + '">');
      html.push('<div class="qf-head">' + (a.ok ? '✓ 回答正确' : '✗ 回答错误') + (a.detail ? ' · ' + a.detail : '') + '</div>');
      html.push('<div class="qf-answer">正确答案：<b>' + C.esc(a.answer) + '</b></div>');
      html.push('<div class="qf-exp">' + C.esc(q.exp) + '</div>');
      var it = T.get(q.sid);
      if (it) html.push('<button class="qf-link" data-act="study" data-sid="' + q.sid + '">查看关联知识点：' + C.esc(it.section.name) + ' ›</button>');
      html.push('</div>');
      html.push('<button class="big-btn" data-act="quiz-next">' + (qs.i === total - 1 ? '查看结果 →' : '下一题 →') + '</button>');
    } else {
      if (q.type === 'multi' || q.type === 'blank') {
        html.push('<button class="big-btn" id="quiz-submit">提交答案</button>');
      } else {
        html.push('<p class="hint center">' + (q.type === 'judge' ? '点击选项作答' : '点击选项即可作答') + '</p>');
      }
    }
    html.push('</div>');
    renderQuiz(html.join(''));
    bindQuizEvents(q);
  };

  function bindQuizEvents(q) {
    if (!qs || qs.checked) return;
    C.$$('.opt', appRoot).forEach(function (el) {
      el.addEventListener('click', function () {
        var i = parseInt(this.getAttribute('data-qi'), 10);
        if (q.type === 'multi') {
          var arr = (qs.resp || []).slice();
          var at = arr.indexOf(i);
          if (at >= 0) arr.splice(at, 1); else arr.push(i);
          qs.resp = arr;
          this.classList.toggle('opt-sel');
        } else if (q.type === 'judge') {
          qs.resp = (i === 0);
          submitAnswer();
        } else {
          qs.resp = i;
          submitAnswer();
        }
      });
    });
    C.$$('.blank-input', appRoot).forEach(function (el) {
      el.addEventListener('input', function () {
        qs.resp[parseInt(this.getAttribute('data-bi'), 10)] = this.value;
      });
    });
    var btn = document.getElementById('quiz-submit');
    if (btn) btn.addEventListener('click', submitAnswer);
  }

  function submitAnswer() {
    if (!qs || qs.checked) return;
    var q = qs.list[qs.i];
    var resp = q.type === 'judge' ? (qs.resp === true) : qs.resp;
    if ((q.type === 'multi' && (!resp || !resp.length)) || (q.type === 'blank' && (!resp || !resp.some(function (x) { return String(x).trim(); })))) {
      C.toast('请先作答');
      return;
    }
    var a = MC.Quiz.check(q, resp);
    qs.checked = true; qs.answer = a;
    qs.results.push({ q: q, ok: a.ok, answer: a.answer, resp: resp });
    if (a.ok) qs.right++; else qs.wrong++;
    S.quizRecord(q.id, a.ok, q.sid);
    UI.quizView();
  }

  UI.quizNext = function () {
    if (!qs) return;
    if (qs.i < qs.list.length - 1) { qs.i++; initResp(); UI.quizView(); return; }
    lastResult = { mode: qs.mode, total: qs.list.length, right: qs.right, wrong: qs.wrong, results: qs.results.slice() };
    S.quizHistory(qs.mode, qs.total || qs.list.length, qs.right);
    qs = null;
    UI.quizResult();
  };

  UI.quizResult = function () {
    if (!lastResult) { UI.quizHub(); return; }
    var r = lastResult;
    var rate = Math.round(r.right / r.total * 100);
    var html = [
      '<div class="bar"><button data-act="quiz" class="back">‹ 题库</button><h2>练习结果</h2></div>',
      '<div class="result-card"><div class="result-ico" style="background:' + (rate >= 80 ? '#dcfce7' : '#fef3c7') + ';color:' + (rate >= 80 ? '#16a34a' : '#b45309') + '">' + rate + '</div>',
      '  <h3>' + (rate >= 80 ? '做得不错' : rate >= 60 ? '继续巩固' : '重点复习') + '</h3>',
      '  <p>' + C.esc(MC.Quiz.MODE[r.mode] || '练习') + ' · 共 ' + r.total + ' 题</p>',
      '  <div class="result-stat"><div><b>' + r.right + '</b><span>答对</span></div><div><b>' + r.wrong + '</b><span>答错</span></div><div><b>' + rate + '%</b><span>正确率</span></div></div>',
      '  <button class="big-btn" data-act="quiz-start" data-mode="' + r.mode + '">再来一组</button>'
    ];
    if (r.wrong) html.push('<button class="ghost-btn" data-act="quiz-start" data-mode="wrong">只练本组错题 →</button>');
    html.push('<button class="ghost-btn" data-act="quiz">返回题库</button></div>');
    if (r.wrong) {
      html.push('<h3 class="sec-h">错题解析</h3><div class="quiz-review-list">');
      r.results.filter(function (x) { return !x.ok; }).forEach(function (x, i) {
        html.push('<div class="qrv-item"><div class="qrv-q">' + (i + 1) + '. ' + C.esc(x.q.q) + '</div>');
        html.push('<div class="qrv-a">正确答案：<b>' + C.esc(x.answer) + '</b></div>');
        html.push('<div class="qrv-exp">' + C.esc(x.q.exp) + '</div></div>');
      });
      html.push('</div>');
    }
    render(html.join(''));
  };

  UI.quizWrong = function () {
    var sub = S.data.subject;
    var ids = S.wrongIds(sub);
    var html = [
      '<div class="bar"><button data-act="quiz" class="back">‹ 题库</button><h2>错题本</h2>',
      '  <button data-act="switch-subject" class="switch-mini">' + (sub === 'bio' ? '生物' : '物理') + '</button></div>'
    ];
    if (!ids.length) {
      html.push('<div class="empty"><div class="empty-ico">✓</div><h3>错题本是空的</h3><p>做错的题会自动收进这里，连续答对 2 次移出。</p><button class="big-btn" data-act="quiz">去刷题</button></div>');
    } else {
      html.push('<p class="lead">共 ' + ids.length + ' 道错题 · 连续答对 2 次自动移出。</p>');
      html.push('<div class="export-strip"><div class="es-head"><b>导出抽查表</b><small>真 .xlsx · 生物/物理分表 + 统计页 · Excel/WPS 直接打开</small></div>'
        + '<div class="es-btns"><button data-act="quiz-xlsx">导出错题本 Excel ↓</button></div></div>');
      html.push('<button class="big-btn" data-act="quiz-start" data-mode="wrong">全部重做 →</button><div class="quiz-wrong-list">');
      ids.forEach(function (id, i) {
        var q = MC.Quiz.byId[id]; if (!q) return;
        var w = S.data.quiz.wrong[id];
        var it = T.get(q.sid);
        html.push('<div class="qw-item">');
        html.push('<div class="qw-top"><span class="qw-n">' + (i + 1) + '</span><div><b>' + C.esc(q.q) + '</b><small>错 ' + w.count + ' 次 · ' + w.last + (it ? ' · ' + C.esc(it.section.name) : '') + '</small></div></div>');
        html.push('<div class="qw-ops"><button data-act="quiz-redo-one" data-id="' + id + '">重做本题</button><button data-act="quiz-wrong-remove" data-id="' + id + '">移除</button></div></div>');
      });
      html.push('</div>');
    }
    render(html.join(''));
  };

  // ============ 复习 ============
  UI.review = function () {
    var due = S.dueList();
    var html = ['<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>复习巩固</h2></div>'];
    if (!due.length) {
      html.push('<div class="empty"><div class="empty-ico">✓</div><h3>没有待复习的内容</h3><p>学过的知识点会按遗忘曲线在这里提醒你。</p><button class="big-btn" data-act="home">去学习</button></div>');
    } else {
      html.push('<p class="lead">共 ' + due.length + ' 节待复习，按计划回顾效果最好。</p><div class="review-list">');
      due.forEach(function (sid) {
        var it = T.get(sid);
        if (!it) return;
        html.push('<div class="review-item" data-act="study" data-sid="' + sid + '"><b>' + C.esc(it.section.name) + '</b><small>' + C.esc(it.book.name) + ' · ' + C.esc(it.chapter.name) + '</small><span class="rv-go">复习 ›</span></div>');
      });
      html.push('</div>');
    }
    render(html.join(''));
  };

  // ============ 报告 ============
  UI.report = function () {
    var weak = S.weakList(10);
    var d = S._daily();
    var st = S.data.stats.streak;
    var tot = S.data.stats.totals;
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>学习报告</h2></div>',
      '<div class="stat-row">',
      '  <div class="stat"><b>' + tot.learned + '</b><span>累计学时</span></div>',
      '  <div class="stat"><b>' + tot.sessions + '</b><span>完成次数</span></div>',
      '  <div class="stat"><b>' + st.count + '</b><span>连续天数</span></div>',
      '</div>',
      '<div class="stat-row"><div class="stat"><b>' + d.right + '</b><span>今日掌握</span></div>',
      '  <div class="stat"><b>' + d.wrong + '</b><span>今日待巩固</span></div>',
      '  <div class="stat"><b>' + S.dueList().length + '</b><span>待复习</span></div></div>',
      '<h3 class="sec-h">薄弱项 TOP 10</h3>'
    ];
    if (!weak.length) {
      html.push('<div class="empty small"><p>还没有数据。学几节后这里会列出需要重点复习的知识点。</p></div>');
    } else {
      html.push('<div class="weak-list">');
      weak.forEach(function (w, i) {
        var it = T.get(w.sid);
        if (!it) return;
        html.push('<div class="weak-item" data-act="study" data-sid="' + w.sid + '"><span class="weak-n">' + (i + 1) + '</span><div><b>' + C.esc(it.section.name) + '</b><small>' + C.esc(it.book.name) + '</small></div><span class="weak-tag">需复习</span></div>');
      });
      html.push('</div>');
    }
    render(html.join(''));
  };

  // ============ AI 答疑 ============
  UI.ask = function () {
    var cfg = S.data.settings.ai;
    var online = !!(cfg.key && cfg.endpoint);
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>AI 答疑</h2>',
      '  <button data-act="ask-clear" class="switch-mini">清空</button></div>',
      '<div class="ask-status"><span class="ask-badge ' + (online ? 'on' : '') + '">' + (online ? '在线 AI' : '本地知识库') + '</span>',
      '  <span>' + (S.data.subject === 'bio' ? '高中生物' : '高中物理') + ' · ' + (online ? C.esc(cfg.model) : '离线可用') + '</span>',
      '  <button data-act="settings">配置 ›</button></div>',
      '<div class="ask-quick">' + MC.AI.quick(S.data.subject).map(function (x) {
        return '<button data-act="ask-quick" data-q="' + C.esc(x) + '">' + C.esc(x) + '</button>';
      }).join('') + '</div>',
      '<div class="ask-thread" id="ask-thread"></div>',
      '<div class="ask-inputbar"><input id="ask-input" type="text" placeholder="问一个生物 / 物理问题…" autocomplete="off">',
      '  <button data-act="ask-send">发送</button></div>'
    ];
    render(html.join(''));
    UI.renderAskThread();
    var input = C.$('#ask-input');
    if (input) input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { UI.askSend(this.value); this.value = ''; }
    });
  };

  UI.renderAskThread = function () {
    var el = C.$('#ask-thread');
    if (!el) return;
    if (!askMsgs.length) {
      el.innerHTML = '<div class="ask-empty"><div class="ask-empty-ico">✦</div><b>问点什么</b>'
        + '<p>直接输入问题，或点上方快捷问题。<br>没配 API Key 也能用——本地知识库会从教材大纲里找答案。</p></div>';
      return;
    }
    el.innerHTML = askMsgs.map(function (m) {
      if (m.role === 'user') return '<div class="ask-msg user"><div class="ask-bubble">' + C.esc(m.text) + '</div></div>';
      var h = ['<div class="ask-msg ai"><div class="ask-bubble ' + (m.loading ? 'loading' : '') + '">'];
      h.push('<div class="ask-answer">' + C.esc(m.text) + '</div>');
      if (m.refs && m.refs.length) {
        h.push('<div class="ask-refs"><b>关联知识点</b>');
        m.refs.forEach(function (r) {
          h.push('<div class="ask-ref" data-act="study" data-sid="' + r.sid + '"><span>' + C.esc(r.section) + '</span>'
            + '<small>' + C.esc(r.book) + ' · ' + C.esc(r.chapter) + '</small><em>去学习 ›</em></div>');
        });
        h.push('</div>');
      }
      if (m.questions && m.questions.length) {
        h.push('<div class="ask-refs"><b>配套练习</b>');
        m.questions.forEach(function (q) {
          h.push('<div class="ask-ref" data-act="ask-question" data-id="' + q.id + '"><span>' + C.esc(q.q) + '</span><em>做题 ›</em></div>');
        });
        h.push('</div>');
      }
      h.push('</div></div>');
      return h.join('');
    }).join('');
    el.scrollTop = el.scrollHeight;
  };

  UI.askSend = function (text) {
    text = String(text == null ? '' : text).trim();
    if (!text) return;
    askMsgs.push({ role: 'user', text: text });
    askMsgs.push({ role: 'ai', text: '正在检索教材资料…', loading: true });
    UI.renderAskThread();
    MC.AI.ask(text, { subject: S.data.subject }).then(function (r) {
      askMsgs[askMsgs.length - 1] = { role: 'ai', text: r.text, refs: r.refs, questions: r.questions, mode: r.mode };
      UI.renderAskThread();
    });
  };

  UI.askClear = function () { askMsgs = []; UI.ask(); };

  // ============ 设置 ============
  UI.settings = function () {
    var cfg = S.data.settings.ai;
    var html = [
      '<div class="bar"><button data-act="home" class="back">‹ 返回</button><h2>设置</h2></div>',
      '<div class="setting-group"><h3>学习</h3>',
      '  <div class="setting-row"><span>每日目标（节）</span><input type="number" id="set-goal" min="1" max="30" value="' + S.data.settings.goal + '"></div>',
      '  <div class="setting-row"><span>显示公式（KaTeX）</span><input type="checkbox" id="set-fx" ' + (S.data.settings.showFx ? 'checked' : '') + '></div>',
      '</div>',
      '<div class="setting-group"><h3>AI 答疑</h3>',
      '  <div class="setting-row"><span>服务商预设</span><select id="ai-provider">' + MC.AI.PRESETS.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === cfg.provider ? ' selected' : '') + '>' + C.esc(p.name) + ' · ' + C.esc(p.tip) + '</option>';
      }).join('') + '</select></div>',
      '  <div class="setting-row col"><span>接口地址</span><input type="text" id="ai-endpoint" value="' + C.esc(cfg.endpoint) + '" placeholder="https://…/chat/completions"></div>',
      '  <div class="setting-row col"><span>模型名称</span><input type="text" id="ai-model" value="' + C.esc(cfg.model) + '" placeholder="deepseek-chat"></div>',
      '  <div class="setting-row col"><span>API Key</span><input type="password" id="ai-key" value="' + C.esc(cfg.key) + '" placeholder="留空则使用本地知识库"></div>',
      '  <div class="setting-row"><span>测试连接</span><button class="mini-btn" data-act="ai-test">测试</button></div>',
      '  <p class="hint ai-hint">Key 只存本机浏览器，不会上传到本项目服务器；未填 Key 时答疑走本地知识库，完全离线。</p>',
      '</div>',
      '<div class="setting-group"><h3>数据</h3>',
      '  <div class="setting-row"><span>导出学习数据</span><button class="mini-btn" data-act="export">导出</button></div>',
      '  <div class="setting-row"><span>导入学习数据</span><label class="mini-btn file-btn">导入<input type="file" id="import-file" accept=".json" style="display:none"></label></div>',
      '  <div class="setting-row danger"><span>清空所有进度</span><button class="mini-btn" data-act="reset">清空</button></div>',
      '</div>',
      '<div class="setting-group"><h3>关于</h3>',
      '  <p class="about">' + C.esc(MC.APP.name) + ' v' + MC.APP.version + '<br>内容依据：人教版2019课标版高中教材大纲<br>生物 5 册 82 节 · 物理 6 册 122 节<br>零联网 · 数据仅存本机</p>',
      '</div>'
    ];
    render(html.join(''));

    C.$('#set-goal').addEventListener('change', function () {
      S.data.settings.goal = Math.max(1, Math.min(30, parseInt(this.value, 10) || 5)); S.save(); C.toast('目标已更新');
    });
    C.$('#set-fx').addEventListener('change', function () {
      S.data.settings.showFx = this.checked; S.save();
    });
    C.$('#import-file').addEventListener('change', function () {
      var f = this.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { C.toast(S.importJSON(reader.result) ? '导入成功' : '文件格式错误'); UI.settings(); };
      reader.readAsText(f);
    });

    C.$('#ai-provider').addEventListener('change', function () {
      var p = MC.AI.preset(this.value);
      cfg.provider = p.id;
      if (p.id !== 'custom') { cfg.endpoint = p.endpoint; cfg.model = p.model; }
      S.save(); UI.settings();
      C.toast('已切换 ' + p.name);
    });
    [['#ai-endpoint', 'endpoint'], ['#ai-model', 'model'], ['#ai-key', 'key']].forEach(function (pair) {
      C.$(pair[0]).addEventListener('change', function () {
        cfg[pair[1]] = this.value.trim(); S.save(); C.toast('AI 配置已保存');
      });
    });
  };

  UI.aiTest = function () {
    var cfg = S.data.settings.ai;
    if (!cfg.key || !cfg.endpoint) { C.toast('先填接口地址和 API Key'); return; }
    C.toast('正在测试…');
    MC.AI.ask('一句话说明什么是主动运输', { subject: 'bio', config: cfg }).then(function (r) {
      C.toast(r.mode === 'online' ? '连接成功（' + r.model + '）' : '连接失败，已降级本地：' + r.text.split('\n')[0].slice(0, 24));
    });
  };

})(typeof window !== 'undefined' ? window : globalThis);

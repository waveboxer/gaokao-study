/* AI 答疑引擎 · 双模式（逻辑层，不碰 DOM）
 * 1) local：本地知识库检索（中文 2-gram + IDF 评分），无 Key 也能用
 * 2) online：OpenAI 兼容 API（DeepSeek / 通义 / 智谱 / Kimi / 自定义），
 *    把本地检索结果作为上下文注入 system prompt；失败自动降级 local
 * 数据只存本机，Key 不随任何请求外发（除用户配置的服务商）
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  var PRESETS = [
    { id: 'deepseek', name: 'DeepSeek', endpoint: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat', tip: '国内直连，性价比高' },
    { id: 'qwen', name: '通义千问', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen-plus', tip: '阿里云兼容模式' },
    { id: 'glm', name: '智谱 GLM', endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions', model: 'glm-4-flash', tip: '智谱开放平台' },
    { id: 'kimi', name: 'Kimi', endpoint: 'https://api.moonshot.cn/v1/chat/completions', model: 'moonshot-v1-8k', tip: '月之暗面' },
    { id: 'custom', name: '自定义', endpoint: '', model: '', tip: '任意 OpenAI 兼容接口' }
  ];

  function preset(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return PRESETS[0];
  }

  /* ---------- 中文 2-gram 分词 ---------- */
  function tokens(s) {
    var raw = String(s == null ? '' : s).toLowerCase()
      .replace(/[，。、；：！？（）【】「」《》""''"'.,;:!?()\[\]{}<>/\s\-_+=*#~`|]/g, ' ');
    var out = [];
    raw.split(/\s+/).forEach(function (seg) {
      if (!seg) return;
      if (/^[a-z0-9]+$/.test(seg)) { out.push(seg); return; }
      if (seg.length === 1) { out.push(seg); return; }
      for (var i = 0; i < seg.length - 1; i++) out.push(seg.substr(i, 2));
    });
    return out;
  }
  function tf(list) {
    var m = {};
    list.forEach(function (t) { m[t] = (m[t] || 0) + 1; });
    return m;
  }

  /* ---------- 本地索引 ---------- */
  var AI = MC.AI = {
    PRESETS: PRESETS,
    preset: preset,
    docs: [],
    df: {},
    ready: false,

    buildIndex: function () {
      var docs = [], df = {}, self = this;
      function add(d) {
        if (!d.subject) return;
        var text = [d.title, d.body, (d.kp || []).join(' '), d.trap || '', (d.fx || []).join(' ')].join(' ');
        var tt = tf(tokens(d.title)), bt = tf(tokens(text));
        d.tf = {};
        Object.keys(bt).forEach(function (k) { d.tf[k] = bt[k] + (tt[k] || 0) * 2; });
        Object.keys(d.tf).forEach(function (k) { df[k] = (df[k] || 0) + 1; });
        docs.push(d);
      }
      ['bio', 'phy'].forEach(function (sub) {
        var subData = sub === 'bio' ? MC.BIO : MC.PHY;
        if (!subData) return;
        subData.books.forEach(function (b) {
          b.chapters.forEach(function (c) {
            c.sections.forEach(function (s) {
              add({ subject: sub, sid: s.id, kind: 'section',
                title: s.name, book: b.name, chapter: c.name, section: s.name,
                kp: s.kp || [], trap: s.trap || '', fx: s.fx || [], body: '' });
            });
          });
        });
      });
      (MC.QUIZ || []).forEach(function (q) {
        add({ subject: q.subject, sid: q.sid, kind: 'quiz', qid: q.id,
          title: q.q, body: (q.exp || '') + ' ' + (q.opts || []).join(' '),
          book: '', chapter: '', section: '' });
      });
      this.docs = docs; this.df = df; this.ready = true;
      return this;
    },

    // 返回 [{doc, score}]，按相关度降序
    search: function (question, opt) {
      opt = opt || {};
      if (!this.ready) this.buildIndex();
      var qtokens = tokens(question);
      if (!qtokens.length) return [];
      var N = this.docs.length, self = this;
      var uniq = {};
      qtokens.forEach(function (t) { uniq[t] = 1; });
      var qs = Object.keys(uniq);
      var scored = [];
      this.docs.forEach(function (d) {
        var score = 0;
        qs.forEach(function (t) {
          var f = d.tf[t]; if (!f) return;
          var idf = Math.log(1 + N / (1 + (self.df[t] || 0)));
          score += idf * Math.min(f, 4);
        });
        if (!score) return;
        if (opt.subject && d.subject !== opt.subject) score *= 0.35; // 跨科降权，不排除
        scored.push({ doc: d, score: score });
      });
      scored.sort(function (a, b) { return b.score - a.score; });
      return scored.slice(0, opt.limit || 8);
    },

    /* 本地回答：聚合命中节，返回结构化结果 */
    localAnswer: function (question, opt) {
      opt = opt || {};
      var hits = this.search(question, { subject: opt.subject, limit: 10 });
      var maxRefs = opt.refs || 2, maxQ = opt.questions || 2;
      var refs = [], seen = {};
      var questions = [];
      var top = hits.length ? hits[0].score : 0;
      var floor = top * 0.28; // 过滤弱相关，避免推荐噪声
      hits.forEach(function (h) {
        if (h.score < floor) return;
        var d = h.doc;
        if (d.kind === 'section' && !seen[d.sid]) {
          seen[d.sid] = 1;
          refs.push({ sid: d.sid, subject: d.subject, book: d.book, chapter: d.chapter,
            section: d.section, kp: d.kp, trap: d.trap, fx: d.fx, score: h.score });
        } else if (d.kind === 'quiz' && questions.length < maxQ) {
          var q = MC.Quiz.byId[d.qid];
          if (q) questions.push(q);
        }
      });
      refs = refs.slice(0, maxRefs);

      var lines = [];
      if (!refs.length && !questions.length) {
        lines.push('本地资料里没找到直接对应的知识点。换个说法试试，比如「什么是主动运输」「平抛运动的速度公式」。');
      } else {
        lines.push('根据教材大纲，跟这个问题最相关的内容是：');
        refs.forEach(function (r, i) {
          lines.push('\n【' + (i + 1) + '】' + r.section + '（' + r.book + ' · ' + r.chapter + '）');
          if (r.kp && r.kp.length) lines.push('核心知识点：' + r.kp.slice(0, 5).join('；'));
          if (r.trap) lines.push('易错提醒：' + r.trap);
          if (r.fx && r.fx.length) lines.push('公式：' + r.fx.join('；'));
        });
        if (questions.length) {
          lines.push('\n配套练习（点题卡可查看解析）：');
          questions.forEach(function (q, i) { lines.push((i + 1) + '. ' + q.q); });
        }
      }
      return { mode: 'local', text: lines.join('\n'), refs: refs, questions: questions, hits: hits.length };
    },

    /* 构建注入在线模型的上下文 */
    context: function (question, opt) {
      var ans = this.localAnswer(question, { subject: opt.subject, refs: 3, questions: 2 });
      var parts = [];
      ans.refs.forEach(function (r) {
        parts.push('## ' + r.section + '\n知识点：' + (r.kp || []).join('；')
          + '\n易错点：' + (r.trap || '无') + '\n公式：' + (r.fx || []).join('；'));
      });
      ans.questions.forEach(function (q) {
        parts.push('## 相关例题\n题目：' + q.q + '\n答案：' + (MC.Quiz.answerText(q)) + '\n解析：' + q.exp);
      });
      return { text: parts.join('\n\n') || '（本地资料未命中，请依据高中生物/物理教材常识作答，并说明不确定处。）', local: ans };
    },

    systemPrompt: '你是高中理科自学助手，只回答高中生物和物理问题。'
      + '要求：①先给结论再解释，控制在 300 字以内；②用中文，公式用 LaTeX；'
      + '③优先依据下面提供的人教版2019课标版教材资料，资料不足时明确说明，不要编造；'
      + '④结尾给一句"记忆要点"。\n\n【教材资料】\n',

    /* 在线问答。返回 Promise<{mode,text,refs,questions}> */
    ask: function (question, opt) {
      opt = opt || {};
      var cfg = opt.config || (MC.Store && MC.Store.data.settings.ai) || {};
      var ctx = this.context(question, { subject: opt.subject });
      if (!cfg.key || !cfg.endpoint) {
        var local = ctx.local;
        local.text = local.text + '\n\n—— 当前为本地知识库回答。在「设置 → AI 答疑」填入 API Key 可获得深度解答。';
        return Promise.resolve(local);
      }
      var body = {
        model: cfg.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: this.systemPrompt + ctx.text },
          { role: 'user', content: question }
        ],
        temperature: 0.3,
        stream: false
      };
      var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 60000) : null;
      var self = this;
      return fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify(body),
        signal: ctl ? ctl.signal : undefined
      }).then(function (res) {
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) throw new Error('API Key 无效或已过期，请到设置里更新');
          if (res.status === 429) throw new Error('请求过于频繁或余额不足，请稍后再试');
          throw new Error('服务返回 ' + res.status);
        }
        return res.json();
      }).then(function (json) {
        var text = json && json.choices && json.choices[0]
          && json.choices[0].message && json.choices[0].message.content;
        if (!text) throw new Error('服务返回内容为空');
        return { mode: 'online', text: String(text), refs: ctx.local.refs,
          questions: ctx.local.questions, model: cfg.model };
      }).catch(function (e) {
        var msg = e && e.name === 'AbortError' ? '请求超时（60 秒）' : (e && e.message) || '网络错误';
        var local = ctx.local;
        local.text = '在线答疑失败：' + msg + '\n\n已切换为本地知识库回答：\n' + local.text;
        local.mode = 'fallback';
        return local;
      }).then(function (r) { if (timer) clearTimeout(timer); return r; });
    },

    /* 快捷问题（按学科） */
    quick: function (subject) {
      return subject === 'phy' ? [
        '平抛运动的规律是什么？',
        '牛顿第二定律怎么用？',
        '闭合电路欧姆定律是什么？',
        '光电效应说明了什么？'
      ] : [
        '主动运输和协助扩散的区别？',
        '光合作用的暗反应过程？',
        '有丝分裂各时期特点？',
        'DNA 半保留复制的证据？'
      ];
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);

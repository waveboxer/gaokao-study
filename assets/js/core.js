/* 核心层：DOM 工具、格式化、Toast、KaTeX 公式渲染降级、MC.APP 元信息 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  // 版本号单一数据源
  MC.APP = {
    name: '高中理科自学助手',
    version: '1.4.0',
    build: 5,
    tagline: '生物 · 物理 | 人教版2019课标版'
  };

  var Core = MC.Core = {};

  Core.$ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  Core.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  Core.el = function (tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  };

  Core.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  Core.today = function () {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  };

  // Toast
  var toastTimer = null;
  Core.toast = function (msg, ms) {
    var box = Core.$('#toast');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('show'); }, ms || 1800);
  };

  // 公式渲染：优先 KaTeX（若已加载），否则降级为等宽文本
  Core.formula = function (tex) {
    if (root.katex && typeof root.katex.renderToString === 'function') {
      try {
        return root.katex.renderToString(tex, { throwOnError: false, displayMode: false });
      } catch (e) { /* fall through */ }
    }
    return '<code class="fx-fallback">' + Core.esc(tex) + '</code>';
  };

  Core.renderFormulas = function (ctx) {
    Core.$$('.fx-slot', ctx).forEach(function (node) {
      var tex = node.getAttribute('data-tex');
      if (tex && !node.getAttribute('data-done')) {
        node.innerHTML = Core.formula(tex);
        node.setAttribute('data-done', '1');
      }
    });
  };

  // 数字/百分比
  Core.pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };

  // 手动转义 LaTeX 文本用于 data 属性
  Core.attr = function (s) { return Core.esc(s); };

})(typeof window !== 'undefined' ? window : globalThis);

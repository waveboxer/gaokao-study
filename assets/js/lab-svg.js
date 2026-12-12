/* 实验 SVG 绘制引擎：纯函数，参数→SVG字符串，零依赖离线
 * 每个 draw* 返回完整 <svg>；所有坐标基于 viewBox 0 0 400 260
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};
  var D = MC.LabDraw = {};

  var W = 400, H = 260;
  function svg(inner) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="lab-svg" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
  }
  function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); }
  function txt(x, y, s, opt) {
    opt = opt || {};
    return '<text x="' + x + '" y="' + y + '" fill="' + (opt.fill || '#334155') + '" font-size="' + (opt.size || 12) + '" text-anchor="' + (opt.anchor || 'start') + '" font-weight="' + (opt.weight || 400) + '"' + (opt.family ? ' font-family="' + opt.family + '"' : '') + '>' + esc(s) + '</text>';
  }
  function line(x1, y1, x2, y2, opt) {
    opt = opt || {};
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (opt.stroke || '#64748b') + '" stroke-width="' + (opt.w || 2) + '"' + (opt.dash ? ' stroke-dasharray="' + opt.dash + '"' : '') + (opt.marker ? ' marker-end="url(#' + opt.marker + ')"' : '') + '/>';
  }
  function rect(x, y, w, h, opt) {
    opt = opt || {};
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (opt.rx || 4) + '" fill="' + (opt.fill || '#fff') + '" stroke="' + (opt.stroke || '#cbd5e1') + '" stroke-width="' + (opt.sw || 1.5) + '"' + (opt.op ? ' opacity="' + opt.op + '"' : '') + '/>';
  }
  function circle(cx, cy, r, opt) {
    opt = opt || {};
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (opt.fill || '#fff') + '" stroke="' + (opt.stroke || '#334155') + '" stroke-width="' + (opt.sw || 1.5) + '"' + (opt.op ? ' opacity="' + opt.op + '"' : '') + '/>';
  }
  function path(d, opt) {
    opt = opt || {};
    return '<path d="' + d + '" fill="' + (opt.fill || 'none') + '" stroke="' + (opt.stroke || '#334155') + '" stroke-width="' + (opt.w || 2) + '"' + (opt.dash ? ' stroke-dasharray="' + opt.dash + '"' : '') + (opt.marker ? ' marker-end="url(#' + opt.marker + ')"' : '') + '/>';
  }
  // 图例/标题
  function title(t) { return '<text x="16" y="26" font-size="16" font-weight="700" fill="#1e293b">' + esc(t) + '</text>'; }
  function label(x, y, t, opt) { opt = opt || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (opt.size || 12) + '" fill="' + (opt.color || '#475569') + '"' + (opt.anchor ? ' text-anchor="' + opt.anchor + '"' : '') + (opt.bold ? ' font-weight="700"' : '') + '>' + esc(t) + '</text>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  // 箭头定义
  function defs() {
    return '<defs>' +
      '<marker id="ah" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#334155"/></marker>' +
      '<marker id="ahr" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#dc2626"/></marker>' +
      '<marker id="ahb" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#2563eb"/></marker>' +
      '</defs>';
  }

  // ============ 生物实验 ============
  var Bio = {};

  Bio.osmosis = function (p) {
    var conc = p.conc;
    var shrink = Math.min(1, conc / 0.4);
    var cellR = 46 - shrink * 26;
    var inner = defs() + title('质壁分离与复原');
    // 细胞壁
    inner += rect(120, 70, 160, 130, { rx: 8, fill: '#fef3c7', stroke: '#d97706', sw: 3 });
    // 原生质体（随浓度收缩）
    inner += '<ellipse cx="200" cy="135" rx="' + (72 - shrink * 40) + '" ry="' + (56 - shrink * 30) + '" fill="#fde68a" stroke="#b45309" stroke-width="2"/>';
    // 液泡
    inner += '<ellipse cx="200" cy="135" rx="' + (48 - shrink * 34) + '" ry="' + (36 - shrink * 24) + '" fill="#fcd34d" opacity="0.7"/>';
    // 细胞核
    inner += circle(200 - (72 - shrink * 40) * 0.45, 135 - 14, 8, { fill: '#92400e', stroke: '#78350f' });
    // 外界溶液点
    for (var i = 0; i < 14; i++) {
      var x = 96 + (i * 37) % 220, y = 55 + (i * 53) % 170;
      if (x > 118 && x < 282 && y > 68 && y < 202) continue;
      inner += circle(x, y, 3, { fill: '#60a5fa', stroke: 'none', op: 0.7 });
    }
    inner += label(200, 222, '外界溶液 ' + conc.toFixed(2) + ' mol/L', { anchor: 'middle', bold: true });
    inner += label(200, 60, conc >= 0.25 ? '细胞失水 → 质壁分离' : (conc === 0 ? '细胞吸水 → 复原' : '接近等渗'), { anchor: 'middle', color: conc >= 0.25 ? '#dc2626' : '#16a34a', bold: true });
    inner += label(200, 242, '黄色=细胞壁/原生质层  蓝点=蔗糖分子', { anchor: 'middle', size: 11 });
    return svgWrap(inner);
  };

  Bio.enzyme = function (p) {
    var isTemp = p.factor === 'temp';
    var v = p.val;
    var opt = isTemp ? 37 : 7;
    var active = isTemp
      ? Math.max(0, 100 - Math.pow((v - opt) / 45, 2) * 110 - (v > 70 ? (v - 70) * 4 : 0))
      : Math.max(0, 100 - Math.pow((v - opt) / 3.5, 2) * 9);
    active = Math.max(0, Math.min(100, active));
    var inner = defs() + title('影响酶活性的因素 · ' + (isTemp ? '温度' : 'pH'));
    // 坐标轴
    var x0 = 60, y0 = 210, w = 310, h = 170;
    inner += line(x0, y0, x0 + w, y0, { marker: 'ah' });
    inner += line(x0, y0, x0, y0 - h, { marker: 'ah' });
    // 曲线
    var pts = [];
    for (var i = 0; i <= 100; i++) {
      var xv = isTemp ? i : (i / 100) * 14;
      var act = isTemp
        ? Math.max(0, 100 - Math.pow((xv - opt) / 45, 2) * 110 - (xv > 70 ? (xv - 70) * 4 : 0))
        : Math.max(0, 100 - Math.pow((xv - opt) / 3.5, 2) * 9);
      pts.push((x0 + (i / 100) * w).toFixed(1) + ',' + (y0 - Math.min(100, Math.max(0, act)) / 100 * h).toFixed(1));
    }
    inner += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#2563eb" stroke-width="2.5"/>';
    // 当前点
    var cx = x0 + (isTemp ? v / 100 : v / 14) * w, cy = y0 - active / 100 * h;
    inner += line(cx, y0, cx, cy, { dash: '4 3', stroke: '#dc2626' });
    inner += circle(cx, cy, 6, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += label(cx + 8, cy - 8, '活性 ' + Math.round(active) + '%', { color: '#dc2626', bold: true });
    inner += label(x0 + w, y0 + 20, isTemp ? '温度 (℃)' : 'pH', { anchor: 'end' });
    inner += label(x0 - 8, y0 - h, '酶活性', { anchor: 'end' });
    inner += label(x0, y0 + 20, isTemp ? '0' : '0', { anchor: 'middle' });
    inner += label(x0 + w, y0 - h + 2, '100%', { anchor: 'end' });
    return svgWrap(inner);
  };

  Bio.photosynthesis = function (p) {
    var light = p.light, co2 = p.co2;
    var gross = Math.min(100, (light * 0.9) * (co2 / 600) + (light > 80 ? 8 : 0));
    var resp = 15;
    var net = gross - resp;
    var inner = defs() + title('光照强度与光合速率');
    // 叶绿体示意
    inner += '<ellipse cx="90" cy="120" rx="52" ry="38" fill="#bbf7d0" stroke="#16a34a" stroke-width="2.5"/>';
    inner += label(90, 116, '叶绿体', { anchor: 'middle', bold: true, color: '#14532d' });
    for (var i = 0; i < 4; i++) inner += rect(70 + i * 12, 128, 9, 14, { fill: '#4ade80', stroke: '#16a34a', sw: 1, rx: 2 });
    // 阳光箭头
    inner += line(90, 40, 90, 78, { marker: 'ahr', stroke: '#f59e0b', w: 3 });
    inner += label(98, 50, '光 ' + light + '%', { color: '#b45309', bold: true });
    // CO2 箭头
    inner += line(30, 160, 62, 145, { marker: 'ahb', stroke: '#2563eb', w: 2 });
    inner += label(18, 175, 'CO₂ ' + co2, { color: '#1d4ed8', size: 11 });
    // 速率条
    var bx = 170, by = 80, bw = 200, bh = 24;
    inner += label(bx, by - 10, '总光合速率', { bold: true });
    inner += rect(bx, by, bw, bh, { fill: '#e2e8f0' });
    inner += rect(bx, by, bw * gross / 100, bh, { fill: '#22c55e', stroke: 'none' });
    inner += label(bx + bw + 6, by + 17, Math.round(gross) + '%', { bold: true });
    inner += label(bx, by + 58, '呼吸消耗', { bold: true });
    inner += rect(bx, by + 68, bw, bh, { fill: '#e2e8f0' });
    inner += rect(bx, by + 68, bw * resp / 100, bh, { fill: '#f97316', stroke: 'none' });
    inner += label(bx + bw + 6, by + 85, resp + '%', { bold: true });
    inner += label(bx, by + 130, '净光合速率', { bold: true });
    inner += rect(bx, by + 140, bw, bh + 6, { fill: '#e2e8f0' });
    inner += rect(bx, by + 140, bw * Math.max(0, net) / 100, bh + 6, { fill: net > 0 ? '#16a34a' : '#dc2626', stroke: 'none' });
    inner += label(bx + bw + 6, by + 158, (net > 0 ? '+' : '') + Math.round(net) + '%', { bold: true, color: net > 0 ? '#16a34a' : '#dc2626' });
    inner += label(200, 240, net > 0 ? '净光合>0，有机物积累' : '净光合≤0，无有机物积累', { anchor: 'middle', bold: true, color: net > 0 ? '#16a34a' : '#dc2626' });
    return svgWrap(inner);
  };

  Bio.respiration = function (p) {
    var o2 = p.o2;
    var aerobic = o2, anaerobic = 100 - o2;
    var atp = aerobic * 32 / 100 + anaerobic * 2 / 100;
    var inner = defs() + title('细胞呼吸方式比较');
    inner += rect(30, 55, 150, 120, { rx: 8, fill: '#dcfce7', stroke: '#16a34a', sw: 2 });
    inner += label(105, 80, '有氧呼吸', { anchor: 'middle', bold: true, color: '#14532d' });
    inner += label(105, 105, '葡萄糖 + O₂', { anchor: 'middle', size: 11 });
    inner += label(105, 125, '→ CO₂ + H₂O', { anchor: 'middle', size: 11 });
    inner += label(105, 150, '大量能量 (32ATP)', { anchor: 'middle', size: 11, color: '#16a34a', bold: true });
    inner += rect(220, 55, 150, 120, { rx: 8, fill: '#fef3c7', stroke: '#d97706', sw: 2 });
    inner += label(295, 80, '无氧呼吸', { anchor: 'middle', bold: true, color: '#92400e' });
    inner += label(295, 105, '葡萄糖 →', { anchor: 'middle', size: 11 });
    inner += label(295, 125, '酒精+CO₂ / 乳酸', { anchor: 'middle', size: 11 });
    inner += label(295, 150, '少量能量 (2ATP)', { anchor: 'middle', size: 11, color: '#b45309', bold: true });
    // 比例条
    inner += label(40, 200, '有氧比例', { bold: true });
    inner += rect(40, 208, 330, 18, { fill: '#e2e8f0' });
    inner += rect(40, 208, 330 * aerobic / 100, 18, { fill: '#22c55e', stroke: 'none' });
    inner += rect(40 + 330 * aerobic / 100, 208, 330 * anaerobic / 100, 18, { fill: '#f59e0b', stroke: 'none' });
    inner += label(200, 245, '氧气供应 ' + o2 + '% · 约产生 ' + atp.toFixed(1) + ' ATP/葡萄糖', { anchor: 'middle', bold: true });
    return svgWrap(inner);
  };

  Bio.mitosis = function (p) {
    var phase = parseInt(p.phase, 10);
    var names = ['间期', '前期', '中期', '后期', '末期'];
    var descs = [
      'DNA复制，染色质呈细丝状',
      '染色体出现，核膜核仁消失，纺锤体形成',
      '着丝粒排列在赤道板上（观察最佳期）',
      '着丝粒分裂，姐妹染色单体移向两极',
      '染色体解螺旋，核膜重建，细胞板形成'
    ];
    var inner = defs() + title('有丝分裂 · ' + names[phase]);
    inner += '<ellipse cx="200" cy="135" rx="95" ry="75" fill="#fef9c3" stroke="#ca8a04" stroke-width="2.5"/>';
    if (phase === 0) {
      inner += path('M150,135 q30,-20 50,0 t50,0', { stroke: '#a16207', w: 3 });
      inner += circle(200, 135, 16, { fill: '#fde047', stroke: '#a16207' });
    } else if (phase === 1) {
      for (var i = 0; i < 4; i++) inner += path('M' + (170 + i * 20) + ',100 q8,35 0,70', { stroke: '#dc2626', w: 4 });
      inner += line(120, 135, 280, 135, { dash: '3 3', stroke: '#94a3b8' });
    } else if (phase === 2) {
      for (var j = 0; j < 5; j++) inner += line(200, 85 + j * 24, 200, 100 + j * 24, { stroke: '#dc2626', w: 5 });
      inner += line(130, 135, 270, 135, { dash: '5 3', stroke: '#2563eb', w: 2 });
      inner += label(272, 130, '赤道板', { color: '#2563eb', size: 11 });
    } else if (phase === 3) {
      for (var k = 0; k < 4; k++) {
        inner += line(180, 95 + k * 24, 145, 95 + k * 24, { marker: 'ahr', stroke: '#dc2626', w: 3 });
        inner += line(220, 95 + k * 24, 255, 95 + k * 24, { marker: 'ahr', stroke: '#dc2626', w: 3 });
      }
    } else {
      inner += '<ellipse cx="160" cy="135" rx="34" ry="28" fill="#fef08a" stroke="#a16207" stroke-width="2"/>';
      inner += '<ellipse cx="240" cy="135" rx="34" ry="28" fill="#fef08a" stroke="#a16207" stroke-width="2"/>';
      inner += line(200, 100, 200, 170, { stroke: '#ca8a04', w: 4 });
    }
    inner += label(200, 228, descs[phase], { anchor: 'middle', bold: true, color: '#1e293b' });
    // 阶段指示
    for (var m = 0; m < 5; m++) inner += circle(120 + m * 40, 250, 6, { fill: m === phase ? '#dc2626' : '#cbd5e1', stroke: 'none' });
    return svgWrap(inner);
  };

  Bio.meiosis = function (p) {
    var stage = parseInt(p.stage, 10);
    var names = ['减Ⅰ前期（联会）', '减Ⅰ中期', '减Ⅰ后期', '减Ⅱ后期'];
    var inner = defs() + title('减数分裂 · ' + names[stage]);
    inner += '<ellipse cx="200" cy="135" rx="95" ry="72" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2.5"/>';
    if (stage === 0) {
      inner += path('M155,120 q20,-30 40,0 t40,0', { stroke: '#7c3aed', w: 3 });
      inner += path('M155,150 q20,30 40,0 t40,0', { stroke: '#7c3aed', w: 3 });
      inner += label(200, 100, '四分体', { anchor: 'middle', color: '#6d28d9', bold: true });
    } else if (stage === 1) {
      for (var i = 0; i < 3; i++) inner += '<ellipse cx="' + (170 + i * 30) + '" cy="135" rx="10" ry="16" fill="#c4b5fd" stroke="#6d28d9"/>';
      inner += line(125, 135, 275, 135, { dash: '4 3', stroke: '#94a3b8' });
    } else if (stage === 2) {
      inner += line(180, 110, 140, 110, { marker: 'ahr', stroke: '#7c3aed', w: 3 });
      inner += line(180, 160, 140, 160, { marker: 'ahr', stroke: '#7c3aed', w: 3 });
      inner += line(220, 110, 260, 110, { marker: 'ahr', stroke: '#7c3aed', w: 3 });
      inner += line(220, 160, 260, 160, { marker: 'ahr', stroke: '#7c3aed', w: 3 });
      inner += label(200, 200, '同源染色体分离', { anchor: 'middle', bold: true, color: '#6d28d9' });
    } else {
      inner += '<ellipse cx="150" cy="135" rx="30" ry="50" fill="#ddd6fe" stroke="#6d28d9"/>';
      inner += '<ellipse cx="250" cy="135" rx="30" ry="50" fill="#ddd6fe" stroke="#6d28d9"/>';
      inner += label(200, 210, '着丝粒分裂，姐妹染色单体分开', { anchor: 'middle', bold: true, color: '#6d28d9' });
    }
    return svgWrap(inner);
  };

  Bio.mendel = function (p) {
    var n = p.n;
    // 伪随机但确定
    var ratio = 0.75, dom = Math.round(n * ratio), rec = n - dom;
    var inner = defs() + title('性状分离比模拟 · Dd × Dd');
    inner += rect(50, 55, 130, 70, { rx: 8, fill: '#eff6ff', stroke: '#3b82f6', sw: 2 });
    inner += label(115, 82, '雌配子', { anchor: 'middle', bold: true });
    inner += label(115, 104, 'D : d = 1 : 1', { anchor: 'middle', size: 11 });
    inner += rect(220, 55, 130, 70, { rx: 8, fill: '#fef2f2', stroke: '#ef4444', sw: 2 });
    inner += label(285, 82, '雄配子', { anchor: 'middle', bold: true });
    inner += label(285, 104, 'D : d = 1 : 1', { anchor: 'middle', size: 11 });
    // 结合
    inner += line(180, 90, 220, 90, { marker: 'ah', stroke: '#64748b', w: 2 });
    // 结果条
    inner += label(60, 160, 'F₂ 表现型统计（模拟 ' + n + ' 次）', { bold: true });
    inner += rect(60, 172, 290, 26, { fill: '#e2e8f0' });
    inner += rect(60, 172, 290 * dom / n, 26, { fill: '#22c55e', stroke: 'none' });
    inner += rect(60 + 290 * dom / n, 172, 290 * rec / n, 26, { fill: '#f59e0b', stroke: 'none' });
    inner += label(70, 190, '显性 ' + dom, { color: '#fff', bold: true, size: 12 });
    inner += label(340, 190, '隐性 ' + rec, { color: '#fff', bold: true, size: 12, anchor: 'end' });
    inner += label(200, 228, '显性:隐性 = ' + (dom / rec).toFixed(2) + ' : 1（理论 3:1）', { anchor: 'middle', bold: true });
    return svgWrap(inner);
  };

  Bio.dnarep = function (p) {
    var gen = parseInt(p.gen, 10);
    var inner = defs() + title('DNA半保留复制 · ' + ['亲代', '第1代', '第2代'][gen]);
    var labels = gen === 0 ? ['重带 ¹⁵N/¹⁵N'] : (gen === 1 ? ['中带 ¹⁵N/¹⁴N'] : ['中带 ¹⁵N/¹⁴N', '轻带 ¹⁴N/¹⁴N']);
    // 离心管
    inner += path('M140,60 L140,190 Q140,205 155,205 L245,205 Q260,205 260,190 L260,60 Z', { fill: '#f8fafc', stroke: '#64748b', w: 2 });
    inner += line(140, 60, 260, 60, { stroke: '#64748b', w: 2 });
    if (gen === 0) {
      inner += rect(148, 170, 104, 24, { fill: '#dc2626', stroke: 'none', rx: 2 });
    } else if (gen === 1) {
      inner += rect(148, 130, 104, 24, { fill: '#f59e0b', stroke: 'none', rx: 2 });
    } else {
      inner += rect(148, 130, 104, 22, { fill: '#f59e0b', stroke: 'none', rx: 2 });
      inner += rect(148, 170, 104, 22, { fill: '#fde047', stroke: 'none', rx: 2 });
    }
    inner += label(270, 90, '密度高', { size: 11, color: '#64748b' });
    inner += label(270, 190, '密度低', { size: 11, color: '#64748b' });
    inner += label(200, 240, labels.join('   '), { anchor: 'middle', bold: true });
    return svgWrap(inner);
  };

  Bio.population = function (p) {
    var isJ = p.model === 'j', K = p.K;
    var x0 = 60, y0 = 215, w = 310, h = 170;
    var inner = defs() + title('种群数量增长 · ' + (isJ ? 'J型' : 'S型'));
    inner += line(x0, y0, x0 + w, y0, { marker: 'ah' });
    inner += line(x0, y0, x0, y0 - h, { marker: 'ah' });
    inner += label(x0 + w, y0 + 18, '时间', { anchor: 'end' });
    inner += label(x0 - 8, y0 - h, '种群数量', { anchor: 'end' });
    var pts = [];
    for (var i = 0; i <= 100; i++) {
      var t = i / 100 * 5;
      var val = isJ ? 10 * Math.exp(t * 0.9) : K / (1 + (K / 10 - 1) * Math.exp(-t * 1.5));
      val = Math.min(val, K + 20);
      pts.push((x0 + i / 100 * w).toFixed(1) + ',' + (y0 - Math.min(val, 500) / 500 * h).toFixed(1));
    }
    inner += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#7c3aed" stroke-width="2.5"/>';
    if (!isJ) {
      var ky = y0 - K / 500 * h;
      inner += line(x0, ky, x0 + w, ky, { dash: '5 4', stroke: '#dc2626' });
      inner += label(x0 + w - 4, ky - 6, 'K=' + K, { anchor: 'end', color: '#dc2626', bold: true });
    }
    inner += label(200, 245, isJ ? '理想条件：增长率不变' : '自然条件：K/2时增长速率最大', { anchor: 'middle', bold: true });
    return svgWrap(inner);
  };

  Bio.energy = function (p) {
    var eff = p.eff / 100;
    var levels = [10000, 10000 * eff, 10000 * eff * eff, 10000 * eff * eff * eff];
    var names = ['生产者', '初级消费者', '次级消费者', '三级消费者'];
    var colors = ['#22c55e', '#84cc16', '#eab308', '#f97316'];
    var inner = defs() + title('能量金字塔 · 传递效率 ' + p.eff + '%');
    var maxW = 280, cx = 200;
    for (var i = 0; i < 4; i++) {
      var w = maxW * Math.pow(eff, i);
      var y = 55 + i * 44;
      inner += path('M' + (cx - w / 2) + ',' + y + ' L' + (cx + w / 2) + ',' + y + ' L' + (cx + w * 0.42 / 2) + ',' + (y + 38) + ' L' + (cx - w * 0.42 / 2) + ',' + (y + 38) + ' Z', { fill: colors[i], stroke: '#fff', sw: 2 });
      inner += label(cx, y + 24, names[i], { anchor: 'middle', size: 12, bold: true, color: '#fff' });
      inner += label(cx + maxW / 2 + 8, y + 24, Math.round(levels[i]) + ' kJ', { size: 11, color: '#475569' });
    }
    inner += label(200, 245, '单向流动 · 逐级递减 · 传递效率10%~20%', { anchor: 'middle', bold: true });
    return svgWrap(inner);
  };

  Bio.nerve = function (p) {
    var stim = p.stim;
    var fired = stim >= 40;
    var peak = fired ? 40 : 10;
    var inner = defs() + title('神经冲动 · 静息电位与动作电位');
    // 神经纤维
    inner += rect(40, 60, 320, 44, { rx: 22, fill: '#e0f2fe', stroke: '#0284c7', sw: 2 });
    inner += label(200, 88, '神经纤维膜', { anchor: 'middle', bold: true, color: '#075985' });
    // 刺激点
    inner += line(200, 50, 200, 60, { marker: 'ahr', stroke: '#dc2626', w: 3 });
    inner += label(210, 48, '刺激', { color: '#dc2626', size: 11 });
    // 电位曲线
    var x0 = 60, y0 = 215;
    inner += line(x0, y0, x0 + 300, y0, { marker: 'ah' });
    inner += line(x0, y0, x0, y0 - 130, { marker: 'ah' });
    var pts = [];
    for (var i = 0; i <= 100; i++) {
      var t = i / 100;
      var v = fired ? (t < 0.2 ? -20 : (t < 0.45 ? peak : (t < 0.7 ? -35 : -20))) : -20;
      pts.push((x0 + t * 300).toFixed(1) + ',' + (y0 - (v + 40) / 80 * 110).toFixed(1));
    }
    inner += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#2563eb" stroke-width="2.5"/>';
    inner += label(x0 + 305, y0 + 18, '时间', { anchor: 'end' });
    inner += label(x0 - 6, y0 - 125, '电位', { anchor: 'end' });
    inner += label(200, 245, fired ? '达阈值 → 动作电位（全或无）' : '未达阈值 → 无动作电位', { anchor: 'middle', bold: true, color: fired ? '#16a34a' : '#dc2626' });
    return svgWrap(inner);
  };

  // ============ 辅助：包一层 svg ============
  function svgWrap(inner) { return svg(inner); }

  // 挂载生物绘图
  Object.keys(Bio).forEach(function (k) { Bio[k].svg = true; });
  D.bio = Bio;

  // 物理绘图在 lab-svg-phy.js 中挂到 D.phy
  D._svg = svg; D._txt = txt; D._line = line; D._rect = rect; D._circle = circle; D._path = path; D._defs = defs; D._title = title; D._label = label; D._esc = esc; D._wrap = svgWrap;
  D._W = W; D._H = H;

  D.draw = function (exp, params) {
    var fn = null;
    if (exp.subject === 'bio') fn = D.bio[exp.svg];
    else fn = D.phy && D.phy[exp.svg];
    if (typeof fn !== 'function') return '<div style="padding:40px;text-align:center;color:#94a3b8">该实验示意图准备中</div>';
    try { return fn(params); }
    catch (e) { return '<div style="padding:40px;text-align:center;color:#dc2626">绘制失败: ' + esc(e.message) + '</div>'; }
  };

})(typeof window !== 'undefined' ? window : globalThis);

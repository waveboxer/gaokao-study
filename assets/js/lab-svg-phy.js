/* 物理实验 SVG 绘图（挂在 MC.LabDraw.phy 上，依赖 lab-svg.js 提供的工具） */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};
  var D = MC.LabDraw;
  var _svg = D._svg, _txt = D._txt, _line = D._line, _rect = D._rect;
  var _circle = D._circle, _path = D._path, _defs = D._defs, _title = D._title, _label = D._label, _esc = D._esc, _wrap = D._wrap;
  var Phy = D.phy = {};

  // 抛体：抛物线
  Phy.projectile = function (p) {
    var v0 = p.v0, h = p.h, g = 9.8;
    var t = Math.sqrt(2 * h / g), R = v0 * t;
    var inner = _defs() + _title('平抛运动轨迹');
    var x0 = 50, y0 = 220, scale = Math.min(300 / Math.max(R, 1), 160 / Math.max(h, 1));
    // 地面
    inner += _line(x0, y0, x0 + 320, y0, { stroke: '#94a3b8' });
    // 高度标注
    inner += _line(x0, y0, x0, y0 - h * scale, { stroke: '#94a3b8', dash: '4 3' });
    // 轨迹
    var pts = [];
    for (var i = 0; i <= 40; i++) {
      var tt = t * i / 40, x = v0 * tt, y = 0.5 * g * tt * tt;
      pts.push((x0 + x * scale).toFixed(1) + ',' + (y0 - y * scale).toFixed(1));
    }
    inner += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#dc2626" stroke-width="2.5"/>';
    // 分解示意
    inner += _line(x0, y0 - h * scale, x0 + R * scale, y0 - h * scale, { stroke: '#2563eb', dash: '5 4' });
    inner += _line(x0 + R * scale, y0 - h * scale, x0 + R * scale, y0, { stroke: '#2563eb', dash: '5 4' });
    inner += _circle(x0, y0 - h * scale, 6, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += _label(x0 + 6, y0 - h * scale - 8, 'v₀=' + v0 + 'm/s', { color: '#dc2626', bold: true });
    inner += _label(200, 242, '高度 ' + h + 'm · 飞行 ' + t.toFixed(2) + 's · 射程 ' + R.toFixed(1) + 'm', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

  Phy.accel = function (p) {
    var F = p.F, m = p.m, a = F / m;
    var inner = _defs() + _title('探究 a 与 F、m 的关系');
    // 小车
    inner += _rect(60, 120, 90, 46, { rx: 6, fill: '#dbeafe', stroke: '#2563eb', sw: 2 });
    inner += _label(105, 148, 'm=' + m + 'kg', { anchor: 'middle', bold: true });
    for (var i = 0; i < 2; i++) inner += _circle(80 + i * 50, 170, 8, { fill: '#475569', stroke: '#1e293b' });
    // 拉力箭头
    inner += _line(150, 143, 220, 143, { marker: 'ahr', stroke: '#dc2626', w: 3 });
    inner += _label(185, 133, 'F=' + F + 'N', { anchor: 'middle', color: '#dc2626', bold: true });
    // 加速度
    inner += _line(105, 110, 105 + a * 30, 110, { marker: 'ahb', stroke: '#2563eb', w: 3 });
    inner += _label(115 + a * 30, 104, 'a=' + a.toFixed(2) + 'm/s²', { color: '#2563eb', bold: true });
    // 公式
    inner += _rect(60, 200, 280, 40, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(200, 225, 'a = F / m = ' + F + ' / ' + m + ' = ' + a.toFixed(2) + ' m/s²', { anchor: 'middle', bold: true, size: 14 });
    return _wrap(inner);
  };

  Phy.vector = function (p) {
    var f1 = p.f1, f2 = p.f2, ang = p.ang * Math.PI / 180;
    var scale = 16, ox = 90, oy = 160;
    var x1 = f1 * scale * Math.cos(ang / 2), y1 = -f1 * scale * Math.sin(ang / 2);
    var x2 = f2 * scale * Math.cos(ang / 2), y2 = f2 * scale * Math.sin(ang / 2);
    var rx = x1 + x2, ry = y1 + y2;
    var R = Math.sqrt(f1 * f1 + f2 * f2 + 2 * f1 * f2 * Math.cos(ang));
    var inner = _defs() + _title('力的合成 · 平行四边形定则');
    inner += _line(ox, oy, ox + x1, oy + y1, { marker: 'ahb', stroke: '#2563eb', w: 3 });
    inner += _line(ox, oy, ox + x2, oy + y2, { marker: 'ahr', stroke: '#dc2626', w: 3 });
    inner += _line(ox + x1, oy + y1, ox + rx, oy + ry, { stroke: '#93c5fd', dash: '4 3' });
    inner += _line(ox + x2, oy + y2, ox + rx, oy + ry, { stroke: '#fca5a5', dash: '4 3' });
    inner += _line(ox, oy, ox + rx, oy + ry, { marker: 'ah', stroke: '#16a34a', w: 3.5 });
    inner += _label(ox + x1 / 2 - 10, oy + y1 / 2 - 8, 'F₁=' + f1, { color: '#2563eb', bold: true });
    inner += _label(ox + x2 / 2 - 10, oy + y2 / 2 + 18, 'F₂=' + f2, { color: '#dc2626', bold: true });
    inner += _label(ox + rx / 2, oy + ry / 2 - 12, '合力 ' + R.toFixed(1) + 'N', { anchor: 'middle', color: '#16a34a', bold: true });
    inner += _label(200, 240, 'F₁=' + f1 + 'N  F₂=' + f2 + 'N  夹角=' + p.ang + '°', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

  Phy['mech-energy'] = function (p) {
    var h = p.h, m = 1, g = 9.8;
    var Ep = m * g * h, Ek = m * g * h;
    var inner = _defs() + _title('验证机械能守恒');
    // 下落示意
    inner += _line(80, 50, 320, 50, { stroke: '#94a3b8', w: 3 });
    inner += _line(200, 50, 200, 50 + h * 45, { stroke: '#64748b', dash: '4 3' });
    inner += _circle(200, 50 + h * 45, 10, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += _label(210, 60, '起点 h=' + h + 'm', { size: 11 });
    inner += _label(210, 50 + h * 45, '落到地面', { size: 11 });
    // 能量条
    inner += _label(70, 190, '重力势能减少', { bold: true });
    inner += _rect(70, 198, 260, 20, { fill: '#e2e8f0' });
    inner += _rect(70, 198, 260, 20, { fill: '#f59e0b', stroke: 'none' });
    inner += _label(340, 214, 'mgh=' + Ep.toFixed(1) + 'J', { anchor: 'end', bold: true, size: 11 });
    inner += _label(70, 235, '动能增加', { bold: true });
    inner += _rect(70, 243, 260, 0, { fill: 'none' });
    return _wrap(inner);
  };

  Phy.circular = function (p) {
    var v = p.v, r = p.r, F = v * v / r;
    var cx = 170, cy = 130, R = 55;
    var inner = _defs() + _title('圆周运动 · 向心力');
    inner += _circle(cx, cy, R, { fill: 'none', stroke: '#cbd5e1', sw: 2, dash: '4 3' });
    inner += _circle(cx + R, cy, 9, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += _line(cx + R, cy, cx, cy, { marker: 'ahr', stroke: '#dc2626', w: 3 });
    inner += _label(cx + R / 2, cy - 10, 'F向=' + F.toFixed(1) + 'N', { anchor: 'middle', color: '#dc2626', bold: true });
    // 速度切线
    inner += _line(cx + R, cy, cx + R, cy - 40, { marker: 'ahb', stroke: '#2563eb', w: 3 });
    inner += _label(cx + R + 6, cy - 30, 'v=' + v, { color: '#2563eb', bold: true });
    inner += _line(cx, cy, cx + R, cy, { stroke: '#64748b', w: 2 });
    inner += _label(cx + R / 2, cy + 16, 'r=' + r + 'm', { anchor: 'middle' });
    inner += _rect(250, 55, 130, 90, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(315, 80, 'F = mv²/r', { anchor: 'middle', bold: true, size: 13 });
    inner += _label(315, 105, 'v=' + v + 'm/s', { anchor: 'middle', size: 11 });
    inner += _label(315, 125, 'r=' + r + 'm', { anchor: 'middle', size: 11 });
    return _wrap(inner);
  };

  Phy.efield = function (p) {
    var U = p.U, v0 = p.v0;
    var defl = Math.min(80, U / v0 / v0 * 200);
    var inner = _defs() + _title('带电粒子在电场中偏转');
    // 极板
    inner += _rect(80, 70, 220, 8, { fill: '#dc2626', stroke: 'none' });
    inner += _rect(80, 180, 220, 8, { fill: '#2563eb', stroke: 'none' });
    inner += _label(310, 78, '+', { color: '#dc2626', bold: true, size: 16 });
    inner += _label(310, 192, '−', { color: '#2563eb', bold: true, size: 16 });
    inner += _label(180, 130, 'E', { anchor: 'middle', color: '#64748b', bold: true });
    // 电场线
    for (var i = 0; i < 4; i++) inner += _line(120 + i * 50, 82, 120 + i * 50, 178, { stroke: '#fca5a5', dash: '3 3' });
    // 轨迹
    inner += _path('M90,125 Q200,125 300,' + (125 + defl), { stroke: '#16a34a', w: 2.5 });
    inner += _circle(90, 125, 6, { fill: '#16a34a', stroke: '#fff', sw: 2 });
    inner += _label(96, 116, 'v₀=' + v0 + '×10⁶', { size: 11, bold: true });
    inner += _label(200, 240, 'U=' + U + 'V · 偏转量随U增大、随v₀²减小', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

  Phy.mfield = function (p) {
    var v = p.v, B = p.B, R = Math.min(70, v / B * 14);
    var cx = 200, cy = 130;
    var inner = _defs() + _title('带电粒子在磁场中运动');
    // 磁场点（垂直纸面向外）
    for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) {
      inner += _circle(70 + i * 52, 70 + j * 45, 7, { fill: '#e0f2fe', stroke: '#7dd3fc', sw: 1 });
      inner += _label(70 + i * 52 - 2, 74 + j * 45, '·', { size: 12, color: '#0284c7' });
    }
    // 圆轨道
    inner += _circle(cx, cy, R, { fill: 'none', stroke: '#dc2626', sw: 2.5 });
    inner += _circle(cx + R, cy, 6, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += _line(cx + R, cy, cx + R, cy - 35, { marker: 'ahb', stroke: '#2563eb', w: 2.5 });
    inner += _label(cx + R + 5, cy - 25, 'v', { color: '#2563eb', bold: true });
    inner += _line(cx + R, cy, cx, cy, { marker: 'ahr', stroke: '#dc2626', w: 2.5 });
    inner += _label(cx + R / 2, cy + 16, 'F', { anchor: 'middle', color: '#dc2626', bold: true });
    inner += _label(200, 245, 'r=mv/(qB)=' + (v / B * 0.1).toFixed(2) + '(单位) · 周期与v无关', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

  Phy.circuit = function (p) {
    var R = p.R, r = p.r, E = 3;
    var I = E / (R + r), U = E - I * r;
    var inner = _defs() + _title('闭合电路欧姆定律');
    // 电路
    inner += _rect(70, 70, 260, 110, { rx: 4, fill: 'none', stroke: '#334155', sw: 2 });
    // 电源
    inner += _line(180, 70, 180, 90, { stroke: '#334155', w: 2 });
    inner += _line(170, 90, 190, 90, { stroke: '#dc2626', w: 4 });
    inner += _line(173, 98, 187, 98, { stroke: '#334155', w: 2 });
    inner += _line(180, 98, 180, 120, { stroke: '#334155', w: 2 });
    inner += _label(200, 92, 'E=3V, r=' + r + 'Ω', { size: 11 });
    // 电阻
    inner += _rect(180, 145, 40, 20, { fill: '#fef3c7', stroke: '#d97706', sw: 2 });
    inner += _label(200, 160, 'R', { anchor: 'middle', size: 11, bold: true });
    // 电流
    inner += _label(120, 100, 'I=' + I.toFixed(2) + 'A', { bold: true, color: '#2563eb' });
    inner += _label(110, 130, 'U=' + U.toFixed(2) + 'V', { bold: true, color: '#dc2626' });
    inner += _rect(60, 205, 280, 38, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(200, 229, 'I=E/(R+r) · U=E−Ir · 外阻增大路端电压增大', { anchor: 'middle', bold: true, size: 12 });
    return _wrap(inner);
  };

  Phy.pendulum = function (p) {
    var l = p.l, g = p.g;
    var T = 2 * Math.PI * Math.sqrt(l / g);
    var cx = 200, cy = 40, len = Math.min(l * 60, 150);
    var inner = _defs() + _title('单摆测重力加速度');
    inner += _line(100, cy, 300, cy, { stroke: '#64748b', w: 3 });
    inner += _line(cx, cy, cx + 30, cy + len, { stroke: '#334155', w: 2 });
    inner += _circle(cx + 30, cy + len, 12, { fill: '#dc2626', stroke: '#fff', sw: 2 });
    inner += _line(cx + 30, cy + len, cx + 30, cy + len + 30, { stroke: '#94a3b8', dash: '3 3' });
    inner += _label(cx + 40, cy + len + 25, 'l=' + l + 'm', { size: 11 });
    inner += _rect(60, 205, 280, 40, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(200, 229, 'T=2π√(l/g)=' + T.toFixed(2) + 's · g=' + g + 'm/s²', { anchor: 'middle', bold: true, size: 13 });
    return _wrap(inner);
  };

  Phy.wave = function (p) {
    var f = p.f, A = p.A;
    var lambda = 20 / f;
    var inner = _defs() + _title('机械波 · 波形与参数');
    inner += _line(30, 130, 370, 130, { stroke: '#94a3b8' });
    var pts = [];
    for (var i = 0; i <= 200; i++) {
      var x = i / 200 * 340 + 30;
      var y = 130 - A * 1.1 * Math.sin((x - 30) / lambda * Math.PI / 10);
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    inner += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#2563eb" stroke-width="2.5"/>';
    // 波长标注
    inner += _line(30, 60, 30 + lambda * 20, 60, { marker: 'ah', stroke: '#dc2626', w: 2 });
    inner += _label(30 + lambda * 10, 54, 'λ=' + lambda.toFixed(1) + 'm', { anchor: 'middle', color: '#dc2626', bold: true });
    inner += _line(370, 130 - A * 1.1, 370, 130 + A * 1.1, { marker: 'ah', stroke: '#16a34a', w: 2 });
    inner += _label(200, 240, 'f=' + f + 'Hz · A=' + A + 'cm · v=λf=' + (lambda * f).toFixed(1) + 'm/s', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

  Phy.optics = function (p) {
    var n = p.n, ang = p.ang * Math.PI / 180;
    var sinC = 1 / n, critical = Math.asin(Math.min(1, sinC)) * 180 / Math.PI;
    var refr = Math.asin(Math.min(1, Math.sin(ang) / n)) * 180 / Math.PI;
    var cx = 200, cy = 130;
    var inner = _defs() + _title('光的折射与全反射');
    // 界面
    inner += _line(cx, 40, cx, 220, { stroke: '#64748b', w: 2 });
    inner += _line(cx, 220, 360, 220, { stroke: '#64748b', w: 2 });
    inner += _label(cx - 10, 55, '玻璃 n=' + n, { anchor: 'end', size: 11 });
    inner += _label(cx + 10, 60, '空气', { size: 11 });
    // 法线
    inner += _line(cx - 80, cy, cx + 80, cy, { stroke: '#94a3b8', dash: '4 3' });
    // 入射光
    var ix = cx - 90 * Math.cos(ang), iy = cy - 90 * Math.sin(ang);
    inner += _line(ix, iy, cx, cy, { marker: 'ah', stroke: '#f59e0b', w: 2.5 });
    inner += _label(ix - 5, iy - 6, '入射光', { size: 11, color: '#b45309' });
    // 折射或全反射
    if (ang * 180 / Math.PI >= critical) {
      var rx = cx - 90 * Math.cos(ang), ry = cy + 90 * Math.sin(ang);
      inner += _line(cx, cy, rx, ry, { marker: 'ah', stroke: '#dc2626', w: 2.5 });
      inner += _label(cx + 10, cy + 70, '全反射', { color: '#dc2626', bold: true });
    } else {
      var x2 = cx + 90 * Math.cos(refr), y2 = cy - 90 * Math.sin(refr);
      inner += _line(cx, cy, x2, y2, { marker: 'ahb', stroke: '#2563eb', w: 2.5 });
      inner += _label(cx + 40, cy - 40, '折射光', { color: '#2563eb', size: 11 });
    }
    inner += _rect(60, 232, 280, 24, { rx: 6, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(200, 248, '入射角=' + p.ang + '° · 临界角=' + critical.toFixed(1) + '° · 折射角=' + refr.toFixed(1) + '°', { anchor: 'middle', bold: true, size: 11 });
    return _wrap(inner);
  };

  Phy.photoelectric = function (p) {
    var freq = p.freq, W = p.W;
    var photon = freq * 4.136; // eV, h=4.136e-15 eV·s
    var Ek = Math.max(0, photon - W);
    var inner = _defs() + _title('光电效应');
    // 入射光
    for (var i = 0; i < 3; i++) inner += _line(40 + i * 12, 90, 120 + i * 12, 90, { marker: 'ahr', stroke: '#f59e0b', w: 2 });
    inner += _label(50, 78, 'ν=' + freq + '×10¹⁴Hz', { size: 11, color: '#b45309' });
    // 金属板
    inner += _rect(150, 60, 20, 100, { fill: '#94a3b8', stroke: '#475569', sw: 2 });
    inner += _label(160, 175, '金属', { anchor: 'middle', size: 11 });
    // 逸出电子
    if (Ek > 0) for (var j = 0; j < 3; j++) inner += _circle(190 + j * 35, 110 - j * 20, 5, { fill: '#2563eb', stroke: 'none' });
    inner += _label(280, 100, Ek > 0 ? '光电子逸出' : '无电子逸出', { bold: true, color: Ek > 0 ? '#16a34a' : '#dc2626' });
    inner += _rect(50, 200, 300, 45, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(200, 220, '光子能量 hν=' + photon.toFixed(2) + 'eV · 逸出功 W=' + W + 'eV', { anchor: 'middle', size: 12, bold: true });
    inner += _label(200, 238, 'Ek=hν−W=' + Ek.toFixed(2) + 'eV' + (Ek <= 0 ? '（未达截止频率）' : ''), { anchor: 'middle', size: 12, bold: true, color: Ek > 0 ? '#16a34a' : '#dc2626' });
    return _wrap(inner);
  };

  Phy.gaslaw = function (p) {
    var V = p.V, T = p.T, nR = 8.31;
    var P = nR * T / V / 100;
    var inner = _defs() + _title('气体等温变化 · pV/T=常数');
    // 容器
    inner += _rect(90, 60, 120, 120, { rx: 4, fill: '#e0f2fe', stroke: '#0284c7', sw: 2 });
    // 活塞
    inner += _rect(90, 60, 120, 12, { fill: '#475569', stroke: '#1e293b', sw: 2 });
    inner += _line(150, 40, 150, 58, { stroke: '#334155', w: 3 });
    // 气体分子
    for (var i = 0; i < 12; i++) {
      var gx = 100 + (i * 37) % 100, gy = 82 + (i * 53) % 90;
      inner += _circle(gx, gy, 3, { fill: '#0ea5e9', stroke: 'none', op: 0.7 });
    }
    inner += _label(150, 200, 'V=' + V + 'L', { anchor: 'middle', bold: true });
    // 计算
    inner += _rect(240, 80, 140, 100, { rx: 8, fill: '#f8fafc', stroke: '#cbd5e1' });
    inner += _label(310, 105, 'T=' + T + 'K', { anchor: 'middle', size: 12 });
    inner += _label(310, 130, 'P=' + P.toFixed(2) + '×10²Pa', { anchor: 'middle', size: 12, bold: true });
    inner += _label(310, 155, 'pV/T=nR', { anchor: 'middle', size: 11 });
    inner += _label(200, 240, 'T不变时 p与V成反比（玻意耳定律）', { anchor: 'middle', bold: true });
    return _wrap(inner);
  };

})(typeof window !== 'undefined' ? window : globalThis);

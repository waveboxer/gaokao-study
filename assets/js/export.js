/* 导出模块 · 零依赖离线
 * 1) xlsx：手写 ZIP(store) + OOXML，生成真 .xlsx，多工作表，Excel/WPS 直接打开
 * 2) print：题库排版视图，浏览器"另存为 PDF"
 * 不依赖任何外部库，可在 Node vm 中测试纯构建函数
 */
(function (root) {
  'use strict';
  var MC = root.MC = root.MC || {};

  /* ---------------- CRC32 ---------------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* ---------------- UTF-8 编码（不依赖 TextEncoder 的老环境兜底） ---------------- */
  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    var out = [], s = String(str);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i);
        var cp = 0x10000 + (((c - 0xD800) << 10) | (c2 - 0xDC00));
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      } else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
    }
    return new Uint8Array(out);
  }

  /* ---------------- ZIP（store，无压缩） ---------------- */
  function zip(files) {
    var chunks = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = utf8(f.name), data = f.data, crc = crc32(data);
      var lh = new Uint8Array(30 + name.length);
      var lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);       // version needed
      lv.setUint16(6, 0x0800, true);   // UTF-8 flag
      lv.setUint16(8, 0, true);        // store
      lv.setUint16(10, 0, true);       // time
      lv.setUint16(12, 0, true);       // date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      lh.set(name, 30);
      chunks.push(lh, data);

      var ch = new Uint8Array(46 + name.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);       // version made by
      cv.setUint16(6, 20, true);       // version needed
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (n, x) { return n + x.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    var total = offset + cdSize + eocd.length;
    var out = new Uint8Array(total), pos = 0;
    function put(b) { out.set(b, pos); pos += b.length; }
    chunks.forEach(put); central.forEach(put); put(eocd);
    return out;
  }

  /* ---------------- OOXML ---------------- */
  function xe(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }
  function colName(i) {
    var s = '';
    i++;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function sheetXml(sheet) {
    var cols = (sheet.cols || []).map(function (c, i) {
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 14) + '" customWidth="1"/>';
    }).join('');
    var rows = (sheet.rows || []).map(function (row, ri) {
      var cells = (row || []).map(function (cell, ci) {
        var ref = colName(ci) + (ri + 1);
        var st = cell && cell.s === 'head' ? 1 : 2;
        var v = cell && cell.v != null ? cell.v : '';
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + st + '"><v>' + v + '</v></c>';
        return '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>';
      }).join('');
      return '<row r="' + (ri + 1) + '" ht="20" customHeight="1">' + cells + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      + (cols ? '<cols>' + cols + '</cols>' : '')
      + '<sheetData>' + rows + '</sheetData></worksheet>';
  }

  var STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>'
    + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
    + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF2563EB"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'
    + '<border><left style="hair"><color rgb="FFD8DEE9"/></left><right style="hair"><color rgb="FFD8DEE9"/></right>'
    + '<top style="hair"><color rgb="FFD8DEE9"/></top><bottom style="hair"><color rgb="FFD8DEE9"/></bottom><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="3">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  var NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function buildXlsx(sheets) {
    var files = [];
    var ct = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'];
    var wb = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + NS_R + '"><sheets>'];
    var rel = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'];
    sheets.forEach(function (s, i) {
      var n = i + 1;
      ct.push('<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
      wb.push('<sheet name="' + xe(s.name || ('工作表' + n)) + '" sheetId="' + n + '" r:id="rId' + n + '"/>');
      rel.push('<Relationship Id="rId' + n + '" Type="' + NS_R + '/worksheet" Target="worksheets/sheet' + n + '.xml"/>');
      files.push({ name: 'xl/worksheets/sheet' + n + '.xml', data: utf8(sheetXml(s)) });
    });
    ct.push('</Types>'); wb.push('</sheets></workbook>');
    rel.push('<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + NS_R + '/styles" Target="styles.xml"/></Relationships>');
    files.unshift(
      { name: '[Content_Types].xml', data: utf8(ct.join('')) },
      { name: '_rels/.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NS_R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
      { name: 'xl/workbook.xml', data: utf8(wb.join('')) },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8(rel.join('')) },
      { name: 'xl/styles.xml', data: utf8(STYLES_XML) }
    );
    return zip(files);
  }

  /* ---------------- 错题数据 -> 工作表 ---------------- */
  function typeName(t) { return { single: '单选', multi: '多选', judge: '判断', blank: '填空' }[t] || t; }
  function diffName(d) { return { 1: '基础', 2: '中等', 3: '较难' }[d] || ''; }
  function qAnswerText(q) {
    if (!q) return '';
    if (q.type === 'single') return 'ABCDEFGH'[q.ans] + '. ' + (q.opts[q.ans] || '');
    if (q.type === 'multi') return (q.ans || []).map(function (i) { return 'ABCDEFGH'[i]; }).join('、');
    if (q.type === 'judge') return q.ans ? '正确' : '错误';
    return (q.ans || []).map(function (g) { return String(g).split('|')[0]; }).join('、');
  }
  function qFullStem(q) {
    if (!q) return '';
    var s = q.q || '';
    if (q.opts && q.opts.length) {
      s += '\n' + q.opts.map(function (o, i) { return 'ABCDEFGH'[i] + '. ' + o; }).join('\n');
    }
    return s;
  }
  var WRONG_HEAD = ['序号', '题号', '题型', '难度', '册/章', '知识点', '题干与选项', '正确答案', '解析', '错误次数', '最近错误', '已复查次数'];
  var WRONG_COLS = [{ w: 6 }, { w: 10 }, { w: 8 }, { w: 8 }, { w: 24 }, { w: 22 }, { w: 68 }, { w: 26 }, { w: 48 }, { w: 10 }, { w: 13 }, { w: 12 }];

  function wrongSheet(subject) {
    var S = MC.Store, T = MC.Study;
    var ids = S.wrongIds(subject);
    var rows = [WRONG_HEAD.map(function (v) { return { v: v, s: 'head' }; })];
    ids.forEach(function (id, i) {
      var q = MC.Quiz.byId[id]; if (!q) return;
      var w = S.data.quiz.wrong[id] || {};
      var it = T.get(q.sid);
      rows.push([
        { v: i + 1 }, { v: q.id }, { v: typeName(q.type) }, { v: diffName(q.diff) },
        { v: it ? it.book.name + ' / ' + it.chapter.name : '' },
        { v: it ? it.section.name : '' },
        { v: qFullStem(q) }, { v: qAnswerText(q) }, { v: q.exp || '' },
        { v: w.count || 0 }, { v: w.last || '' }, { v: w.reviewed || 0 }
      ]);
    });
    return { name: (subject === 'bio' ? '生物' : '物理') + '错题(' + ids.length + ')', cols: WRONG_COLS, rows: rows };
  }

  function statSheet() {
    var S = MC.Store, st = S.quizStat();
    var rows = [[{ v: '项目', s: 'head' }, { v: '数值', s: 'head' }, { v: '说明', s: 'head' }]];
    rows.push([{ v: '导出时间' }, { v: new Date().toLocaleString('zh-CN') }, { v: '' }]);
    rows.push([{ v: '当前学科' }, { v: S.data.subject === 'bio' ? '生物' : '物理' }, { v: '' }]);
    rows.push([{ v: '累计作答' }, { v: st.total }, { v: '' }]);
    rows.push([{ v: '正确率' }, { v: st.rate + '%' }, { v: '' }]);
    rows.push([{ v: '生物错题' }, { v: Object.keys(S.data.quiz.wrong).filter(function (id) { return id.indexOf('qb') === 0; }).length }, { v: '连对2次自动移出' }]);
    rows.push([{ v: '物理错题' }, { v: Object.keys(S.data.quiz.wrong).filter(function (id) { return id.indexOf('qp') === 0; }).length }, { v: '连对2次自动移出' }]);
    rows.push([{ v: '练习次数' }, { v: (S.data.quiz.history || []).length }, { v: '' }]);
    rows.push([{ v: '字段说明' }, { v: '已复查次数' }, { v: '答对一次记1，达到2移出错题本' }]);
    return { name: '导出统计', cols: [{ w: 18 }, { w: 24 }, { w: 40 }], rows: rows };
  }

  function buildWrongXlsx() {
    return buildXlsx([wrongSheet('bio'), wrongSheet('phy'), statSheet()]);
  }

  /* ---------------- 题库打印视图 ---------------- */
  function printHtml(opt) {
    opt = opt || {};
    var withAns = !!opt.withAnswers;
    var withExp = !!opt.withExp;
    var scope = opt.subject === 'subject' || !opt.subject ? (MC.Store && MC.Store.data.subject || 'bio') : opt.subject;
    var subjects = scope === 'all' ? ['bio', 'phy'] : [scope];
    var T = MC.Study;
    var parts = [];
    var total = 0;

    subjects.forEach(function (sub) {
      var name = sub === 'bio' ? '高中生物' : '高中物理';
      var qs = (MC.Quiz.bySubject[sub] || []).slice();
      total += qs.length;
      parts.push('<div class="pdf-cover"><div class="pdf-cover-tag">人教版 2019 课标版 · 自学配套</div>'
        + '<h1>' + name + '刷题题库</h1>'
        + '<div class="pdf-cover-sub">' + qs.length + ' 题 · 单选 / 多选 / 判断 / 填空 · ' + (withAns ? '含答案版' : '纯题目版') + '</div>'
        + '<div class="pdf-cover-meta">生成日期：' + new Date().toLocaleDateString('zh-CN') + '　|　共 ' + subjects.length + ' 科 ' + total + ' 题</div></div>');

      var subData = sub === 'bio' ? MC.BIO : MC.PHY;
      subData.books.forEach(function (b) {
        var chs = b.chapters.filter(function (c) {
          return qs.some(function (q) { return q.sid.slice(0, -2) === c.id; });
        });
        if (!chs.length) return;
        parts.push('<h2 class="pdf-book">' + xe(b.name) + '</h2>');
        chs.forEach(function (c) {
          var cqs = qs.filter(function (q) { return q.sid.slice(0, -2) === c.id; });
          if (!cqs.length) return;
          parts.push('<h3 class="pdf-chap">' + xe(c.name) + '<span>' + cqs.length + ' 题</span></h3>');
          cqs.forEach(function (q, i) {
            var it = T.get(q.sid);
            parts.push('<div class="pdf-q">');
            parts.push('<div class="pdf-q-head"><span class="pdf-no">' + (i + 1) + '.</span>'
              + '<span class="pdf-type">' + typeName(q.type) + '</span>'
              + '<span class="pdf-diff">' + diffName(q.diff) + '</span>'
              + (it ? '<span class="pdf-kp">' + xe(it.section.name) + '</span>' : '') + '</div>');
            parts.push('<div class="pdf-stem">' + xe(q.q) + '</div>');
            if (q.opts && q.opts.length) {
              parts.push('<div class="pdf-opts">' + q.opts.map(function (o, j) {
                return '<div>' + 'ABCDEFGH'[j] + '. ' + xe(o) + '</div>';
              }).join('') + '</div>');
            } else if (q.type === 'judge') {
              parts.push('<div class="pdf-opts"><div>A. 正确</div><div>B. 错误</div></div>');
            } else {
              parts.push('<div class="pdf-blanks">（填空）</div>');
            }
            if (withAns) {
              parts.push('<div class="pdf-ans"><b>答案：</b>' + xe(qAnswerText(q)) + '</div>');
              if (withExp) parts.push('<div class="pdf-exp"><b>解析：</b>' + xe(q.exp || '') + '</div>');
            }
            parts.push('</div>');
          });
        });
      });
    });

    if (withAns) {
      parts.push('<div class="pdf-answer-index"><h2 class="pdf-book">答案速查表</h2>');
      subjects.forEach(function (sub) {
        var qs = MC.Quiz.bySubject[sub] || [];
        parts.push('<h3 class="pdf-chap">' + (sub === 'bio' ? '生物' : '物理') + '</h3><div class="pdf-answer-grid">');
        qs.forEach(function (q, i) {
          parts.push('<div><b>' + (i + 1) + '.</b> ' + xe(qAnswerText(q)) + '</div>');
        });
        parts.push('</div>');
      });
      parts.push('</div>');
    }
    return parts.join('');
  }

  var Export = MC.Export = {
    buildXlsx: buildXlsx,
    buildWrongXlsx: buildWrongXlsx,
    printHtml: printHtml,
    wrongSheet: wrongSheet,
    download: function (bytes, filename, mime) {
      var blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    },
    exportWrong: function () {
      var bytes = buildWrongXlsx();
      this.download(bytes, '错题本-' + (MC.Core.today ? MC.Core.today() : new Date().toISOString().slice(0, 10)) + '.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      return bytes.length;
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);

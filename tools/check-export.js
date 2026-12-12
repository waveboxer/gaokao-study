/* 导出模块断言：xlsx 结构 + 打印视图 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const base = path.join(__dirname, '..');
const win = {};
const ctx = { console, window: win, Date, Math, Uint8Array, Uint32Array, DataView, TextEncoder };
ctx.globalThis = ctx;
vm.createContext(ctx);
['data-bio.js', 'data-phy.js', 'data-quiz.js', 'core.js', 'store.js', 'study.js', 'quiz-engine.js', 'export.js']
  .forEach(f => vm.runInContext(fs.readFileSync(path.join(base, 'assets/js', f), 'utf8'), ctx));
const MC = win.MC;
MC.Store.load(); MC.Study.buildIndex(); MC.Quiz.buildIndex();
MC.Store.quizRecord(MC.QUIZ[0].id, false, MC.QUIZ[0].sid);
MC.Store.quizRecord(MC.QUIZ[2].id, false, MC.QUIZ[2].sid);

const bytes = MC.Export.buildWrongXlsx();
const buf = Buffer.from(bytes);
const out = path.join(require('os').tmpdir(), 'gaokao-wrong-check.xlsx');
fs.writeFileSync(out, buf);

let fail = 0;
function ok(cond, msg) { console.log((cond ? '  OK  ' : ' FAIL ') + msg); if (!cond) fail++; }

// ZIP 结构
ok(buf.readUInt32LE(0) === 0x04034B50, 'ZIP 本地文件头');
const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4B, 0x05, 0x06]));
ok(eocd > 0, 'ZIP EOCD 存在');
ok(buf.readUInt16LE(eocd + 10) >= 5, 'ZIP 内含 5+ 部件');
['[Content_Types].xml', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml', 'xl/worksheets/sheet3.xml']
  .forEach(n => ok(buf.includes(Buffer.from(n)), '部件 ' + n));
ok(bytes.length > 3000, 'xlsx 体积 ' + bytes.length + ' 字节');

// 打印视图
const full = MC.Export.printHtml({ subject: 'all', withAnswers: true, withExp: true });
const nQ = (full.match(/class="pdf-q"/g) || []).length;
ok(nQ === MC.QUIZ.length, '答案解析版题目数 ' + nQ + '/' + MC.QUIZ.length);
ok(full.indexOf('pdf-answer-grid') >= 0, '答案速查表存在');
const plain = MC.Export.printHtml({ subject: 'bio', withAnswers: false });
ok(plain.indexOf('class="pdf-ans"') < 0, '纯题目版不含答案');
ok((plain.match(/class="pdf-q"/g) || []).length === MC.QUIZ.filter(q => q.subject === 'bio').length, '纯题目版仅当前学科');

console.log('\n断言输出: ' + out);
if (fail) { console.log('失败 ' + fail + ' 项'); process.exit(1); }
console.log('导出模块全部通过 ✓');

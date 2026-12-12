/* 把题库 + 章节元数据导出为 JSON，供 Python 生成 PDF */
const fs = require('fs'), vm = require('vm'), path = require('path');
const base = path.join(__dirname, '..');
const win = {};
const ctx = { console, window: win };
ctx.globalThis = ctx;
vm.createContext(ctx);
['data-bio.js', 'data-phy.js', 'data-quiz.js', 'core.js', 'study.js']
  .forEach(f => vm.runInContext(fs.readFileSync(path.join(base, 'assets/js', f), 'utf8'), ctx));
const MC = win.MC;
MC.Study.buildIndex();
const lookup = {};
['BIO', 'PHY'].forEach(key => {
  MC[key].books.forEach(b => b.chapters.forEach(c => c.sections.forEach(s => {
    lookup[s.id] = { book: b.name, chapter: c.name, section: s.name };
  })));
});
process.stdout.write(JSON.stringify({ lookup: lookup, quiz: MC.QUIZ }));

/* Node 侧数据断言：验证内容结构完整、索引可建、状态机可跑 */
const path = require('path');
const root = path.join(__dirname, '..');
const bio = require(path.join(root, 'assets/js/data-bio.js'));
const phy = require(path.join(root, 'assets/js/data-phy.js'));

let fail = 0;
function ok(cond, msg) { if (!cond) { fail++; console.log('  FAIL:', msg); } }

console.log('=== 内容数据断言 ===');
[[bio, 5, 82], [phy, 6, 122]].forEach(function ([d, nb, ns]) {
  let ch = 0, sec = 0;
  d.books.forEach(b => {
    ok(b.id && b.name && b.chapters.length > 0, d.name + ' 册结构: ' + b.id);
    b.chapters.forEach(c => {
      ch++;
      ok(c.sections.length > 0, '章有节: ' + c.id);
      c.sections.forEach(s => {
        sec++;
        ok(!!s.id && !!s.name, '节有id/name: ' + (s.id || '?'));
        ok(Array.isArray(s.kp) && s.kp.length >= 2, '节有≥2知识点: ' + s.id);
        ok(typeof s.trap === 'string' && s.trap.length > 5, '节有易错点: ' + s.id);
        ok(s.level >= 1 && s.level <= 4, '节层级合法: ' + s.id);
        if (s.fx) s.fx.forEach(f => ok(typeof f === 'string' && f.length > 0, '公式非空: ' + s.id));
      });
    });
  });
  ok(d.books.length === nb, d.name + ' 册数 ' + d.books.length + ' == ' + nb);
  ok(sec === ns, d.name + ' 节数 ' + sec + ' == ' + ns);
  console.log(d.name + ': ' + d.books.length + '册/' + ch + '章/' + sec + '节 ✓');
});

// sid 全局唯一
const ids = new Set(); let dup = 0;
[bio, phy].forEach(d => d.books.forEach(b => b.chapters.forEach(c => c.sections.forEach(s => {
  if (ids.has(s.id)) dup++; ids.add(s.id);
}))));
ok(dup === 0, 'sid 全局唯一，重复=' + dup);
console.log('唯一 sid 数:', ids.size);

// 模拟 Study.buildIndex
const MC = { BIO: bio, PHY: phy };
const idx = {};
[MC.BIO, MC.PHY].forEach(sub => sub.books.forEach(b => b.chapters.forEach(c => c.sections.forEach(s => {
  idx[s.id] = { section: s, chapter: c, book: b, subject: sub.id };
}))));
ok(Object.keys(idx).length === ids.size, '索引覆盖全部节');
console.log('索引构建 ✓');

// ===== 题库断言 =====
require(path.join(root, 'assets/js/data-quiz.js'));
const Q = globalThis.MC.QUIZ || [];
const qids = new Set(); let qdup = 0, badSid = 0, badAns = 0;
const types = { single: 0, multi: 0, judge: 0, blank: 0 };
Q.forEach(q => {
  if (qids.has(q.id)) qdup++; qids.add(q.id);
  if (!idx[q.sid]) badSid++;
  if (types[q.type] != null) types[q.type]++;
  ok(!!q.q && q.q.length > 4, '题干非空: ' + q.id);
  ok(!!q.exp && q.exp.length > 5, '解析非空: ' + q.id);
  ok(idx[q.sid] && idx[q.sid].subject === q.subject, '题目学科与sid一致: ' + q.id);
  if (q.type === 'single') ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, '单选答案合法: ' + q.id);
  else if (q.type === 'multi') ok(Array.isArray(q.ans) && q.ans.length >= 2 && q.ans.every(a => a >= 0 && a < q.opts.length), '多选答案合法: ' + q.id);
  else if (q.type === 'judge') ok(typeof q.ans === 'boolean', '判断答案合法: ' + q.id);
  else if (q.type === 'blank') ok(Array.isArray(q.ans) && q.ans.length > 0 && q.ans.every(a => typeof a === 'string' && a.length), '填空答案合法: ' + q.id);
  else ok(false, '题型合法: ' + q.id);
});
ok(qdup === 0, '题目id唯一，重复=' + qdup);
ok(badSid === 0, '题目sid全部有效，无效=' + badSid);
ok(Q.length >= 200, '题量≥200，实际=' + Q.length);
console.log('题库: ' + Q.length + '题 (单选' + types.single + '/多选' + types.multi + '/判断' + types.judge + '/填空' + types.blank + ') ✓');

// 判分引擎断言（用最小桩模拟 window 环境）
const fs = require('fs'), vm = require('vm');
const sandbox = { console: console, MC: globalThis.MC, localStorage: null };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/quiz-engine.js'), 'utf8'), sandbox);
const E = sandbox.MC.Quiz;
E.buildIndex();
const one = Q.find(x => x.type === 'single');
const multi = Q.find(x => x.type === 'multi');
const judge = Q.find(x => x.type === 'judge');
const blank = Q.find(x => x.type === 'blank');
ok(E.check(one, one.ans).ok && !E.check(one, (one.ans + 1) % one.opts.length).ok, '单选判分');
ok(E.check(multi, multi.ans.slice().reverse()).ok && !E.check(multi, multi.ans.slice(0, 1)).ok, '多选判分(乱序/少选)');
ok(E.check(judge, judge.ans).ok && !E.check(judge, !judge.ans).ok, '判断判分');
ok(E.check(blank, blank.ans.map(g => g.split('|')[0])).ok, '填空判分');
ok(Object.keys(E.byChapter).length > 0, '章节索引构建');
console.log('判分引擎 ✓');

if (fail) { console.log('\n断言失败 ' + fail + ' 项'); process.exit(1); }
console.log('\n全部断言通过 ✓');

/* AI 答疑引擎断言：本地检索命中 + 上下文组装 + 无 Key 降级 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const base = path.join(__dirname, '..');
const win = {};
const ctx = { console, window: win, Date, Math };
ctx.globalThis = ctx;
vm.createContext(ctx);
['data-bio.js', 'data-phy.js', 'data-quiz.js', 'core.js', 'store.js', 'study.js', 'quiz-engine.js', 'ai-engine.js']
  .forEach(f => vm.runInContext(fs.readFileSync(path.join(base, 'assets/js', f), 'utf8'), ctx));
const MC = win.MC;
MC.Store.load(); MC.Study.buildIndex(); MC.Quiz.buildIndex(); MC.AI.buildIndex();

let fail = 0;
function ok(cond, msg) { console.log((cond ? '  OK  ' : ' FAIL ') + msg); if (!cond) fail++; }

ok(MC.AI.docs.length >= 450, '索引文档数 ' + MC.AI.docs.length);
const cases = [
  ['主动运输和协助扩散的区别？', 'bio', '主动运输'],
  ['光合作用暗反应过程', 'bio', '光合作用'],
  ['DNA半保留复制的证据', 'bio', 'DNA'],
  ['有丝分裂各时期特点', 'bio', '有丝分裂'],
  ['平抛运动的规律是什么？', 'phy', '平抛'],
  ['牛顿第二定律怎么用？', 'phy', '牛顿第二定律'],
  ['光电效应说明了什么？', 'phy', '光电效应'],
  ['闭合电路欧姆定律', 'phy', '闭合电路']
];
cases.forEach(([q, sub, must]) => {
  const ans = MC.AI.localAnswer(q, { subject: sub });
  const all = ans.refs.map(r => r.section).join('|') + ans.questions.map(x => x.q).join('|');
  ok(all.indexOf(must) >= 0 || ans.text.indexOf(must) >= 0,
    q.slice(0, 12) + ' → ' + (ans.refs[0] ? ans.refs[0].section : ans.questions[0] ? '例题' : '无命中'));
  ok(ans.text.length > 20, '  回答文本非空 ' + ans.text.length + ' 字');
});

const c = MC.AI.context('平抛运动的规律', { subject: 'phy' });
ok(c.text.indexOf('知识点') >= 0, '在线上下文含知识点');
ok(MC.AI.quick('bio').length === 4 && MC.AI.quick('phy').length === 4, '快捷问题两科各 4 条');

MC.AI.ask('主动运输', { config: {} }).then(r => {
  ok(r.mode === 'local', '无 Key 降级为本地模式');
  ok(r.text.indexOf('本地知识库回答') >= 0, '无 Key 提示配置入口');
  if (fail) { console.log('\n失败 ' + fail + ' 项'); process.exit(1); }
  console.log('\nAI 引擎全部通过 ✓');
});

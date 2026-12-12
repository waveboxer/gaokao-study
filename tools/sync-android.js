/* Web 工程 → android-app/www 同步脚本
 * 排除构建源/工具脚本/快照，避免 APK 体积膨胀
 * 用法: node tools/sync-android.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = root;
const dst = path.join(root, 'android-app', 'www');

// 排除名单：顶层文件/目录
const EXCLUDE_TOP = new Set(['android-app', 'tools', 'node_modules', '.playwright-cli', 'package-lock.json', 'capacitor.config.json', 'exports']);
// 排除的文件名模式
const EXCLUDE_FILE = /\.(png|webp|gif|yml|yaml|log|bat|sh|apk)$/i; // 截图/快照/打包脚本不进包（图标另置 res）

function copyDir(s, d) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  for (const name of fs.readdirSync(s)) {
    const sp = path.join(s, name), dp = path.join(d, name);
    const stat = fs.statSync(sp);
    if (stat.isDirectory()) copyDir(sp, dp);
    else if (!EXCLUDE_FILE.test(name)) fs.copyFileSync(sp, dp);
  }
}

// 清空目标 www（删残留构建源）
if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst, { recursive: true });

for (const name of fs.readdirSync(src)) {
  if (EXCLUDE_TOP.has(name)) continue;
  const sp = path.join(src, name), dp = path.join(dst, name);
  const stat = fs.statSync(sp);
  if (stat.isDirectory()) copyDir(sp, dp);
  else if (!EXCLUDE_FILE.test(name)) fs.copyFileSync(sp, dp);
}

// 统计
let bytes = 0, files = 0;
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    const p = path.join(d, n), st = fs.statSync(p);
    if (st.isDirectory()) walk(p); else { bytes += st.size; files++; }
  }
})(dst);

console.log(`同步完成: ${files} 个文件, ${(bytes / 1024).toFixed(1)} KB → ${dst}`);
console.log('KaTeX 走 CDN，离线时自动降级为等宽文本，不影响使用。');

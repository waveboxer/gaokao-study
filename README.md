# 高中理科自学助手 · 生物/物理

人教版 2019 课标版高中生物 + 物理的自学辅助 App。零后端、纯前端、离线可用，数据只存本机。

## 当前内容规模

| 学科 | 册数 | 章数 | 节数 | 知识点 | 易错点 | 公式 |
|---|---|---|---|---|---|---|
| 生物 | 5 | 25 | 82 | 297 | 82 | — |
| 物理 | 6 | 27 | 122 | 449 | 122 | 90 |

全部节都带：核心知识点、掌握层级（1~4）、易错点。物理节带 LaTeX 公式（KaTeX 渲染，离线自动降级为等宽文本）。

## 刷题题库（253 道，四种题型）

首页「刷题题库」入口。生物 118 题 + 物理 135 题，覆盖全部章节。

| 题型 | 数量 | 判分方式 |
|---|---|---|
| 单选题 | 167 | 选项索引精确匹配 |
| 多选题 | 17 | 全选对才算对（顺序无关，少选多选判错） |
| 判断题 | 53 | 真/假 |
| 填空题 | 16 | 同义词组 + 空格/全角/数学符号规范化 + 包含匹配 |

**五种出题模式**：随机综合 / 按章节 / 薄弱项专练 / 错题本 / 难度进阶，每组 10 题。

- **即时解析**：每题作答后显示对错、正确答案、解析，并可一键跳到关联知识点复习
- **错题本**：答错自动收录；连续答对 2 次自动移出；支持单题重做、全部重做、手动移除
- **闭环联动**：答错将关联知识点的复习间隔重置（进入待复习），答对推进间隔——与学习闭环共用一套间隔重复数据，不污染自评掌握次数
- 数据：`assets/js/data-quiz.js`；引擎：`assets/js/quiz-engine.js`

### 导出与分发

| 需求 | 入口 | 产物 |
|---|---|---|
| 题库发同学 | 题库首页 →「本科·题目版 / 本科·答案版 / 两科合订」→ 打印窗口选「另存为 PDF」 | A4 排版 PDF，题目不跨页截断 |
| 错题本抽查 | 错题本页 →「导出错题本 Excel」 | 真 `.xlsx`：生物/物理分表 + 统计页，含题干、选项、正确答案、解析、错误次数 |

- 现成 PDF 成品在 `exports/`，可直接发同学：
  - `高中理科刷题题库-学生版.pdf`（31 页，纯题目，适合打印练习）
  - `高中理科刷题题库-答案解析版.pdf`（47 页，含答案解析 + 答案速查表）
- 两版均按学科连续编号（生物 1–118、物理 1–135），正文与速查表一一对应
- App 内导出零依赖、离线可用：手写 ZIP/OOXML 生成 `.xlsx`，打印视图走浏览器原生 PDF

## 实验模拟（24 个交互实验，全部带图）

首页「实验模拟」入口。每个实验包含：**SVG 示意图 + 可调参数滑块 + 实验原理 + 操作步骤 + 关键结论**，拖滑块实时重绘图形。

| 学科 | 数量 | 代表实验 |
|---|---|---|
| 生物 | 11 | 质壁分离（调外界浓度看原生质体伸缩）、酶活性曲线、光强-光合速率、细胞呼吸比较、有丝分裂分期、减数分裂、性状分离比、DNA半保留复制、种群J/S型增长、能量金字塔、神经冲动电位 |
| 物理 | 13 | 平抛轨迹（调初速度/高度）、a-F-m、力的平行四边形、机械能守恒、圆周运动、电场偏转、磁场圆周、闭合电路、单摆、机械波、光的折射全反射、光电效应 |

- 纯 SVG 绘制，零依赖、离线可用，无外部图片
- 参数实时联动：如质壁分离拖浓度 0.30→0.05，原生质体同步膨胀、文字切到"接近等渗"
- 数据：`assets/js/data-lab.js`；绘图：`lab-svg.js`（生物）+ `lab-svg-phy.js`（物理）

## AI 答疑（双模式）

首页「AI 答疑」入口。不配 Key 也能用，配了 Key 就升级成大模型深度解答。

| 模式 | 触发条件 | 能力 |
|---|---|---|
| 本地知识库 | 默认，无需联网 | 从 457 份文档（204 节 + 253 题）中检索：中文 2-gram + IDF 评分，返回知识点、易错点、公式、配套例题，并可一键跳到该节学习 |
| 在线 AI | 设置里填 API Key | 把本地检索结果作为教材上下文注入 system prompt，调用 OpenAI 兼容接口；60 秒超时，失败自动降级为本地回答 |

- 服务商预设：DeepSeek / 通义千问 / 智谱 GLM / Kimi / 自定义端点，接口地址与模型名可手改
- **API Key 只存本机浏览器**，除你配置的服务商外不向任何地方发送；在线失败时提示具体原因（Key 无效 / 限流 / 超时）
- 每科 4 条快捷问题；回答中的知识点卡片直达学习页，例题卡片直达答题
- 逻辑层：`assets/js/ai-engine.js`（纯函数，Node 可测）；校验：`node tools/check-ai.js`

## 学习闭环（每节四步）

1. **学** — 核心知识点 + 公式
2. **忆** — 遮盖回忆，点开核对；附易错点
3. **练** — 掌握度自评（未掌握 / 模糊 / 掌握）
4. **结** — 结算入库，按间隔重复算法（1/2/4/7/15 天）安排复习

首页"继续学习"自动定位到未学节；"复习巩固"列出到期节；"学习报告"列出薄弱项 TOP10。

## 三种运行方式

### A. 手机当 App 用（今天就能用，推荐先用这个）
1. 把 `gaokao-study` 整个目录放到手机能访问的地方（或部署到任意静态托管）
2. 手机浏览器打开 `index.html`，菜单 →「添加到主屏幕」
3. 全屏启动，和原生 App 体验一致；Service Worker 缓存后离线可用

### B. 编译成真正的 APK（构建环境已就绪 ✅）
本机已装好免安装 JDK 17 + Android SDK（API 34 / Build-Tools 34.0.0）+ Gradle 8.2.1，位于用户目录 `C:\Users\thwav\.android-build-tools\`。**不需要配环境变量**，脚本会自动探测。直接双击 `build-apk.bat` 即可出包。首次全量编译约 6 分钟，之后增量约 10 秒。

APK 成品已备好：项目根目录 `高中理科自学助手-v1.4.0.apk`（3.8 MB，已签名），可直接传手机安装。重装/换机才需要下面这套环境准备。

**环境准备（换机时才需要）**
1. 装 **JDK 17**（Gradle 8.2.1 要求 17；装 21 也行）。推荐 Temurin：`https://adoptium.net/`
2. 装 **Android SDK**：用 Android Studio → SDK Manager 勾选 **Android 14 (API 34)** + **SDK Build-Tools 34.0.0**，或用命令行 `sdkmanager "platforms;android-34" "build-tools;34.0.0" "platform-tools"`
3. 设环境变量：
   - `JAVA_HOME` = JDK 17 安装目录（如 `C:\Program Files\Eclipse Adoptium\jdk-17...`）
   - `ANDROID_HOME` = SDK 根目录（如 `C:\Users\<你>\AppData\Local\Android\Sdk`）
   - `Path` 追加 `%JAVA_HOME%\bin`、`%ANDROID_HOME%\platform-tools`
4. 首次构建接受 licenses：在 `%ANDROID_HOME%\cmdline-tools\latest\bin\` 下跑 `sdkmanager --licenses`，全部输入 `y`
3. Capacitor 依赖已装在 `android-app/node_modules`，换机才需 `cd android-app && npm install`

**一键打包**：环境装好后，直接跑脚本，它会自动检查 JDK/SDK、写 `local.properties`、同步资源、编译，成功后打开 APK 目录。

| 你的终端 | 跑哪个 |
|---|---|
| Windows 资源管理器 | 双击 `build-apk.bat` |
| Git Bash / macOS / Linux | `bash build-apk.sh` |
| 任意终端（备用） | `cd gaokao-study && npm run build:apk`（仅 bash 系；Windows CMD/PowerShell 用上面的 bat） |

脚本内部依次做：环境自检 → 写 `android-app/android/local.properties` → 同步 web 资源 → `npx cap sync android` → `gradlew assembleDebug`。缺 JDK 或 SDK 会明确提示并停止，不会卡住。

想手动分步跑（排错时用）：
```bash
node tools/sync-android.js
cd android-app && npx cap sync android && cd android
./gradlew assembleDebug        # Windows CMD 用 gradlew.bat
```

产物：`android-app/android/app/build/outputs/apk/debug/app-debug.apk`（装手机即可）

正式分发换 release keystore 签名；应用 ID `com.buddy.gaokao.selfstudy`，versionCode 每次发版 +1

`android-app/android/` 是已生成的完整原生工程（minSdk 22 / targetSdk 34）。

### C. 电脑浏览器调试
```bash
cd gaokao-study
python -m http.server 8899
# 打开 http://localhost:8899
```

## 数据维护

- 内容源：`assets/js/data-bio.js`、`assets/js/data-phy.js`（纯数据，改内容不改代码）
- 每节结构：`{id, name, level, tag, kp:[...], trap:'...', fx:[...]}`
- 校验：`node tools/check-data.js`（册/章/节/知识点/易错点/唯一 id + 题库判分全断言）
- 校验导出：`node tools/check-export.js`（xlsx 结构、打印视图题目数与答案开关）
- 校验答疑：`node tools/check-ai.js`（本地检索命中率、上下文组装、无 Key 降级）
- 重生成 PDF：`python tools/gen_quiz_pdf.py`（需 reportlab + 中文字体，输出到 `exports/`）
- 同步 APK 资源：`node tools/sync-android.js`（自动排除截图/快照，控制包体）
- 生成图标：`node tools/gen-icon.js`
- 学习数据：`localStorage['gaokao_selfstudy_v1']`，设置页可导出/导入 JSON

## 版本

`MC.APP.version` 是版本号唯一数据源（`assets/js/core.js`）。发版时同步改：`sw.js` 的 `CACHE` 名、`android/app/build.gradle` 的 `versionCode/versionName`、`package.json`、`manifest`。

v1.0.0 — 首版：两科完整大纲 + 四步学习闭环 + 间隔复习 + PWA/APK 双交付。
v1.1.0 — 新增 24 个交互实验模拟（生物11+物理13），全部配 SVG 示意图 + 参数滑块实时联动 + 原理/步骤/结论。
v1.2.0 — 新增 253 道题的刷题题库（四种题型 + 五种出题模式 + 即时解析 + 错题本 + 薄弱项联动）。
v1.3.0 — 新增导出：题库 A4 打印视图（可存 PDF）、错题本真 .xlsx（多工作表）；附赠两份 PDF 成品可直接分发。
v1.4.0 — 新增 AI 答疑：本地知识库检索 + 在线大模型双模式，教材上下文注入、失败自动降级、快捷问题与知识点联动。

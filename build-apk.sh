#!/usr/bin/env bash
# gaokao-study 一键打包 APK（Git Bash / macOS / Linux）
# 用法：bash build-apk.sh
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

echo ""
echo "============================================================"
echo "  gaokao-study  -  Android APK build"
echo "============================================================"
echo ""

# ---------- 环境自检：JDK ----------
# 自动探测：本机预置的免安装 JDK（无需配环境变量）
LOCAL_TOOLS="$HOME/.android-build-tools"
if [ -z "$JAVA_HOME" ] && [ -d "$LOCAL_TOOLS/jdk-extract" ]; then
  for d in "$LOCAL_TOOLS"/jdk-extract/*/; do
    if [ -x "$d/bin/java" ]; then JAVA_HOME="${d%/}"; break; fi
  done
fi
if [ -n "$JAVA_HOME" ] && [ -x "$JAVA_HOME/bin/java" ]; then
  JAVACMD="$JAVA_HOME/bin/java"
elif command -v java >/dev/null 2>&1; then
  JAVACMD="$(command -v java)"
else
  echo "[X] JDK not found. Install JDK 17 (Temurin/Oracle/Corretto),"
  echo "    then set JAVA_HOME or add java to PATH. Re-run this script."
  exit 1
fi
# Gradle 需要 Windows 格式路径；export 给 gradlew 子进程
export JAVA_HOME
if command -v cygpath >/dev/null 2>&1; then
  export JAVA_HOME="$(cygpath -w "$JAVA_HOME")"
fi
echo "[OK] JDK    : $JAVACMD"
JV="$("$JAVACMD" -version 2>&1 | head -1)"
echo "           $JV"

# ---------- 环境自检：Android SDK ----------
SDKROOT="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
if [ -z "$SDKROOT" ] && [ -d "$LOCAL_TOOLS/android-sdk/platforms/android-34" ]; then
  SDKROOT="$LOCAL_TOOLS/android-sdk"
fi
if [ -z "$SDKROOT" ] || [ ! -d "$SDKROOT" ]; then
  echo "[X] Android SDK not found. Install Android Studio -> SDK Manager,"
  echo "    pick Android 14 (API 34) + Build-Tools 34.0.0, then set ANDROID_HOME."
  exit 1
fi
echo "[OK] SDK    : $SDKROOT"
[ -d "$SDKROOT/platforms/android-34" ] || echo "[!] Warning: API 34 platform not found."
[ -d "$SDKROOT/build-tools/34.0.0" ] || echo "[!] Warning: Build-Tools 34.0.0 not found."
# gradlew 是 Windows 程序，SDK 路径要 Windows 格式
SDK_FOR_GRADLE="$SDKROOT"
if command -v cygpath >/dev/null 2>&1; then
  SDK_FOR_GRADLE="$(cygpath -w "$SDKROOT")"
fi

# ---------- local.properties ----------
if [ ! -f "$ROOT/android-app/android/local.properties" ]; then
  printf 'sdk.dir=%s\n' "$SDK_FOR_GRADLE" > "$ROOT/android-app/android/local.properties"
  echo "[OK] Wrote android-app/android/local.properties"
fi

command -v node >/dev/null 2>&1 || { echo "[X] Node.js not found in PATH."; exit 1; }

echo ""
echo "[1/3] Syncing web assets to android-app/www ..."
node "$ROOT/tools/sync-android.js"

echo "[2/3] Capacitor sync ..."
(cd "$ROOT/android-app" && npx cap sync android)

echo "[3/3] Gradle assembleDebug ..."
(cd "$ROOT/android-app/android" && chmod +x gradlew && ./gradlew assembleDebug)

APK="$ROOT/android-app/android/app/build/outputs/apk/debug/app-debug.apk"
if [ ! -f "$APK" ]; then
  echo "[X] Build returned success but APK not found at expected path."
  exit 1
fi

echo ""
echo "============================================================"
echo "  BUILD SUCCESS"
echo "  APK: $APK"
echo "============================================================"
echo ""

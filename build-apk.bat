@echo off
setlocal
chcp 437 >nul 2>&1
title gaokao-study - Android APK build

set "ROOT=%~dp0"
cd /d "%ROOT%"

echo.
echo ============================================================
echo   gaokao-study  -  Android APK build
echo ============================================================
echo.

call :build
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" (
  echo ============================================================
  echo   BUILD SUCCESS
  echo   APK: %ROOT%android-app\android\app\build\outputs\apk\debug\app-debug.apk
  echo ============================================================
  start "" explorer "%ROOT%android-app\android\app\build\outputs\apk\debug"
) else (
  echo ------------------------------------------------------------
  echo [X] BUILD FAILED. Fix the issue above and run again.
  echo ------------------------------------------------------------
)
echo.
endlocal & exit /b %RC%

REM ============================================================
:build
REM ---------- auto-detect local toolchain (no env vars needed) ----------
set "LOCALTOOLS=%USERPROFILE%\.android-build-tools"
if not defined JAVA_HOME (
  if exist "%LOCALTOOLS%\jdk-extract\jdk-17\bin\java.exe" set "JAVA_HOME=%LOCALTOOLS%\jdk-extract\jdk-17"
)
if not defined ANDROID_HOME (
  if exist "%LOCALTOOLS%\android-sdk\platforms\android-34" set "ANDROID_HOME=%LOCALTOOLS%\android-sdk"
)

REM ---------- env check: JDK ----------
set "JAVACMD="
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\java.exe" set "JAVACMD=%JAVA_HOME%\bin\java.exe"
if not defined JAVACMD (
  for /f "delims=" %%J in ('where java 2^>nul') do if not defined JAVACMD set "JAVACMD=%%J"
)
if not defined JAVACMD (
  echo [X] JDK not found.
  echo     Install JDK 17 - Temurin, Oracle or Corretto. Then either:
  echo       - set JAVA_HOME to the JDK folder, or
  echo       - add java.exe to PATH
  echo     Then run this script again.
  exit /b 1
)
echo [OK] JDK    : %JAVACMD%

REM ---------- env check: Android SDK ----------
set "SDKROOT="
if defined ANDROID_HOME set "SDKROOT=%ANDROID_HOME%"
if not defined SDKROOT if defined ANDROID_SDK_ROOT set "SDKROOT=%ANDROID_SDK_ROOT%"
if not defined SDKROOT (
  echo [X] Android SDK not found.
  echo     Install Android Studio - SDK Manager - Android 14 API 34
  echo     plus SDK Build-Tools 34.0.0, then set ANDROID_HOME.
  exit /b 1
)
echo [OK] SDK    : %SDKROOT%
if not exist "%SDKROOT%\platforms\android-34" echo [!] Warn: API 34 platform not found.
if not exist "%SDKROOT%\build-tools\34.0.0" echo [!] Warn: Build-Tools 34.0.0 not found.

REM ---------- local.properties ----------
if not exist "%ROOT%android-app\android\local.properties" (
  set "SDKPATH=%SDKROOT:\=/%"
  > "%ROOT%android-app\android\local.properties" echo sdk.dir=%SDKPATH%
  echo [OK] Wrote android-app\android\local.properties
)

where node >nul 2>&1
if errorlevel 1 (
  echo [X] Node.js not found in PATH.
  exit /b 1
)

echo.
echo [1/3] Syncing web assets to android-app\www ...
call node "%ROOT%tools\sync-android.js"
if errorlevel 1 exit /b 1

echo [2/3] Capacitor sync ...
pushd "%ROOT%android-app"
call npx cap sync android
if errorlevel 1 (popd & exit /b 1)
popd

echo [3/3] Gradle assembleDebug ...
pushd "%ROOT%android-app\android"
call gradlew.bat assembleDebug
if errorlevel 1 (popd & exit /b 1)
popd

set "APK=%ROOT%android-app\android\app\build\outputs\apk\debug\app-debug.apk"
if not exist "%APK%" (
  echo [X] Build returned success but APK not found at expected path.
  exit /b 1
)
exit /b 0

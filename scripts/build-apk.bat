@echo off
chcp 65001 >nul
echo ===================================
echo 差旅兔 - Android APK 构建脚本
echo ===================================
echo.

REM 检查是否在client目录
if not exist "app.config.ts" (
    echo 错误: 请在client目录下运行此脚本
    echo 用法: cd client ^&^& ..\scripts\build-apk.bat
    pause
    exit /b 1
)

echo [1/4] 检查Node.js...
node -v >nul 2>&1
if errorlevel 1 (
    echo 错误: 未安装Node.js
    echo 请访问 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)
echo ✅ Node.js已安装

echo.
echo [2/4] 检查依赖...
if not exist "node_modules" (
    echo 正在安装依赖，请稍候...
    npm install
    if errorlevel 1 (
        echo 错误: 依赖安装失败
        pause
        exit /b 1
    )
)
echo ✅ 依赖已安装

echo.
echo [3/4] 检查EAS CLI...
eas --version >nul 2>&1
if errorlevel 1 (
    echo 正在安装EAS CLI...
    npm install -g eas-cli
    if errorlevel 1 (
        echo 错误: EAS CLI安装失败
        pause
        exit /b 1
    )
)
echo ✅ EAS CLI已安装

echo.
echo [4/4] 配置检查...
npx expo config >nul 2>&1
if errorlevel 1 (
    echo 错误: Expo配置检查失败
    pause
    exit /b 1
)
echo ✅ 配置检查通过

echo.
echo ===================================
echo 请选择构建方式:
echo ===================================
echo [1] 构建预览版APK (免费, 适合测试)
echo [2] 构建生产版AAB (用于应用商店)
echo [3] 仅检查配置，不构建
echo.
set /p choice="请输入选项 (1/2/3): "

if "%choice%"=="1" goto build_apk
if "%choice%"=="2" goto build_aab
if "%choice%"=="3" goto check_only
goto invalid

:build_apk
echo.
echo 正在构建预览版APK...
echo 首次登录需要Expo账号，请在 https://expo.dev 注册
echo.
eas build -p android --profile preview
if errorlevel 1 (
    echo.
    echo 错误: 构建失败
    echo 请检查网络连接和EAS配置
    pause
    exit /b 1
)
goto end

:build_aab
echo.
echo 正在构建生产版AAB...
echo 首次登录需要Expo账号，请在 https://expo.dev 注册
echo.
eas build -p android --profile production
if errorlevel 1 (
    echo.
    echo 错误: 构建失败
    echo 请检查网络连接和EAS配置
    pause
    exit /b 1
)
goto end

:check_only
echo.
echo 配置检查完成!
echo.
echo 应用信息:
npx expo config 2>&1 | findstr "name version"
echo.
pause
goto end

:invalid
echo.
echo 无效选项，请重新运行脚本
echo.
pause
exit /b 1

:end
echo.
echo ===================================
echo 构建流程完成!
echo ===================================
echo.
echo 提示: 
echo - 构建完成后会提供下载链接
echo - APK可以直接安装到Android设备
echo - AAB用于上传到Google Play商店
echo.
pause

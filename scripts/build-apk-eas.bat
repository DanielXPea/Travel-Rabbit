@echo off
chcp 65001 >nul
echo ===================================
echo 差旅兔 APK 构建助手
echo ===================================
echo.

REM 确保在client目录
if not exist "app.config.ts" (
    echo 请先进入 client 目录再运行此脚本
    echo 命令: cd client
    pause
    exit /b 1
)

echo 步骤 1/4: 检查Node.js...
node -v >nul 2>&1
if errorlevel 1 (
    echo 错误: 未安装Node.js，请访问 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)
echo [OK] Node.js已安装

echo.
echo 步骤 2/4: 安装EAS CLI...
npm list -g eas-cli >nul 2>&1
if errorlevel 1 (
    echo 正在安装EAS CLI...
    npm install -g eas-cli
)
echo [OK] EAS CLI已安装

echo.
echo 步骤 3/4: 登录Expo账户...
echo.
echo 如果你还没有Expo账户，请访问 https://expo.dev/signup 免费注册
echo.
eas whoami >nul 2>&1
if errorlevel 1 (
    echo 请登录Expo账户:
    eas login
) else (
    echo [OK] 已登录Expo账户
)

echo.
echo 步骤 4/4: 开始构建APK...
echo.
echo 请选择构建类型:
echo [1] 预览版APK - 适合测试 (免费额度)
echo [2] 生产版AAB - 用于应用商店
echo.
set /p choice="请输入选项 (1/2): "

if "%choice%"=="1" goto build_apk
if "%choice%"=="2" goto build_aab
goto invalid

:build_apk
echo.
echo ===================================
echo 正在构建预览版APK...
echo ===================================
echo.
echo 提示: 构建过程大约需要10-20分钟
echo 你可以在 https://expo.dev/builds 查看进度
echo.
eas build -p android --profile preview
if errorlevel 1 (
    echo.
    echo 构建失败，请检查错误信息
    pause
    exit /b 1
)
goto success

:build_aab
echo.
echo ===================================
echo 正在构建生产版AAB...
echo ===================================
echo.
echo 提示: 构建过程大约需要10-20分钟
echo 你可以在 https://expo.dev/builds 查看进度
echo.
eas build -p android --profile production
if errorlevel 1 (
    echo.
    echo 构建失败，请检查错误信息
    pause
    exit /b 1
)
goto success

:invalid
echo.
echo 无效选项，请重新运行脚本
pause
exit /b 1

:success
echo.
echo ===================================
echo 构建流程已启动!
echo ===================================
echo.
echo 请访问以下链接查看构建进度:
echo https://expo.dev/builds
echo.
echo 构建完成后:
echo 1. 下载APK/AAB文件
echo 2. 安装到Android设备测试
echo 3. 或上传到应用商店
echo.
pause

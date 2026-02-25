@echo off
chcp 65001 >nul
echo ===================================
echo 差旅兔 - 本地APK构建脚本
echo ===================================
echo.
echo 此脚本需要安装Android Studio和Android SDK
echo 下载地址: https://developer.android.com/studio
echo.

REM 检查是否在client目录
if not exist "app.config.ts" (
    echo 请先进入 client 目录再运行此脚本
    pause
    exit /b 1
)

echo 步骤 1/5: 检查环境...

REM 检查Java
java -version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Java，请安装JDK 17+
    echo 下载地址: https://www.oracle.com/java/technologies/downloads/
    pause
    exit /b 1
)
echo [OK] Java已安装

REM 检查Android SDK
if "%ANDROID_HOME%"=="" (
    echo 错误: 未设置ANDROID_HOME环境变量
    echo 请设置Android SDK路径
echo 例如: set ANDROID_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk
    pause
    exit /b 1
)
echo [OK] Android SDK已配置

echo.
echo 步骤 2/5: 安装依赖...
call npm install
if errorlevel 1 (
    echo 依赖安装失败
    pause
    exit /b 1
)
echo [OK] 依赖安装完成

echo.
echo 步骤 3/5: 生成Android项目...
call npx expo prebuild -p android --clean
if errorlevel 1 (
    echo 生成Android项目失败
    pause
    exit /b 1
)
echo [OK] Android项目生成完成

echo.
echo 步骤 4/5: 配置签名密钥...
if not exist "android\app\travel-expense-keystore.jks" (
    echo 正在生成签名密钥...
    if not exist "android\app" mkdir android\app
    
    keytool -genkey -v ^
        -keystore android\app\travel-expense-keystore.jks ^
        -alias travel-expense ^
        -keyalg RSA ^
        -keysize 2048 ^
        -validity 10000 ^
        -storepass TravelExpense2024! ^
        -keypass TravelExpense2024! ^
        -dname "CN=差旅兔, OU=移动应用部, O=差旅兔科技, L=北京, ST=北京, C=CN"
    
    if errorlevel 1 (
        echo 密钥生成失败
        pause
        exit /b 1
    )
    
    echo [OK] 签名密钥已生成
    echo.
    echo ⚠️  重要: 请备份 android\app\travel-expense-keystore.jks 文件！
    echo    丢失此文件将无法更新应用！
) else (
    echo [OK] 签名密钥已存在
)

echo.
echo 步骤 5/5: 构建Release APK...
cd android

REM 清理旧构建
call .\gradlew clean

REM 构建Release版本
call .\gradlew assembleRelease

if errorlevel 1 (
    echo.
    echo 构建失败，请检查错误信息
    cd ..
    pause
    exit /b 1
)

cd ..

echo.
echo ===================================
echo APK构建成功!
echo ===================================
echo.
echo APK文件位置:
echo android\app\build\outputs\apk\release\app-release.apk
echo.
echo 下一步:
echo 1. 将APK安装到Android设备测试
echo 2. 或上传到应用商店
echo.
pause

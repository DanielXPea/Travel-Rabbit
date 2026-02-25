#!/bin/bash
# 差旅兔 - 一键构建脚本
# 使用方式: bash build.sh

set -e

echo "==================================="
echo "🐰 差旅兔 APK 构建脚本"
echo "==================================="
echo ""

# 检查当前目录
if [ ! -f "app.config.ts" ]; then
    echo "❌ 错误: 请在client目录下运行此脚本"
    exit 1
fi

echo "📦 步骤 1/5: 检查环境..."

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装Node.js"
    exit 1
fi
echo "✅ Node.js: $(node -v)"

# 检查Java
if ! command -v java &> /dev/null; then
    echo "⚠️  未安装Java，尝试安装..."
    apt-get update && apt-get install -y openjdk-17-jdk
fi
export JAVA_HOME=${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}
export PATH=$JAVA_HOME/bin:$PATH
echo "✅ Java: $(java -version 2>&1 | head -1)"

echo ""
echo "📦 步骤 2/5: 安装依赖..."
npm install

echo ""
echo "📦 步骤 3/5: 生成Android项目..."
npx expo prebuild -p android --clean

echo ""
echo "📦 步骤 4/5: 配置签名密钥..."
cd android/app
if [ ! -f "travel-expense-keystore.jks" ]; then
    echo "生成签名密钥..."
    keytool -genkey -v \
        -keystore travel-expense-keystore.jks \
        -alias travel-expense \
        -keyalg RSA \
        -keysize 2048 \
        -validity 10000 \
        -storepass TravelExpense2024! \
        -keypass TravelExpense2024! \
        -dname "CN=差旅兔, OU=移动应用部, O=差旅兔科技, L=北京, ST=北京, C=CN"
    echo "✅ 签名密钥已生成"
    echo "⚠️  重要: 请备份 travel-expense-keystore.jks 文件！"
else
    echo "✅ 签名密钥已存在"
fi
cd ../..

echo ""
echo "📦 步骤 5/5: 构建APK..."
cd android

# 检查Gradle
if [ -f "./gradlew" ]; then
    echo "使用Gradle Wrapper构建..."
    ./gradlew assembleRelease
else
    echo "使用系统Gradle构建..."
    gradle assembleRelease
fi

echo ""
echo "==================================="
echo "✅ APK构建完成!"
echo "==================================="
echo ""
echo "APK文件位置:"
echo "  android/app/build/outputs/apk/release/app-release.apk"
echo ""
echo "下一步:"
echo "  1. 将APK安装到Android设备测试"
echo "  2. 或上传到应用商店"
echo ""

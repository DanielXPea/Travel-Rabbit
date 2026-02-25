#!/bin/bash
# 差旅兔 - Android Release签名密钥生成脚本
# 使用方法: bash generate-keystore.sh

# 配置
KEYSTORE_FILE="travel-expense-keystore.jks"
KEY_ALIAS="travel-expense"
KEYSTORE_PASSWORD="TravelExpense2024!"
KEY_PASSWORD="TravelExpense2024!"
VALIDITY_DAYS=10000

# 证书信息（根据需要修改）
ORGANIZATION="差旅兔科技"
ORGANIZATION_UNIT="移动应用部"
CITY="北京"
STATE="北京"
COUNTRY="CN"

# 首先检查keytool是否可用
if ! command -v keytool &> /dev/null; then
    echo "错误: 未找到keytool命令"
    echo "请确保已安装JDK并配置好环境变量"
    echo "JDK下载地址: https://www.oracle.com/java/technologies/downloads/"
    exit 1
fi

# 检查是否已存在密钥库
if [ -f "$KEYSTORE_FILE" ]; then
    echo "警告: 密钥库文件 $KEYSTORE_FILE 已存在"
    read -p "是否覆盖? (y/n): " confirm
    if [ "$confirm" != "y" ]; then
        echo "操作已取消"
        exit 0
    fi
fi

echo "=================================="
echo "差旅兔 Android签名密钥生成工具"
echo "=================================="
echo ""
echo "生成参数:"
echo "  密钥库文件: $KEYSTORE_FILE"
echo "  密钥别名: $KEY_ALIAS"
echo "  有效期: $VALIDITY_DAYS 天"
echo "  组织: $ORGANIZATION"
echo ""

# 生成密钥库
keytool -genkey -v \
    -keystore "$KEYSTORE_FILE" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA \
    -keysize 2048 \
    -validity "$VALIDITY_DAYS" \
    -storepass "$KEYSTORE_PASSWORD" \
    -keypass "$KEY_PASSWORD" \
    -dname "CN=差旅兔, OU=$ORGANIZATION_UNIT, O=$ORGANIZATION, L=$CITY, ST=$STATE, C=$COUNTRY"

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ 签名密钥生成成功!"
    echo ""
    echo "密钥信息:"
    echo "  文件: $(pwd)/$KEYSTORE_FILE"
    echo "  密钥库密码: $KEYSTORE_PASSWORD"
    echo "  密钥密码: $KEY_PASSWORD"
    echo "  别名: $KEY_ALIAS"
    echo ""
    echo "⚠️  重要安全提示:"
    echo "  1. 请妥善保管密钥库文件和密码"
    echo "  2. 丢失密钥将无法更新应用"
    echo "  3. 建议备份到安全位置"
    echo ""
    echo "查看密钥信息命令:"
    echo "  keytool -list -v -keystore $KEYSTORE_FILE"
else
    echo "❌ 密钥生成失败"
    exit 1
fi

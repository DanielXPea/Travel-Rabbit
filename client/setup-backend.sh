#!/bin/bash
# 差旅兔 - 后端地址配置工具

echo "==================================="
echo "差旅兔 - 后端地址配置"
echo "==================================="
echo ""

# 检查当前目录
if [ ! -f "app.config.ts" ]; then
    echo "❌ 错误: 请在 client 目录下运行此脚本"
    exit 1
fi

echo "请选择后端部署方案:"
echo ""
echo "[1] Render.com (推荐 - 免费)"
echo "    域名格式: https://your-app.onrender.com"
echo ""
echo "[2] Railway.app (推荐 - 免费额度)"
echo "    域名格式: https://your-app.up.railway.app"
echo ""
echo "[3] 自有服务器/Docker"
echo "    域名格式: https://api.yourdomain.com"
echo ""
echo "[4] 阿里云/腾讯云/华为云"
echo "    域名格式: http://xxx.xxx.xxx.xxx:9091"
echo ""
echo "[5] 本地测试 (开发环境)"
echo "    地址: http://localhost:9091"
echo ""

read -p "请输入选项 (1-5): " choice

case $choice in
    1) default_domain="https://your-app.onrender.com" ;;
    2) default_domain="https://your-app.up.railway.app" ;;
    3) default_domain="https://api.yourdomain.com" ;;
    4) default_domain="http://your-server-ip:9091" ;;
    5) default_domain="http://localhost:9091" ;;
    *) echo "无效选项"; exit 1 ;;
esac

echo ""
read -p "请输入你的后端域名 [默认: $default_domain]: " backend_url
backend_url=${backend_url:-$default_domain}

echo ""
echo "配置信息:"
echo "  后端地址: $backend_url"
echo ""

# 写入配置文件
cat > .env.production << EOF
# 差旅兔 - 生产环境配置
EXPO_PUBLIC_BACKEND_BASE_URL=$backend_url
EXPO_PUBLIC_APP_NAME=差旅兔
EXPO_PUBLIC_APP_VERSION=1.0.0
EOF

echo "✅ 配置已保存到 .env.production"
echo ""
echo "下一步:"
echo "  1. 确保后端服务已部署并运行"
echo "  2. 构建APK: eas build -p android --profile preview"
echo "  3. 或运行本地构建脚本"
echo ""

@echo off
chcp 65001 >nul
echo ===================================
echo 差旅兔 - 后端地址配置工具
echo ===================================
echo.
echo 请选择后端部署方案:
echo.
echo [1] Render.com (推荐 - 免费)
echo     域名格式: https://your-app.onrender.com
echo.
echo [2] Railway.app (推荐 - 免费额度)
echo     域名格式: https://your-app.up.railway.app
echo.
echo [3] 自有服务器/Docker
echo     域名格式: https://api.yourdomain.com
echo.
echo [4] 阿里云/腾讯云/华为云
echo     域名格式: http://xxx.xxx.xxx.xxx:9091
echo.
echo [5] 本地测试 (开发环境)
echo     地址: http://localhost:9091
echo.

set /p choice="请输入选项 (1-5): "

if "%choice%"=="1" set default_domain=https://your-app.onrender.com
if "%choice%"=="2" set default_domain=https://your-app.up.railway.app
if "%choice%"=="3" set default_domain=https://api.yourdomain.com
if "%choice%"=="4" set default_domain=http://your-server-ip:9091
if "%choice%"=="5" set default_domain=http://localhost:9091

if not defined default_domain (
    echo 无效选项
    pause
    exit /b 1
)

echo.
echo 请输入你的后端域名:
echo 默认: %default_domain%
set /p backend_url="后端地址: "

if "!backend_url!"=="" set backend_url=%default_domain%

echo.
echo 配置信息:
echo   后端地址: %backend_url%
echo.

REM 写入配置文件
echo # 差旅兔 - 生产环境配置 > .env.production
echo EXPO_PUBLIC_BACKEND_BASE_URL=%backend_url% >> .env.production
echo EXPO_PUBLIC_APP_NAME=差旅兔 >> .env.production
echo EXPO_PUBLIC_APP_VERSION=1.0.0 >> .env.production

echo ✅ 配置已保存到 .env.production
echo.
echo 下一步:
echo   1. 确保后端服务已部署并运行
echo   2. 构建APK: eas build -p android --profile preview
echo   3. 或运行本地构建脚本
echo.
pause

# 差旅兔 - 完整部署指南

## 🎯 部署架构

```
┌─────────────────────────────────────────────────────────────┐
│                         客户端                               │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │
│  │  Android App │    │   iOS App   │    │   Web App   │     │
│  │  (APK/AAB)   │    │  (未来支持) │    │  (未来支持) │     │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘     │
│         │                  │                  │            │
│         └──────────────────┼──────────────────┘            │
│                            │ HTTPS                         │
└────────────────────────────┼────────────────────────────────┘
                             │
┌────────────────────────────┼────────────────────────────────┐
│                         服务端                               │
│                            │                                  │
│  ┌─────────────────────────┴─────────────────────────────┐  │
│  │              Express.js API Server                    │  │
│  │                   (Port 9091)                         │  │
│  └─────────────────────────┬─────────────────────────────┘  │
│                            │                                  │
│         ┌──────────────────┼──────────────────┐              │
│         │                  │                  │              │
│  ┌──────▼──────┐    ┌─────▼─────┐    ┌──────▼──────┐       │
│  │  Supabase   │    │  LLM API  │    │  Object     │       │
│  │ PostgreSQL  │    │ (OCR/AI)  │    │  Storage    │       │
│  └─────────────┘    └───────────┘    └─────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

---

## 📋 部署清单

### 1. 后端部署

#### 方式A: 云服务器部署（推荐）

**选择服务商**:
- 阿里云 ECS
- 腾讯云 CVM  
- AWS EC2
- Vercel (Serverless)

**系统要求**:
- Node.js 20+
- 2GB+ RAM
- 20GB+ 磁盘
- Ubuntu 22.04 / CentOS 8

**部署步骤**:
```bash
# 1. 连接服务器
ssh root@your-server-ip

# 2. 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. 安装PM2
sudo npm install -g pm2

# 4. 上传代码
git clone https://your-repo.git /app/travel-expense

# 5. 安装依赖
cd /app/travel-expense/server
npm install

# 6. 配置环境变量
nano .env
```

**环境变量配置** (`server/.env`):
```env
# 服务器端口
PORT=9091

# Supabase配置
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# LLM API配置 (OCR识别用)
LLM_API_KEY=your-llm-api-key
LLM_API_URL=https://api.coze.cn/v3/chat

# JWT密钥 (生产环境必须修改！)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_EXPIRES_IN=30d

# 邮箱配置 (SMTP)
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@qq.com
SMTP_PASS=your-email-password

# 环境模式
NODE_ENV=production
```

**启动服务**:
```bash
# 开发模式
npm run dev

# 生产模式
npm run build
npm start

# 使用PM2守护进程
pm2 start dist/index.js --name "travel-expense-api"
pm2 save
pm2 startup
```

#### 方式B: Docker部署

```bash
# 1. 构建镜像
docker build -t travel-expense-api ./server

# 2. 运行容器
docker run -d \
  --name travel-expense-api \
  -p 9091:9091 \
  --env-file ./server/.env \
  -v /app/data:/app/data \
  travel-expense-api
```

#### 方式C: 平台即服务 (PaaS)

**Vercel部署**:
```bash
cd server
npm i -g vercel
vercel --prod
```

**Railway部署**:
1. 连接GitHub仓库
2. 设置环境变量
3. 自动部署

---

### 2. 数据库配置

**Supabase配置**:
1. 创建项目: https://supabase.com
2. 获取API密钥
3. 运行数据库迁移:
```bash
cd server
npx supabase link --project-ref your-project-ref
npx supabase db push
```

**数据库连接测试**:
```bash
curl http://your-api.com/api/v1/health
```

---

### 3. 前端部署

#### Android APK构建

**步骤1: 配置生产环境**
```bash
# 编辑 client/.env.production
EXPO_PUBLIC_BACKEND_BASE_URL=https://your-api-domain.com
```

**步骤2: 构建APK**
```bash
cd client

# 方法1: EAS Cloud构建（推荐）
npm install -g eas-cli
eas login
eas build -p android --profile preview

# 方法2: 本地构建
npx expo prebuild -p android
cd android
./gradlew assembleRelease
```

**步骤3: 签名APK**
```bash
# 生成密钥
keytool -genkey -v -keystore travel-expense.keystore -alias travel-expense -keyalg RSA -keysize 2048 -validity 10000

# 签名APK
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore travel-expense.keystore app-release-unsigned.apk travel-expense

# 对齐优化
zipalign -v 4 app-release-unsigned.apk travel-expense.apk
```

---

### 4. 域名和HTTPS配置

**域名配置**:
1. 购买域名 (阿里云/腾讯云/GoDaddy)
2. 添加DNS解析记录:
   - A记录: `api.yourdomain.com` → 服务器IP
   - A记录: `www.yourdomain.com` → 服务器IP

**SSL证书** (Let's Encrypt):
```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d api.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

**Nginx反向代理**:
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:9091;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

### 5. 监控和日志

**PM2监控**:
```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs travel-expense-api

# 监控面板
pm2 monit
```

**日志轮转**:
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 100M
pm2 set pm2-logrotate:retain 10
```

**健康检查**:
```bash
# 添加定时任务
crontab -e

# 每5分钟检查一次
*/5 * * * * curl -f http://localhost:9091/api/v1/health || pm2 restart travel-expense-api
```

---

### 6. 备份策略

**数据库备份** (Supabase自动备份):
- 每日自动备份
- 保留7天

**手动备份**:
```bash
# Supabase导出
npx supabase db dump -f backup.sql

# 上传文件备份
aws s3 sync /app/uploads s3://your-bucket/backups/
```

---

### 7. 安全检查清单

- [ ] 修改默认JWT密钥
- [ ] 启用HTTPS
- [ ] 配置CORS白名单
- [ ] 设置API请求限流
- [ ] 启用数据库行级安全(RLS)
- [ ] 定期更新依赖包
- [ ] 配置防火墙规则

---

### 8. 性能优化

**服务器优化**:
```bash
# 增加Node.js内存限制
NODE_OPTIONS="--max-old-space-size=2048" npm start

# 启用Gzip压缩
npm install compression
```

**数据库优化**:
- 添加常用查询索引
- 启用连接池
- 配置查询缓存

---

## 🚀 快速部署脚本

```bash
#!/bin/bash
# deploy.sh - 一键部署脚本

echo "🚀 差旅兔部署脚本"

# 检查环境
if ! command -v node &> /dev/null; then
    echo "❌ 请先安装Node.js"
    exit 1
fi

# 部署后端
echo "📦 部署后端服务..."
cd server
npm install
npm run build
pm2 restart travel-expense-api || pm2 start dist/index.js --name "travel-expense-api"

# 部署前端
echo "📱 构建前端应用..."
cd ../client
npm install
eas build -p android --profile production

echo "✅ 部署完成!"
echo "后端API: http://your-server:9091"
echo "健康检查: http://your-server:9091/api/v1/health"
```

---

## 📞 技术支持

部署遇到问题？
1. 查看日志: `pm2 logs`
2. 检查配置: `cat server/.env`
3. 测试API: `curl http://localhost:9091/api/v1/health`

---

**差旅兔 © 2024 - 让差旅报销更简单**

# 差旅兔后端部署指南

## 🚀 快速选择方案

| 平台 | 费用 | 难度 | 推荐度 | 适合场景 |
|-----|------|------|--------|---------|
| **Render** | 免费 | ⭐ 简单 | ⭐⭐⭐ | 快速部署，自动续期 |
| **Railway** | 免费额度 | ⭐ 简单 | ⭐⭐⭐ | 现代界面，易用 |
| **Vercel** | 免费 | ⭐⭐ 中等 | ⭐⭐ | Serverless |
| **阿里云/腾讯云** | 付费 | ⭐⭐⭐ 复杂 | ⭐⭐⭐ | 国内访问快 |
| **Docker** | 自备服务器 | ⭐⭐⭐ 复杂 | ⭐⭐ | 完全控制 |

---

## 方案一：Render.com（推荐 - 最简单）

### 特点
- ✅ 永久免费（每月750小时）
- ✅ 自动HTTPS
- ✅ GitHub自动部署
- ✅ 无需信用卡

### 部署步骤

#### 1. 准备代码
确保代码已推送到GitHub：
```bash
git add .
git commit -m "Initial commit"
git push origin main
```

#### 2. 创建Render账号
1. 访问 https://render.com
2. 使用GitHub账号登录
3. 完成注册

#### 3. 创建新服务
1. 点击 "New +" → "Web Service"
2. 选择你的GitHub仓库
3. 配置如下：
   - **Name**: `travel-expense-api`
   - **Runtime**: Docker
   - **Branch**: `main`
   - **Dockerfile Path**: `./server/Dockerfile`
   - **Port**: `5000`

#### 4. 添加环境变量
在Render控制台添加以下变量：
```env
NODE_ENV=production
PORT=5000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-secret-key
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@qq.com
SMTP_PASS=your-auth-code
```

#### 5. 部署
点击 "Create Web Service"，Render会自动构建并部署。

#### 6. 获取域名
部署完成后，Render会提供一个域名：
```
https://travel-expense-api.onrender.com
```

#### 7. 更新前端配置
编辑 `client/.env.production`：
```env
EXPO_PUBLIC_BACKEND_BASE_URL=https://travel-expense-api.onrender.com
```

---

## 方案二：Railway（推荐 - 现代体验）

### 特点
- ✅ 免费额度（每月$5）
- ✅ 现代化界面
- ✅ 自动HTTPS
- ✅ 无需Dockerfile

### 部署步骤

#### 1. 创建Railway账号
1. 访问 https://railway.app
2. 使用GitHub登录
3. 完成注册

#### 2. 创建新项目
1. 点击 "New Project"
2. 选择 "Deploy from GitHub repo"
3. 选择你的仓库

#### 3. 配置环境变量
1. 进入项目 → Variables
2. 添加所有必需的环境变量

#### 4. 部署
Railway会自动检测Dockerfile并部署。

#### 5. 获取域名
部署完成后，Railway提供默认域名：
```
https://travel-expense-api.up.railway.app
```

---

## 方案三：Vercel（Serverless）

### 特点
- ✅ 免费
- ✅ 全球CDN
- ✅ 国内访问快
- ⚠️ 需要适配Serverless

### 部署步骤

#### 1. 安装Vercel CLI
```bash
npm i -g vercel
```

#### 2. 登录
```bash
vercel login
```

#### 3. 部署
```bash
cd server
vercel --prod
```

#### 4. 配置环境变量
在Vercel控制台添加环境变量。

---

## 方案四：Docker自托管

### 适合场景
- 已有云服务器
- 需要完全控制
- 国内部署

### 部署步骤

#### 1. 准备服务器
- 阿里云/腾讯云/华为云ECS
- 2GB+ RAM
- Ubuntu 20.04+

#### 2. 安装Docker
```bash
curl -fsSL https://get.docker.com | sh
```

#### 3. 克隆代码
```bash
git clone https://github.com/your-username/travel-expense-app.git
cd travel-expense-app
```

#### 4. 配置环境变量
```bash
cp server/.env.example .env
# 编辑 .env 文件
nano .env
```

#### 5. 启动服务
```bash
docker-compose up -d
```

#### 6. 配置Nginx（可选）
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:9091;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 必需服务配置

### 1. 创建Supabase数据库

1. 访问 https://supabase.com
2. 点击 "New Project"
3. 填写项目名称和密码
4. 等待数据库创建完成
5. 进入项目 → Settings → API
6. 复制以下信息：
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

### 2. 运行数据库迁移
```bash
cd server
npx supabase link --project-ref your-project-ref
npx supabase db push
```

### 3. 配置SMTP邮箱

**QQ邮箱**:
1. 登录QQ邮箱
2. 设置 → 账户
3. 开启 "SMTP服务"
4. 获取授权码（16位字符串）

**Gmail**:
1. 开启两步验证
2. 生成应用专用密码

---

## 🔐 环境变量清单

| 变量名 | 必需 | 说明 |
|-------|------|------|
| `SUPABASE_URL` | ✅ | Supabase项目URL |
| `SUPABASE_ANON_KEY` | ✅ | Supabase匿名密钥 |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase服务密钥 |
| `JWT_SECRET` | ✅ | JWT签名密钥（≥32位）|
| `SMTP_HOST` | ✅ | SMTP服务器地址 |
| `SMTP_PORT` | ✅ | SMTP端口 |
| `SMTP_USER` | ✅ | 邮箱账号 |
| `SMTP_PASS` | ✅ | 邮箱授权码 |
| `PORT` | ❌ | 服务端口（默认5000）|
| `NODE_ENV` | ❌ | 环境模式 |

---

## ✅ 部署验证

部署完成后，测试API：
```bash
# 健康检查
curl https://your-api-domain.com/api/v1/health

# 预期返回
{"status":"ok"}
```

---

## 🆘 常见问题

### Q: 部署失败怎么办？
**A**: 
1. 检查Dockerfile是否正确
2. 检查环境变量是否完整
3. 查看平台日志排查错误

### Q: 免费额度够用吗？
**A**: 
- Render: 750小时/月（足够个人使用）
- Railway: $5/月额度（足够小应用）
- Supabase: 500MB数据库 + 2GB存储（免费）

### Q: 国内访问慢怎么办？
**A**: 
- 使用阿里云/腾讯云服务器
- 或使用Vercel（国内有CDN）

### Q: 如何更新部署？
**A**: 
- 推送到GitHub会自动部署
- 或在平台控制台手动重新部署

---

## 🎯 推荐配置（零成本）

| 服务 | 平台 | 费用 |
|-----|------|------|
| 后端API | Render | 免费 |
| 数据库 | Supabase | 免费 |
| 文件存储 | Supabase Storage | 免费 |
| 邮箱服务 | QQ邮箱 | 免费 |

**总计：$0/月**

---

需要我帮你选择最适合的部署方案吗？

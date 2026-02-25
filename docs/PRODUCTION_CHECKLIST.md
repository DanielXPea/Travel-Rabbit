# 差旅兔 - 生产环境部署检查清单

## ✅ 图标配置
- [x] `app-icon.png` - 1024x1024 PNG
- [x] `adaptive-icon.png` - 432x432 PNG (Android自适应图标)
- [x] `splash-icon.png` - 1242x1242 PNG (启动屏)
- [x] `favicon.png` - 48x48 PNG (Web)

## ✅ 应用配置
- [x] 应用名称: 差旅兔
- [x] 包名: com.travelexpense.app
- [x] 版本: 1.0.0
- [x] 图标路径配置正确
- [x] Android自适应图标配置正确

## ✅ 环境配置
- [x] 开发环境 (`.env`)
- [x] 生产环境 (`.env.production`)
- [ ] ⚠️ 需要修改: `EXPO_PUBLIC_BACKEND_BASE_URL` 为你的实际后端地址

## ✅ 构建配置
- [x] `eas.json` - EAS构建配置
- [x] GitHub Actions工作流 (`.github/workflows/build-android.yml`)
- [x] 构建脚本 (`scripts/build-apk.bat`)

## ✅ 签名密钥
- [x] 密钥生成脚本 (`client/scripts/generate-keystore.sh`)
- [x] 密钥配置模板 (`client/android/keystore.properties`)

## 📝 发布前必须完成

### 1. 配置后端地址
编辑 `client/.env.production`：
```env
EXPO_PUBLIC_BACKEND_BASE_URL=https://你的实际后端地址.com
```

编辑 `client/eas.json` 中的 production 环境变量。

### 2. 测试后端API
确保后端服务器：
- 已部署到生产环境
- 支持HTTPS
- 配置了正确的CORS
- 数据库已迁移并运行

### 3. 更新版本号
如果这是更新版本，修改：
- `client/app.config.ts` 中的 `version`
- Android版本号会自动递增

### 4. 构建测试
```bash
cd client
eas build -p android --profile preview
```

### 5. 真机测试
- 安装APK到Android设备
- 测试所有核心功能
- 检查网络连接
- 验证OCR识别

### 6. 准备商店资料
- 应用截图（手机5张、平板5张）
- 应用描述
- 隐私政策链接
- 应用分类

## 🚀 构建命令

### 快速构建（Windows）
```batch
# 双击运行
scripts\build-apk.bat
```

### 手动构建
```bash
# 1. 进入目录
cd client

# 2. 登录EAS（首次）
eas login

# 3. 构建预览版APK
eas build -p android --profile preview

# 4. 构建生产版AAB
eas build -p android --profile production
```

## 📦 输出文件

构建完成后，你会获得：
- **APK文件**: 可直接安装测试
- **AAB文件**: 用于Google Play商店

## 🔐 密钥管理

### 重要提醒
- 签名密钥已生成脚本: `client/scripts/generate-keystore.sh`
- 密钥文件: `travel-expense-keystore.jks`
- 密钥密码: 见 `client/android/keystore.properties`

### ⚠️ 必须备份
将以下文件备份到安全位置：
1. `travel-expense-keystore.jks`
2. 密钥密码（不要提交到Git）

丢失密钥将无法更新应用！

## 📱 应用商店发布

### Google Play
1. 注册开发者账户 ($25)
2. 准备商店资料
3. 上传AAB文件
4. 等待审核 (通常1-3天)

### 国内应用商店
- 华为应用市场
- 小米应用商店
- OPPO/vivo应用商店
- 应用宝

## 📚 文档
- [详细构建指南](docs/BUILD_GUIDE.md)
- [EAS文档](https://docs.expo.dev/build/introduction/)
- [Google Play发布指南](https://developer.android.com/studio/publish)

---

**差旅兔 © 2024**

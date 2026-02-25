# 🐰 差旅兔 APK 构建指南

## 📱 三种构建方式

| 方式 | 难度 | 时间 | 适合场景 |
|-----|------|------|---------|
| **EAS Cloud** | ⭐ 简单 | 10-20分钟 | 快速测试、无Android环境 |
| **本地构建** | ⭐⭐⭐ 复杂 | 20-40分钟 | 需要完全控制构建过程 |
| **Docker构建** | ⭐⭐ 中等 | 30-60分钟 | CI/CD自动化 |

---

## 方式一：EAS Cloud构建（推荐）

### 优势
- 无需安装Android Studio
- 无需配置Android SDK
- 云端构建，不占用本地资源
- 自动签名

### 步骤

#### 1. 准备工作
```bash
# 确保在client目录
cd client

# 安装EAS CLI（如果未安装）
npm install -g eas-cli
```

#### 2. 注册/登录Expo账户
- 访问 https://expo.dev/signup 免费注册
- 或使用命令登录：
```bash
eas login
```

#### 3. 配置项目（首次需要）
```bash
eas build:configure
# 选择平台: Android
# 选择构建类型: APK
```

#### 4. 构建APK
```bash
# 预览版（适合测试）
eas build -p android --profile preview

# 生产版（用于应用商店）
eas build -p android --profile production
```

#### 5. 下载APK
- 构建完成后会提供下载链接
- 或在 https://expo.dev/builds 查看

### Windows快速脚本
双击运行: `scripts/build-apk-eas.bat`

---

## 方式二：本地Android Studio构建

### 前提条件
- Windows 10/11, macOS, 或 Linux
- 8GB+ RAM
- 20GB+ 磁盘空间

### 步骤

#### 1. 安装Android Studio
- 下载: https://developer.android.com/studio
- 安装时选择:
  - ✅ Android SDK
  - ✅ Android SDK Platform
  - ✅ Android Virtual Device (可选)

#### 2. 配置环境变量
```batch
# Windows系统属性 -> 环境变量

# 添加系统变量
ANDROID_HOME = C:\Users\你的用户名\AppData\Local\Android\Sdk

# 添加Path
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
```

#### 3. 安装JDK 17
- 下载: https://www.oracle.com/java/technologies/downloads/
- 配置JAVA_HOME环境变量

#### 4. 构建APK
```bash
cd client

# 运行构建脚本
..\scripts\build-apk-local.bat
```

或手动执行:
```bash
# 安装依赖
npm install

# 生成Android项目
npx expo prebuild -p android

# 进入Android目录
cd android

# 构建Release APK
./gradlew assembleRelease
```

#### 5. 获取APK
```
android/app/build/outputs/apk/release/app-release.apk
```

---

## 方式三：Docker构建

### 步骤

#### 1. 创建Dockerfile
```dockerfile
FROM reactnativecommunity/react-native-android

WORKDIR /app

# 复制项目文件
COPY package*.json ./
RUN npm install

COPY . .

# 生成Android项目并构建
RUN npx expo prebuild -p android
RUN cd android && ./gradlew assembleRelease

# 输出APK
VOLUME ["/app/android/app/build/outputs/apk/release"]
```

#### 2. 构建Docker镜像
```bash
docker build -t travel-expense-builder .
```

#### 3. 运行构建
```bash
docker run --rm -v $(pwd)/output:/app/android/app/build/outputs/apk/release travel-expense-builder
```

---

## 🔐 签名配置

### EAS托管签名（推荐）
EAS会自动管理签名密钥，无需手动配置。

### 本地签名密钥
如果需要在本地构建时使用自己的签名：

```bash
# 生成密钥（只需执行一次）
keytool -genkey -v \
  -keystore travel-expense-keystore.jks \
  -alias travel-expense \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

# 密钥信息:
# - 别名: travel-expense
# - 密码: TravelExpense2024!
# - 有效期: 10000天
```

⚠️ **重要**: 务必备份 `travel-expense-keystore.jks` 文件！丢失后将无法更新应用。

---

## 🚀 快速开始

### 最简单的方式（Windows）
1. 双击 `scripts/build-apk-eas.bat`
2. 按提示登录Expo账户
3. 选择构建类型
4. 等待构建完成，下载APK

### 命令行方式
```bash
cd client
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

---

## ❓ 常见问题

### Q: EAS构建需要付费吗？
**A**: EAS有免费额度，每月足够构建多次。如需更多额度，需付费升级。

### Q: 构建失败怎么办？
**A**: 
1. 检查 `app.config.ts` 配置是否正确
2. 检查图标尺寸是否符合要求
3. 查看EAS构建日志: https://expo.dev/builds

### Q: 如何更新已发布的应用？
**A**: 
1. 修改版本号（`app.config.ts`）
2. 使用相同签名密钥重新构建
3. 上传新版本到应用商店

### Q: APK和AAB有什么区别？
**A**: 
- **APK**: 可直接安装到设备，适合测试
- **AAB**: Google Play要求的格式，支持动态分发

---

## 📦 输出文件

构建完成后，你会获得：

| 文件 | 用途 | 大小 |
|-----|------|------|
| `app-release.apk` | 测试安装 | ~50MB |
| `app-release.aab` | 应用商店 | ~40MB |

---

## 🎯 下一步

1. **安装测试**: 将APK安装到Android设备
2. **功能测试**: 验证所有功能正常工作
3. **发布应用**: 上传到应用商店

需要帮助？查看完整文档：
- [详细构建指南](BUILD_GUIDE.md)
- [生产检查清单](PRODUCTION_CHECKLIST.md)
- [部署指南](DEPLOYMENT.md)

---

**差旅兔 © 2024 - 让差旅报销更简单 🐰**

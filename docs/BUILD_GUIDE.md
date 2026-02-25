# 差旅兔 - Android APK构建指南

## 📋 目录
1. [准备工作](#准备工作)
2. [图标配置](#图标配置)
3. [环境配置](#环境配置)
4. [签名密钥](#签名密钥)
5. [构建APK](#构建apk)
6. [发布到应用商店](#发布到应用商店)

---

## 准备工作

### 系统要求
- Node.js 18+ 
- npm 9+ 或 pnpm 8+
- Windows 10/11, macOS, 或 Linux
- 4GB+ 可用内存
- 10GB+ 磁盘空间

### 安装依赖
```bash
cd client
npm install
```

---

## 图标配置

### ✅ 图标检查清单
| 图标文件 | 尺寸 | 用途 | 状态 |
|---------|------|------|------|
| `app-icon.png` | 1024x1024 | 应用图标 | ✅ 已配置 |
| `adaptive-icon.png` | 432x432 | Android自适应图标前景 | ✅ 已配置 |
| `splash-icon.png` | 1242x1242 | 启动屏图标 | ✅ 已配置 |
| `favicon.png` | 48x48 | Web图标 | ✅ 已配置 |

### 图标规范
- **格式**: PNG (透明背景)
- **颜色**: 蓝绿渐变主题 (#4F46E5 → #0EA5E9)
- **设计**: 可爱兔子形象 + 票据/行李箱元素
- **圆角**: 图标会自动应用圆角遮罩

---

## 环境配置

### 开发环境 (`.env`)
```env
EXPO_PUBLIC_BACKEND_BASE_URL=http://localhost:9091
EXPO_PUBLIC_APP_NAME=差旅兔
EXPO_PUBLIC_APP_VERSION=1.0.0
```

### 生产环境 (`.env.production`)
```env
# ⚠️ 重要：构建前请修改为你的实际后端地址
EXPO_PUBLIC_BACKEND_BASE_URL=https://your-production-api.com
EXPO_PUBLIC_APP_NAME=差旅兔
EXPO_PUBLIC_APP_VERSION=1.0.0
```

### 配置EAS构建环境
编辑 `eas.json`：
```json
{
  "build": {
    "production": {
      "env": {
        "EXPO_PUBLIC_BACKEND_BASE_URL": "https://your-production-api.com"
      }
    }
  }
}
```

---

## 签名密钥

### 方式一：使用EAS托管密钥（推荐）

EAS会自动管理签名密钥，无需手动配置：

```bash
# 登录EAS
eas login

# 配置项目
eas build:configure

# EAS会自动生成并安全存储签名密钥
```

### 方式二：生成本地签名密钥

#### 1. 运行生成脚本
```bash
# Windows (Git Bash)
bash client/scripts/generate-keystore.sh

# macOS / Linux
chmod +x client/scripts/generate-keystore.sh
./client/scripts/generate-keystore.sh
```

#### 2. 手动生成（Windows CMD）
```cmd
keytool -genkey -v ^
  -keystore travel-expense-keystore.jks ^
  -alias travel-expense ^
  -keyalg RSA ^
  -keysize 2048 ^
  -validity 10000
```

#### 3. 密钥信息
| 属性 | 值 |
|------|-----|
| 密钥库文件 | `travel-expense-keystore.jks` |
| 密钥别名 | `travel-expense` |
| 密钥库密码 | `TravelExpense2024!` |
| 密钥密码 | `TravelExpense2024!` |
| 有效期 | 10000天 (约27年) |

#### ⚠️ 重要安全提示
- **备份密钥库文件**：将 `travel-expense-keystore.jks` 备份到安全位置
- **保存密码**：丢失密码将无法更新应用
- **不要提交到Git**：密钥库文件已添加到 `.gitignore`

#### 4. 配置Gradle使用本地密钥
编辑 `client/android/app/build.gradle`：
```gradle
android {
    signingConfigs {
        release {
            storeFile file(MYAPP_UPLOAD_STORE_FILE)
            storePassword MYAPP_UPLOAD_STORE_PASSWORD
            keyAlias MYAPP_UPLOAD_KEY_ALIAS
            keyPassword MYAPP_UPLOAD_KEY_PASSWORD
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

---

## 构建APK

### 方式一：EAS Cloud构建（推荐）

#### 1. 安装EAS CLI
```bash
npm install -g eas-cli
```

#### 2. 登录Expo账户
```bash
eas login
```

#### 3. 构建APK（预览版）
```bash
cd client
eas build -p android --profile preview
```

#### 4. 构建AAB（生产版，用于Google Play）
```bash
cd client
eas build -p android --profile production
```

#### 5. 等待构建完成
- 构建完成后会提供下载链接
- APK文件可以直接安装到Android设备
- AAB文件用于上传到Google Play商店

### 方式二：本地构建

#### 1. 生成原生项目
```bash
cd client
npx expo prebuild -p android
```

#### 2. 配置签名密钥
将 `travel-expense-keystore.jks` 复制到 `client/android/app/`

#### 3. 构建Release APK
```bash
cd client/android
./gradlew assembleRelease
```

#### 4. 获取APK文件
```
client/android/app/build/outputs/apk/release/app-release.apk
```

---

## 发布到应用商店

### 准备工作
1. 注册 [Google Play开发者账户](https://play.google.com/console) ($25一次性费用)
2. 准备应用截图（手机、平板各5张）
3. 准备应用描述、隐私政策链接

### 使用EAS Submit发布

#### 1. 配置服务账号
1. 在 Google Play Console → 设置 → API访问 创建服务账号
2. 下载JSON密钥文件
3. 配置 `eas.json`：
```json
{
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "production"
      }
    }
  }
}
```

#### 2. 提交到Google Play
```bash
eas submit -p android --profile production
```

### 手动上传
1. 下载AAB文件
2. 登录 [Google Play Console](https://play.google.com/console)
3. 创建新应用 → 填写应用信息
4. 上传AAB文件
5. 填写商店列表信息
6. 提交审核

---

## 常见问题

### Q: 构建失败，提示图标错误
**A**: 确保图标尺寸正确：
- `app-icon.png`: 1024x1024
- `adaptive-icon.png`: 432x432
- `splash-icon.png`: 1242x1242

### Q: EAS构建超时
**A**: EAS免费额度有构建时间限制，建议：
- 升级EAS付费计划
- 或使用本地构建

### Q: 应用安装后无法联网
**A**: 检查 `android/app/src/main/AndroidManifest.xml` 是否包含网络权限：
```xml
<uses-permission android:name="android.permission.INTERNET" />
```

### Q: 如何更新已发布的应用
**A**: 
1. 增加版本号（`app.config.ts` 中的 `version`）
2. 使用相同的签名密钥重新构建
3. 上传新版本到Google Play

---

## 联系支持

如有问题，请联系开发团队。

---

**差旅兔 © 2024 - 让差旅报销更简单**

# Windows Expo Android 构建问题排查指南

## 当前状态
- ✅ Node.js: v22.16.0
- ✅ npx: 10.9.2
- ❌ Gradle 构建失败: `Process 'command 'cmd'' finished with non-zero exit value 1`

## 问题定位

错误发生在 `android/settings.gradle` 第 3 行，通常是 autolinking 脚本执行失败。

## 修复步骤

### 步骤 1: 检查 settings.gradle 文件内容

用文本编辑器打开 `C:\Users\DanielX\Desktop\build-output\client\android\settings.gradle`，检查第 3 行附近的内容。

正常的 settings.gradle 应该是这样的：

```gradle
rootProject.name = 'myapp'

apply from: new File(["node", "--print", "require.resolve('expo/package.json')"].execute(null, rootDir).text.trim(), "../scripts/autolinking.gradle")
useExpoModules()

include ':app'
```

### 步骤 2: 修复 "cmd" 执行问题

在第 3 行前添加以下代码来调试：

```gradle
// 在 rootProject.name 之后添加
println "Node path: ${'node --print require.resolve(\"expo/package.json\")'.execute().text}"
```

### 步骤 3: 清理 Gradle 缓存

在 PowerShell 中执行：

```powershell
# 进入项目目录
cd C:\Users\DanielX\Desktop\build-output\client\android

# 停止 Gradle daemon
.\gradlew --stop

# 删除缓存文件夹
Remove-Item -Recurse -Force .gradle
Remove-Item -Recurse -Force build
Remove-Item -Recurse -Force app\build

# 回到项目根目录重新构建
cd ..
npx expo run:android
```

### 步骤 4: 如果仍然失败，尝试预构建方案

如果本地构建持续失败，建议使用 Expo 的预构建方案：

```powershell
# 1. 生成原生项目
cd C:\Users\DanielX\Desktop\build-output\client
npx expo prebuild -p android --clean

# 2. 使用 Expo Development Build（推荐）
npx expo install expo-dev-client
npx expo run:android --no-install
```

### 步骤 5: 使用 EAS 云端构建（最简单方案）

完全绕过本地构建问题：

```powershell
# 1. 安装 EAS CLI
npm install -g eas-cli

# 2. 登录 Expo 账号
eas login

# 3. 配置项目
cd C:\Users\DanielX\Desktop\build-output\client
eas build:configure

# 4. 构建 Android APK（云端）
eas build -p android --profile preview
```

## 常见问题

### Q: 为什么 cmd 命令会失败？
A: 可能原因：
1. Node.js 路径包含空格
2. autolinking.gradle 文件不存在或损坏
3. 换行符格式问题（CRLF vs LF）

### Q: 最快的解决方案是什么？
A: 使用 `eas build -p android --profile preview`，完全不需要本地 Android 环境。

## 需要我帮你做什么？

请告诉我：
1. 你的 `settings.gradle` 文件第 3 行的具体内容是什么？
2. 你能否使用 EAS 云端构建？（需要 Expo 账号）
3. 还是必须使用本地 Android Studio 构建？

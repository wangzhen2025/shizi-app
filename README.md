# 识字识数（Shizi）

给小朋友用的识字 + 识数小应用。**完全离线、无广告、无联网、永久可用。**

- 认字：100 个常用汉字，拼音 + 组词 + 例句，可语音朗读，记录学习进度
- 认数：10 → 100，数字 + 中文读法 + 对应数量的圆点
- 练习：数一数、比大小两种题型

## 安装

从 [Releases](../../releases) 下载 APK 传到手机，点开安装即可。
安卓 5.0（API 21）及以上，不需要开发者模式、不需要 root。

网页版：直接用浏览器打开 [`web/index.html`](web/index.html)。

## 仓库结构

```
web/index.html              网页版源码（也是 APK 里 assets 的内容来源）
android/                    Android 外壳工程
  AndroidManifest.xml       应用清单（包名 com.self.shizi）
  src/com/self/shizi/       MainActivity.java（WebView 外壳）
  res/mipmap-*/             应用图标（5 个尺寸）
scripts/make_icon.py        用 Python 生成图标
scripts/build.ps1           打包脚本（需自备 JDK + Android SDK）
tests/test.js               自动化测试（Node 运行，27 项）
docs/preview.png            界面截图
releases/                   已编译的 APK（按版本号命名）
```

## 版本

| 版本 | versionCode | 说明 |
|---|---|---|
| v1.0 | 1 | 首个版本 |
| v1.2 | 3 | 升级流程验证版 |

> 安卓靠 `versionCode` 判断是否升级，每次发新版必须比上一版大。

## 自己重新打包

需要 JDK 17 + Android SDK（platform-34、build-tools 34.0.0）。

```powershell
# 1. 设置工具链路径
$env:JAVA_HOME = "D:\android-sdk-build\jdk-17.0.21.1+2"
$env:ANDROID_HOME = "D:\android-sdk-build\sdk"

# 2. 运行打包脚本（脚本会从环境变量读取签名信息）
$env:KS_PATH = "D:\path\to\mykey.jks"
$env:KS_PASS = "你的密钥库密码"
$env:KEY_PASS = "你的私钥密码"
powershell -File scripts\build.ps1
```

> **签名密钥 `*.jks` 不在仓库里，也不会被提交**（见 `.gitignore`）。
> 换密钥后无法覆盖安装旧版本，请务必自行备份。

## 测试

```bash
node tests/test.js
```

## 许可

仅供学习自用。

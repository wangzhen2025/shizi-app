# ============================================================
#  识字识数 —— 打包脚本
#  用法：
#    1. 设置好 JDK / Android SDK 路径（见 README）
#    2. 设置签名环境变量 KS_PATH / KS_PASS / KEY_PASS
#    3. 改下面的 VERSION_CODE / VERSION_NAME
#    4. powershell -File scripts\build.ps1
# ============================================================

$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"

# ============ 每次发新版只改这两行 ============
$VERSION_CODE = "3"      # 必须比上一版大
$VERSION_NAME = "1.2"
# ==============================================

# 工具链路径：默认从环境变量读，找不到就用 README 里的示例路径
$JDK      = if ($env:JAVA_HOME)   { $env:JAVA_HOME }   else { "D:\android-sdk-build\jdk-17.0.21.1+2" }
$SDK      = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { "D:\android-sdk-build\sdk" }
$BT       = "$SDK\build-tools\34.0.0"
$PLATFORM = "$SDK\platforms\android-34\android.jar"

# 仓库内路径（相对本脚本所在目录）
$REPO  = Split-Path -Parent $PSScriptRoot
$APP   = "$REPO\android"
$SRC   = "$REPO\web\index.html"
$OUT   = "$REPO\out"
$DEST  = "$REPO\releases"

# 签名信息：从环境变量读，绝不写死在仓库里
$KS      = $env:KS_PATH
$KS_PASS = $env:KS_PASS
$KEY_PASS = if ($env:KEY_PASS) { $env:KEY_PASS } else { $KS_PASS }

if (-not $KS -or -not (Test-Path $KS)) {
  Write-Output "ERROR: 请设置环境变量 KS_PATH 指向你的 .jks 密钥库"
  exit 1
}
if (-not $KS_PASS) {
  Write-Output "ERROR: 请设置环境变量 KS_PASS（密钥库密码）"
  exit 1
}

$env:JAVA_HOME = $JDK
$env:ANDROID_HOME = $SDK
$env:Path = "$JDK\bin;$env:Path"

function Step($n) { Write-Output ""; Write-Output "===== $n =====" }

Step "0. clean"
if (Test-Path $OUT) { Remove-Item $OUT -Recurse -Force }
New-Item -ItemType Directory -Force -Path "$OUT\compiled","$OUT\classes","$APP\assets" | Out-Null

Step "1. copy html"
Copy-Item $SRC "$APP\assets\index.html" -Force

Step "2. aapt2 compile"
& "$BT\aapt2.exe" compile --dir "$APP\res" -o "$OUT\compiled"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Step "3. aapt2 link (versionCode=$VERSION_CODE versionName=$VERSION_NAME)"
$flats = @(Get-ChildItem "$OUT\compiled" -Filter *.flat | ForEach-Object { $_.FullName })
$linkArgs = @(
  "link",
  "-o", "$OUT\base.apk",
  "-I", $PLATFORM,
  "--manifest", "$APP\AndroidManifest.xml",
  "--java", "$OUT\gen",
  "--min-sdk-version", "21",
  "--target-sdk-version", "34",
  "--version-code", $VERSION_CODE,
  "--version-name", $VERSION_NAME,
  "-A", "$APP\assets"
) + $flats
& "$BT\aapt2.exe" @linkArgs
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Step "4. javac"
$javaSrcs = @(Get-ChildItem "$OUT\gen" -Recurse -Filter *.java | ForEach-Object { $_.FullName })
$javaSrcs += "$APP\src\com\self\shizi\MainActivity.java"
$javacArgs = @(
  "-encoding", "UTF-8",
  "-source", "8", "-target", "8",
  "-nowarn", "-Xlint:none",
  "-bootclasspath", $PLATFORM,
  "-classpath", $PLATFORM,
  "-d", "$OUT\classes"
) + $javaSrcs
$javacLog = & "$JDK\bin\javac.exe" @javacArgs 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) { Write-Output $javacLog; throw "javac failed" }

Step "5. d8"
$classes = @(Get-ChildItem "$OUT\classes" -Recurse -Filter *.class | ForEach-Object { $_.FullName })
$d8Args = @(
  "-Xmx1024M",
  "-cp", "$BT\lib\d8.jar",
  "com.android.tools.r8.D8",
  "--lib", $PLATFORM,
  "--min-api", "21",
  "--output", $OUT
) + $classes
& "$JDK\bin\java.exe" @d8Args
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Step "6. package"
Copy-Item "$OUT\base.apk" "$OUT\unsigned.apk" -Force
& "$JDK\bin\jar.exe" uf "$OUT\unsigned.apk" -C "$OUT" classes.dex
if ($LASTEXITCODE -ne 0) { throw "jar failed" }

Step "7. zipalign"
& "$BT\zipalign.exe" -f -p 4 "$OUT\unsigned.apk" "$OUT\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Step "8. sign"
# apksigner.bat 用 cmd 调用，PowerShell 直接调 .bat 会静默失败
$signCmd = "`"$BT\apksigner.bat`" sign --ks `"$KS`" --ks-key-alias shizi --ks-pass pass:$KS_PASS --key-pass pass:$KEY_PASS --out `"$OUT\shizi.apk`" `"$OUT\aligned.apk`""
cmd /c $signCmd
if (-not (Test-Path "$OUT\shizi.apk")) { throw "apksigner failed" }

Step "9. verify"
$verifyLog = cmd /c "`"$BT\apksigner.bat`" verify --verbose `"$OUT\shizi.apk`"" 2>&1 | Out-String
if ($verifyLog -notmatch "Verifies") { Write-Output $verifyLog; throw "verify failed" }

Step "10. copy out"
Copy-Item "$OUT\shizi.apk" "$DEST\识字识数_v$VERSION_NAME.apk" -Force
Write-Output "BUILD_OK"

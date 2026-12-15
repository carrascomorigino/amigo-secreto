$ErrorActionPreference = "Stop"
$S = "$env:LOCALAPPDATA\Android\Sdk"; $BT = "$S\build-tools\35.0.0"; $JAR = "$S\platforms\android-34\android.jar"
Set-Location "$PSScriptRoot\android"
Remove-Item out, gen, assets -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory out, gen, assets, out\cls | Out-Null
Copy-Item ..\index.html assets\index.html
& "$BT\aapt2.exe" compile --dir res -o out\res.zip
& "$BT\aapt2.exe" link -o out\base.apk -I $JAR --manifest AndroidManifest.xml -A assets out\res.zip --java gen --min-sdk-version 21 --target-sdk-version 34
javac -source 8 -target 8 -cp $JAR -d out\cls src\app\amigo\Main.java
$cls = Get-ChildItem out\cls -Recurse -Filter *.class | ForEach-Object FullName
& "$BT\d8.bat" --release --min-api 21 --lib $JAR --output out @cls
Set-Location out
Copy-Item base.apk unsigned.zip
jar uf unsigned.zip classes.dex
& "$BT\zipalign.exe" -f -p 4 unsigned.zip aligned.apk
$ks = "..\..\ks.jks"
if (-not (Test-Path $ks)) { keytool -genkeypair -keystore $ks -storepass amigo123 -keypass amigo123 -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Amigo Secreto" }
& "$BT\apksigner.bat" sign --ks $ks --ks-pass pass:amigo123 --key-pass pass:amigo123 --out ..\..\amigo-secreto.apk aligned.apk

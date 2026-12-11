#!/usr/bin/env bash
# Run from the repository root with one Android emulator attached.
set -eu
umask 077
sdk=${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK with platform and build tools 35}
b="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
adb="$sdk/platform-tools/adb"
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
mkdir -p "$t/assets" "$t/classes" "$t/dex"
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -subj /CN=ChamberQA -days 2 -keyout "$t/test.pem" -out "$t/test.crt" >/dev/null 2>&1
openssl x509 -in "$t/test.crt" -outform DER -out "$t/assets/approval.cer"
openssl pkcs12 -export -inkey "$t/test.pem" -in "$t/test.crt" -name chamber-owner -out "$t/assets/test-owner.p12" -passout pass: -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1
cat > "$t/AndroidManifest.xml" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.trainingchamber.qa"><uses-sdk android:minSdkVersion="29" android:targetSdkVersion="35"/><application android:label="Chamber QA"/><instrumentation android:name="com.trainingchamber.app.ApprovalChecks" android:targetPackage="com.trainingchamber.qa"/></manifest>
XML
"$b/aapt2" link -I "$platform" --manifest "$t/AndroidManifest.xml" -A "$t/assets" -o "$t/base.apk"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -classpath "$platform" -d "$t/classes" android/src/com/trainingchamber/app/DeviceApproval.java tests/android/ApprovalChecks.java
java -cp "$b/lib/d8.jar" com.android.tools.r8.D8 --lib "$platform" --min-api 29 --output "$t/dex" "$t"/classes/com/trainingchamber/app/*.class
python -c 'from zipfile import ZipFile; from pathlib import Path; import sys; t=Path(sys.argv[1]); z=ZipFile(t/"base.apk","a"); z.write(t/"dex/classes.dex","classes.dex"); z.close()' "$t"
"$b/zipalign" -f 4 "$t/base.apk" "$t/aligned.apk"
keytool -genkeypair -alias qa -keystore "$t/signing.p12" -storepass test-only -keyalg RSA -keysize 2048 -validity 2 -dname CN=ChamberQA
java -jar "$b/lib/apksigner.jar" sign --ks "$t/signing.p12" --ks-pass pass:test-only --out "$t/qa.apk" "$t/aligned.apk"
# This is a separate test package with a disposable authority.
"$adb" shell getprop ro.kernel.qemu | tr -d '\r' | rg -qx '1'
"$adb" uninstall com.trainingchamber.qa >/dev/null 2>&1 || true
"$adb" install --no-incremental "$t/qa.apk"
result=$("$adb" shell am instrument -w com.trainingchamber.qa/com.trainingchamber.app.ApprovalChecks)
echo "$result"
[[ "$result" == *"checks=PASS"* ]]

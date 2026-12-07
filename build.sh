#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_SDK_TMP:-/tmp/vibe-sdk}"
bt="$sdk/android-15"
plat="$sdk/android-35/android.jar"
mkdir -p out/classes out/dex
"$bt/aapt2" compile --dir res -o out/resources.zip
"$bt/aapt2" link -I "$plat" --manifest AndroidManifest.xml -A assets -o out/base.apk out/resources.zip
java -jar "$sdk/ecj.jar" -8 -proc:none -bootclasspath "$plat" -d out/classes $(find src -name "*.java")
"$bt/d8" --release --min-api 24 --lib "$plat" --output out/dex $(find out/classes -name '*.class')
( cd out/dex && zip -q -0 ../base.apk classes.dex )
"$bt/zipalign" -f -p 4 out/base.apk out/aligned.apk
version=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
test -n "$version"
key="${VIBECODER_KEYSTORE:-.signing/vibe-sign.p12}"
test -f "$key"
: "${VIBECODER_KEYSTORE_PASS:?Set the local signing key password}"
export VIBECODER_KEYSTORE_PASS
apk="out/Vibecoder-$version.apk"
"$bt/apksigner" sign --ks "$key" --ks-pass env:VIBECODER_KEYSTORE_PASS --out "$apk" out/aligned.apk
"$bt/apksigner" verify --verbose "$apk"
"$bt/aapt2" dump badging "$apk" | sed -n '1,15p'

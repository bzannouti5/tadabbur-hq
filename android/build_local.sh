#!/bin/bash
set -e
BT=/tmp/sdk/bt/android-14
AJ=/tmp/sdk/pf/android-34/android.jar
SRC=/tmp/hqwrap/android/app/src/main
B=/tmp/hqbuild
rm -rf $B
mkdir -p $B/gen $B/classes $B/dex
cd $B

# aapt2 needs the package attribute; AGP supplies it from namespace, raw aapt2 does not.
sed 's|<manifest xmlns:android="http://schemas.android.com/apk/res/android">|<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="ma.tadabbur.hq">|' \
  $SRC/AndroidManifest.xml > $B/AndroidManifest.xml
head -3 $B/AndroidManifest.xml

echo "== aapt2 compile"
$BT/aapt2 compile --dir $SRC/res -o $B/res.zip

echo "== aapt2 link"
$BT/aapt2 link -o $B/base.apk -I $AJ --manifest $B/AndroidManifest.xml -R $B/res.zip \
  --java $B/gen --min-sdk-version 23 --target-sdk-version 34 \
  --version-code 5 --version-name 1.4 --auto-add-overlay
find $B/gen -name "*.java"

echo "== javac"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $AJ -d $B/classes \
  $(find $B/gen -name "*.java") $SRC/java/ma/tadabbur/hq/MainActivity.java
find $B/classes -name "*.class"

echo "== d8"
$BT/d8 --lib $AJ --min-api 23 --output $B/dex $(find $B/classes -name "*.class")
ls -la $B/dex

echo "== add dex to apk"
cp $B/base.apk $B/unsigned.apk
zip -qj $B/unsigned.apk $B/dex/classes.dex

echo "== align + sign"
$BT/zipalign -f -p 4 $B/unsigned.apk $B/aligned.apk
# keep the same signing key across builds so assetlinks and in-place updates stay valid
if [ -f /tmp/hq/debug-v1.1.keystore ]; then
  cp /tmp/hq/debug-v1.1.keystore $B/debug.keystore
  echo "using existing keystore"
else
  keytool -genkeypair -keystore $B/debug.keystore -storepass android -keypass android \
    -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" \
    -keyalg RSA -keysize 2048 -validity 10000 2>&1 | tail -1 || true
  cp $B/debug.keystore /tmp/hq/debug-v1.1.keystore
fi
$BT/apksigner sign --ks $B/debug.keystore --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias androiddebugkey --out /tmp/tadabbur-hq-1.4.apk $B/aligned.apk

ls -la /tmp/tadabbur-hq-1.4.apk
echo "== verify"
$BT/apksigner verify --print-certs /tmp/tadabbur-hq-1.4.apk | head -6
$BT/aapt2 dump badging /tmp/tadabbur-hq-1.4.apk 2>/dev/null | head -4

#!/usr/bin/env bash
# Builds Daylog.app for Apple and Intel Macs, and a .dmg. Needs only Apple's command line tools. Usage: desktop/mac/build.sh [out folder]
set -euo pipefail
cd "$(dirname "$0")"; OUT="${1:-../../../builds/mac}"; V=1.0.0; mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"; APP="$OUT/Daylog.app"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
for a in arm64 x86_64; do swiftc -O -swift-version 5 -target $a-apple-macos13.0 -o "$T/$a" Daylog.swift & done; wait
lipo -create "$T/arm64" "$T/x86_64" -output "$APP/Contents/MacOS/Daylog"
cp ../bridge.js "$APP/Contents/Resources/"
# Google sign-in: id and key of the "Daylog desktop" client, never in the repo. Without the file the program is built without sign-in.
G="${GOOGLE_CLIENT:-$HOME/.config/daylog/google-desktop-client.json}"; if [ -f "$G" ]; then cp "$G" "$APP/Contents/Resources/google.json"; chmod 644 "$APP/Contents/Resources/google.json"; else echo "no Google client file: built without Drive sign-in"; fi
mkdir "$T/i.iconset"; for s in 16 32 128 256 512; do sips -z $s $s ../../icons/icon-512.png --out "$T/i.iconset/icon_${s}x$s.png" >/dev/null; d=$((s*2)); [ $d -le 512 ] && sips -z $d $d ../../icons/icon-512.png --out "$T/i.iconset/icon_${s}x$s@2x.png" >/dev/null; done; iconutil -c icns "$T/i.iconset" -o "$APP/Contents/Resources/Daylog.icns"
cat > "$APP/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleName</key><string>Daylog</string><key>CFBundleDisplayName</key><string>Daylog</string><key>CFBundleIdentifier</key><string>io.github.kishore2494.daylog</string><key>CFBundleExecutable</key><string>Daylog</string>
<key>CFBundleIconFile</key><string>Daylog</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>$V</string><key>CFBundleVersion</key><string>$V</string><key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSApplicationCategoryType</key><string>public.app-category.lifestyle</string><key>NSHighResolutionCapable</key><true/>
<key>WKAppBoundDomains</key><array><string>kishore2494.github.io</string></array>
<key>NSMicrophoneUsageDescription</key><string>Daylog records voice notes only when you press record.</string><key>NSCameraUsageDescription</key><string>Daylog takes a photo only when you ask it to.</string>
</dict></plist>
P
codesign --force --options runtime --entitlements entitlements.plist -s "${SIGN:--}" "$APP"
mkdir "$T/d"; cp -R "$APP" "$T/d/"; ln -s /Applications "$T/d/Applications"; hdiutil create -quiet -ov -volname Daylog -srcfolder "$T/d" -format UDZO "$OUT/Daylog-$V.dmg"; du -h "$OUT/Daylog-$V.dmg"

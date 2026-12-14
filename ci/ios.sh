#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/hop-city.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
xcodebuild -project ios/App/App.xcodeproj \
    -scheme App -configuration Release \
    -destination 'generic/platform=iOS' -sdk iphoneos \
    -derivedDataPath "$work/DerivedData" \
    CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
    ARCHS=arm64 ONLY_ACTIVE_ARCH=NO \
    CURRENT_PROJECT_VERSION="${GITHUB_RUN_NUMBER:-1}" \
    build
app="$work/DerivedData/Build/Products/Release-iphoneos/App.app"
plutil -lint "$app/Info.plist"
xcrun lipo "$app/App" -verify_arch arm64
mkdir -p "$work/Payload" out
ditto "$app" "$work/Payload/App.app"
(cd "$work" && COPYFILE_DISABLE=1 zip -q -r -y -1 HopCity-unsigned.ipa Payload)
python3 ci/check.py "$work/HopCity-unsigned.ipa"
mv "$work/HopCity-unsigned.ipa" out/
shasum -a 256 out/HopCity-unsigned.ipa | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"

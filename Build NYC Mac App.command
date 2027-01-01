#!/bin/zsh
set -eu

project_dir=${0:A:h}
destination=${1:-"$project_dir/Builds"}
app_name="NYC Free Roam.app"
stage=$(/usr/bin/mktemp -d)
install_stage=""
trap '/bin/rm -rf "$stage"; if [[ -n "$install_stage" ]]; then /bin/rm -rf "$install_stage"; fi' EXIT
app="$stage/$app_name"

/bin/mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$destination"
/usr/bin/ditto --norsrc --noextattr "$project_dir/game" "$app/Contents/Resources/game"
/bin/cp "$project_dir/server/nyc-app.icns" "$app/Contents/Resources/NYCFreeRoam.icns"
/usr/bin/swiftc -module-cache-path "$stage/modules" -target "$(/usr/bin/uname -m)-apple-macos13.0" -O "$project_dir/server/mac-app.swift" -o "$app/Contents/MacOS/NYCFreeRoam"
/bin/cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
 <key>CFBundleDisplayName</key><string>NYC Free Roam</string>
 <key>CFBundleName</key><string>NYC Free Roam</string>
 <key>CFBundleIdentifier</key><string>local.djgames.nyc-free-roam</string>
 <key>CFBundleIconFile</key><string>NYCFreeRoam</string>
 <key>CFBundleExecutable</key><string>NYCFreeRoam</string>
 <key>CFBundlePackageType</key><string>APPL</string>
 <key>CFBundleShortVersionString</key><string>1.0</string>
 <key>CFBundleVersion</key><string>3</string>
 <key>LSMinimumSystemVersion</key><string>13.0</string>
 <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict>
</plist>
PLIST
/usr/bin/plutil -lint "$app/Contents/Info.plist"
/usr/bin/codesign --force --sign - "$app"
install_stage=$(/usr/bin/mktemp -d "$destination/.nyc-build.XXXXXXXX")
/usr/bin/ditto --norsrc --noextattr "$app" "$install_stage/$app_name"
/usr/bin/codesign --verify --deep "$install_stage/$app_name"
if [[ -e "$destination/$app_name" ]]; then
 /bin/mv "$destination/$app_name" "$install_stage/previous.app"
fi
if ! /bin/mv "$install_stage/$app_name" "$destination/$app_name"; then
 if [[ -e "$install_stage/previous.app" ]]; then
  /bin/mv "$install_stage/previous.app" "$destination/$app_name" || {
   printf 'Previous app retained at %s\n' "$install_stage/previous.app" >&2
   install_stage=""
  }
 fi
 exit 1
fi
printf 'Built %s\n' "$destination/$app_name"

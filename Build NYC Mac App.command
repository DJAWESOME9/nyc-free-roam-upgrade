#!/bin/zsh
set -eu

project_dir=${0:A:h}
destination=${1:-"$HOME/Applications"}
app_name="NYC Free Roam.app"
stage=$(/usr/bin/mktemp -d)
trap '/bin/rm -rf "$stage"' EXIT
app="$stage/$app_name"

/bin/mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$destination"
/usr/bin/ditto "$project_dir/game" "$app/Contents/Resources/game"
/bin/cp "$project_dir/server/nyc-app.icns" "$app/Contents/Resources/NYCFreeRoam.icns"
/usr/bin/install -m 755 "$project_dir/server/mac-launcher.py" "$app/Contents/MacOS/NYCFreeRoam"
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
 <key>CFBundleVersion</key><string>1</string>
 <key>LSUIElement</key><true/>
</dict>
</plist>
PLIST
/usr/bin/plutil -lint "$app/Contents/Info.plist"
/usr/bin/ditto "$app" "$destination/$app_name"
printf 'Built %s\n' "$destination/$app_name"

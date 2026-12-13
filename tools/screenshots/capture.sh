#!/usr/bin/env bash
# Usage: capture.sh <ios-udid|android> <lang> <outdir> [screen...]
# Needs: the screenshot build installed and `python3 tools/screenshots/serve.py`,
# and on Android `adb reverse tcp:8765 tcp:8765`.
set -euo pipefail
TARGET=$1 LANG_CODE=$2 OUT=$3; shift 3
ADB=${ADB:-$HOME/Library/Android/sdk/platform-tools/adb}
if [ -n "${ANDROID_SERIAL:-}" ]; then export ANDROID_SERIAL; fi
SERVER=${SCREENSHOT_SERVER:-http://127.0.0.1:8765}
IOS_BUNDLE=org.epimac.avocook
ANDROID_PKG=app.avocook.mobile
CAPTURE_COMMAND=""
SCREENS=("$@")
[ ${#SCREENS[@]} -eq 0 ] && SCREENS=(recipe_list recipe today planning cooking stock shopping seasonal cellar wine)
mkdir -p "$OUT"
within() { local t=$1; shift; perl -e 'alarm shift; exec @ARGV' "$t" "$@"; }

locale_for() { case $1 in fr) echo fr_FR;; en) echo en_US;; de) echo de_DE;; es) echo es_ES;; it) echo it_IT;; da) echo da_DK;; esac; }
url_for() {
  case $1 in
    recipe_list) echo "avocook://shot/Recipes" ;;
    recipe) echo "avocook://shot/RecipeDetail?recipe=pumpkin_soup" ;;
    cooking) echo "avocook://shot/Cooking?recipe=ratatouille" ;;
    planning) echo "avocook://shot/Planning?section=planner" ;;
    today) echo "avocook://shot/Planning?section=today" ;;
    stock) echo "avocook://shot/Kitchen?section=stock" ;;
    shopping) echo "avocook://shot/ShoppingList" ;;
    community) echo "avocook://shot/Community" ;;
    import) echo "avocook://shot/ImportRecipe" ;;
    cellar) echo "avocook://shot/Kitchen?section=cellar" ;;
    wine) echo "avocook://shot/WineDetail?id=demo-chablis" ;;
    seasonal) echo "avocook://shot/Kitchen?section=seasonal" ;;
    *) echo "unknown screen $1" >&2; exit 1 ;;
  esac
}

if [ "$TARGET" = android ]; then
  $ADB shell settings put global sysui_demo_allowed 1
  $ADB shell am broadcast --async -a com.android.systemui.demo -e command enter >/dev/null
  $ADB shell am broadcast --async -a com.android.systemui.demo -e command clock -e hhmm 0941 >/dev/null
  $ADB shell am broadcast --async -a com.android.systemui.demo -e command battery -e level 100 -e plugged false >/dev/null
  $ADB shell am broadcast --async -a com.android.systemui.demo -e command network -e wifi show -e level 4 -e mobile show -e datatype lte -e fully true >/dev/null
  $ADB shell am broadcast --async -a com.android.systemui.demo -e command notifications -e visible false >/dev/null
  launch() { within 20 $ADB shell am start -n $ANDROID_PKG/.MainActivity >/dev/null 2>&1 || true; }
  open_url() { CAPTURE_COMMAND="$(date +%s%N)-$RANDOM"; echo "$CAPTURE_COMMAND $1" > "$(dirname "$0")/.out/nav.txt"; }
  shot() { $ADB exec-out screencap -p > "$1"; }
  reset_app() {
    $ADB shell am force-stop $ANDROID_PKG
    $ADB shell pm clear $ANDROID_PKG >/dev/null
    $ADB shell cmd locale set-app-locales $ANDROID_PKG --locales "$(locale_for $LANG_CODE | tr _ -)"
    $ADB shell pm grant $ANDROID_PKG android.permission.POST_NOTIFICATIONS || true
  }
  stop_app() { $ADB shell am force-stop $ANDROID_PKG; }
else
  UDID=$TARGET
  xcrun simctl status_bar "$UDID" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100
  xcrun simctl ui "$UDID" appearance light
  L=$(locale_for $LANG_CODE)
  launch() { xcrun simctl launch "$UDID" $IOS_BUNDLE -AppleLanguages "($LANG_CODE)" -AppleLocale "$L" >/dev/null; }
  open_url() { CAPTURE_COMMAND="$(date +%s%N)-$RANDOM"; echo "$CAPTURE_COMMAND $1" > "$(dirname "$0")/.out/nav.txt"; }
  shot() { xcrun simctl io "$UDID" screenshot --type=png ${DISPLAY_ID:+--display=$DISPLAY_ID} "$1" >/dev/null 2>&1; }
  reset_app() {
    within 10 xcrun simctl terminate "$UDID" $IOS_BUNDLE 2>/dev/null || true
    local data; data=$(xcrun simctl get_app_container "$UDID" $IOS_BUNDLE data)
    rm -rf "$data/Documents/"* "$data/Library/Application Support/"* "$data/Library/Preferences/"*.plist "$data/Library/Caches/"* 2>/dev/null || true
    xcrun simctl keychain "$UDID" reset 2>/dev/null || true
    xcrun simctl privacy "$UDID" grant notifications $IOS_BUNDLE 2>/dev/null || true
  }
  stop_app() { within 10 xcrun simctl terminate "$UDID" $IOS_BUNDLE 2>/dev/null || true; }
fi

wait_for() {
  local status=$1 screen=${2:-} attempts=0
  while [ "$attempts" -lt 180 ]; do
    local expected=""
    if [ "$status" = screen ]; then expected=$CAPTURE_COMMAND; fi
    if curl --silent --max-time 2 "$SERVER/capture-state" | python3 -c 'import json,sys; v=json.load(sys.stdin); raise SystemExit(0 if v.get("lang")==sys.argv[1] and v.get("status")==sys.argv[2] and (not sys.argv[3] or v.get("screen")==sys.argv[3]) and (not sys.argv[4] or v.get("command")==sys.argv[4]) else 1)' "$LANG_CODE" "$status" "$screen" "$expected" 2>/dev/null; then
      return
    fi
    attempts=$((attempts + 1))
    if [ "$status" = screen ] && [ $((attempts % 16)) -eq 0 ]; then
      # A slow emulator can drop the launch immediately after force-stop.
      launch || true
      open_url "$url"
    fi
    sleep .5
  done
  echo "Timed out waiting for $LANG_CODE $status $screen" >&2
  exit 1
}
waiting() {
  curl --silent --fail --max-time 3 -X POST -H 'Content-Type: application/json' --data "{\"lang\":\"$LANG_CODE\",\"status\":\"waiting\"}" "$SERVER/capture-state" >/dev/null
}

if [ "${SKIP_SEED:-0}" != 1 ]; then
  waiting
  reset_app
  launch
  wait_for ready
  stop_app
  sleep 1
fi
launch
sleep "${LAUNCH_WAIT:-8}"
for screen in "${SCREENS[@]}"; do
  waiting
  url=$(url_for "$screen")
  route=${url#avocook://shot/}
  route=${route%%\?*}
  open_url "$url"
  wait_for screen "$route"
  sleep "${SCREEN_WAIT:-.5}"
  shot "$OUT/$screen.png"
  echo "$OUT/$screen.png"
done
stop_app

#!/bin/bash
# Run on a Mac with Xcode and an installed iPhone simulator after npm run build.
set -euo pipefail
root="$PWD"
dest="$root/test-results/iphone"
mkdir -p "$dest"
tmp=$(mktemp -d)
app="$tmp/BirdReview.app"
mkdir -p "$app"
HOST=127.0.0.1 PORT=4173 node scripts/serve.mjs > "$tmp/server.log" 2>&1 &
server=$!
device=""
cleanup() {
  kill "$server" 2>/dev/null || true
  if [ -n "$device" ]; then
    xcrun simctl shutdown "$device" || true
    xcrun simctl delete "$device" || true
  fi
  rm -rf "$tmp"
}
trap cleanup EXIT
curl --retry 15 --retry-connrefused --retry-delay 1 --fail --silent http://127.0.0.1:4173/ -o /dev/null
kill -0 "$server"
xcodebuild -version
xcrun simctl list devices available --json > "$tmp/devices.json"
python3 - "$tmp/devices.json" "$app/Info.plist" > "$tmp/target" <<'PY'
import json,sys,plistlib
import re
devices=json.load(open(sys.argv[1]))['devices']
options=[(tuple(map(int,re.findall('[0-9]+',runtime))),runtime,d['deviceTypeIdentifier']) for runtime,group in devices.items() if 'iOS-' in runtime for d in group if d.get('deviceTypeIdentifier','').endswith(('iPhone-16-Pro','iPhone-17-Pro','iPhone-15-Pro','iPhone-16','iPhone-17'))]
_,runtime,kind=max(options)
print(kind,runtime)
plistlib.dump(dict(CFBundleIdentifier='org.mybirdyear.review',CFBundleName='BirdReview',CFBundleExecutable='BirdReview',CFBundleVersion='1',CFBundleShortVersionString='1.0',CFBundlePackageType='APPL',MinimumOSVersion='17.0',LSRequiresIPhoneOS=True,UIDeviceFamily=[1],UILaunchScreen={},NSAppTransportSecurity={'NSAllowsLocalNetworking':True}),open(sys.argv[2],'wb'))
PY
read -r kind runtime < "$tmp/target"
echo "$kind $runtime" | tee "$dest/device.txt"
device=$(xcrun simctl create BirdReview "$kind" "$runtime")
xcrun simctl boot "$device"
cp scripts/ios/review.js "$app/"
xcrun --sdk iphonesimulator swiftc -parse-as-library -target "$(uname -m)-apple-ios17.0-simulator" -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" scripts/ios/Review.swift -o "$app/BirdReview"
codesign -s - --force "$app"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
xcrun simctl launch "$device" org.mybirdyear.review
data=$(xcrun simctl get_app_container "$device" org.mybirdyear.review data)
python3 - "$data/Documents/result.json" "$dest" "$device" <<'PY'
import sys,os,time,subprocess,json,base64,hashlib,pathlib,platform,re,struct
path=pathlib.Path(sys.argv[1])
dest=pathlib.Path(sys.argv[2])
device=sys.argv[3]
found={}
# Capture all cards on slower Intel hosts as well as Apple silicon.
deadline=time.monotonic()+(900 if platform.machine() == 'x86_64' else 420)
while time.monotonic()<deadline:
    time.sleep(.2)
    if not path.exists():continue
    info=json.loads(path.read_text())
    if 'error' in info:
        subprocess.run(['xcrun','simctl','io',device,'screenshot',str(dest/'error.png')])
        raise Exception(info['error'])
    if 'done' in info:break
    key=info['key']
    assert re.fullmatch(r'[a-z0-9-]+',key), key
    if key in found:continue
    png=base64.b64decode(info.pop('png').split(',')[1])
    assert png[:8]==b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II',png[16:24]) == (1080,1920), key
    (dest/(key+'.png')).write_bytes(png)
    found[key]=info
    print(key,info['width'],info['height'],flush=True)
    subprocess.run(['xcrun','simctl','io',device,'screenshot',str(dest/(key+'-screen.png'))],check=True)
    (path.parent/'captured').write_text(key)
else:
    subprocess.run(['xcrun','simctl','io',device,'screenshot',str(dest/'timeout.png')])
    raise Exception('No completion signal from the simulator')
(dest/'cards.json').write_text(json.dumps(found,indent=2))
# Different milestones share a type. Require every numbered picture.
numbered=sorted(k for k in found if k[:2].isdigit())
assert [k[:3] for k in numbered] == [f'{i:02d}-' for i in range(1,18)], numbered
assert {'cover','milestone','five','regional-rarity','effort','calendar','favourite'}.issubset(k[3:] for k in numbered)
assert {'field-cover','watercolour-cover','sample-preview'}.issubset(found)
# The editor intentionally repeats the default cover. All deck cards and
# alternate cover styles must be distinct, even if their labels are correct.
seen={}
for key in numbered+['field-cover','watercolour-cover']:
    digest=hashlib.sha256((dest/(key+'.png')).read_bytes()).digest()
    assert digest not in seen, f'Duplicate artwork: {key} repeated {seen.get(digest)}'
    seen[digest]=key
print('Verified 17 distinct cards and two alternate cover styles')
PY

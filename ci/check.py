"""Verify the bundled game in the unsigned iPhone archive."""
import hashlib
import json
import plistlib
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
textures = json.loads((root / 'ci/textures.json').read_text())


def check(read):
    for name in ('index.html', 'game.js', 'pack/geometry.bin', 'pack/ripple.jpg', 'pack/day.jpg', 'pack/night.jpg'):
        if not read(name):
            raise ValueError(f'Empty resource: {name}')
    for name, spec in textures.items():
        if hashlib.sha256(read(name)).hexdigest() != spec['sha256']:
            raise ValueError(f'Invalid texture: {name}')
    print(f'Checked game assets and {len(textures)} HD textures.')


if __name__ == '__main__':
    path = Path(sys.argv[1])
    if path.is_dir():
        check(lambda name: (path / name).read_bytes())
    else:
        with zipfile.ZipFile(path) as ipa:
            app = 'Payload/App.app/'
            info = plistlib.loads(ipa.read(app + 'Info.plist'))
            if info['CFBundleIdentifier'] != 'games.hopcity.skate' or info['DTPlatformName'] != 'iphoneos':
                raise ValueError('Wrong app or wrong target platform')
            if not info.get('NSMotionUsageDescription'):
                raise ValueError('Missing motion description')
            if not ipa.getinfo(app + info['CFBundleExecutable']).file_size:
                raise ValueError('Missing executable')
            check(lambda name: ipa.read(app + 'public/' + name))
            print(info['CFBundleIdentifier'], info['DTSDKName'], info['MinimumOSVersion'])
        size = path.stat().st_size
        print(f'{path.name}: {size / 1e6:.2f} MB')
        if size > 2_000_000_000:
            raise ValueError('IPA exceeds the requested 2 GB limit')

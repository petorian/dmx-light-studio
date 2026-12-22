"""Package the built ATOM S3 Lite firmware and matching manuals for HTTPS hosting."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
from site_seo import finish as finish_site
from build_preview import build_preview

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', default='tmp/installer-site')
args = parser.parse_args()
out = (root / args.output).resolve()
assert out.is_relative_to(root / 'tmp'), 'Generated site must be inside tmp'
assert not out.exists(), 'Choose a new output directory; existing output is never removed'
build = root / '.pio/build/atoms3-lite'
version = re.search(r"^VERSION = '([^']+)'", (root / 'tools/manual_content.py').read_text(encoding='utf-8'), re.M)[1]
assert re.search(rb'(?<![0-9])' + re.escape(version.encode()) + rb'-[a-z][a-z-]+\x00', (build / 'firmware.bin').read_bytes()), 'Firmware/manual version mismatch'
# Decode the actual compiled partition table rather than trusting filenames.
partitions = {}
for offset in range(0, 0xC00, 32):
    record = (build / 'partitions.bin').read_bytes()[offset:offset+32]
    if len(record) < 32 or struct.unpack_from('<H', record)[0] != 0x50AA:
        break
    _, _, _, start, size, label, _ = struct.unpack('<HBBII16sI', record)
    partitions[label.rstrip(b'\0').decode()] = (start, size)
assert partitions['nvs'] == (0x9000, 0x5000)
assert partitions['app0'] == (0x10000, 0x330000)
assert partitions['app1'] == (0x340000, 0x330000)
assert partitions['spiffs'] == (0x670000, 0x180000)
assert (build / 'firmware.bin').stat().st_size <= partitions['app0'][1]
out.mkdir(parents=True)
header=(root / 'installer/_header.html').read_text(encoding='utf-8')
footer=(root / 'installer/_footer.html').read_text(encoding='utf-8')
for source in (root / 'installer').iterdir():
    if source.is_dir() and source.name=='assets':
        shutil.copytree(source,out / source.name)
    if source.is_file() and not source.name.startswith('_'):
        if re.fullmatch(r'google[a-zA-Z0-9]+\.html', source.name):
            assert source.read_text(encoding='utf-8-sig').strip() == 'google-site-verification: '+source.name
            shutil.copyfile(source,out/source.name)
        elif source.suffix=='.html':
            navigation=header.replace(f'data-page="{source.name}"','aria-current="page"')
            navigation=re.sub(r' data-page="[^"]+"','',navigation)
            markup=source.read_text(encoding='utf-8').replace('<!--SITE_HEADER-->',navigation).replace('<!--SITE_FOOTER-->',footer).replace('<!--STAGE_HERO-->',(root/'installer/_hero.html').read_text(encoding='utf-8')).replace('{{VERSION}}',version)
            markup=markup.replace('</head>','<link rel="stylesheet" href="stage.css"></head>')
            (out / source.name).write_text(markup,encoding='utf-8')
        else:shutil.copyfile(source,out / source.name)
(out / 'assets').mkdir(exist_ok=True)
shutil.copyfile(root / 'data/manual-images/overview.jpg',out / 'assets/live-pads.jpg')
shutil.copyfile(root / 'data/manual-images/trigger-countdown.jpg',out / 'assets/trigger-countdown.jpg')
(out / '.nojekyll').touch()
firmware = out / 'firmware' / version
firmware.mkdir(parents=True)
application_name = 'application-' + hashlib.sha256((build / 'firmware.bin').read_bytes()).hexdigest()[:16] + '.bin'
files = {'bootloader.bin': build / 'bootloader.bin', 'partitions.bin': build / 'partitions.bin',
         'boot_app0.bin': root / '.pio-core/packages/framework-arduinoespressif32/tools/partitions/boot_app0.bin',
         application_name: build / 'firmware.bin'}
for name, source in files.items():
    shutil.copyfile(source, firmware / name)
base = {'name': 'DMX Light Studio', 'version': version, 'new_install_improv_wait_time': 0,
        'funding_url': 'https://ko-fi.com/petorian'}
parts = [{'path': f'firmware/{version}/' + name, 'offset': offset} for name, offset in
         [('bootloader.bin', 0), ('partitions.bin', 0x8000), ('boot_app0.bin', 0xE000), (application_name, 0x10000)]]
for route in ('install', 'update'):
    manifest = dict(base)
    manifest['new_install_prompt_erase'] = route == 'update'
    manifest['builds'] = [{'chipFamily': 'ESP32-S3', 'parts': parts if route == 'install' else [parts[-1]]}]
    payload=json.dumps(manifest, indent=2) + '\n'
    (out / f'manifest-{route}-{version}.json').write_text(payload, encoding='utf-8')
    (out / f'manifest-{route}.json').write_text(payload, encoding='utf-8')
    # A browser must never reuse a previous binary when a preview build is
    # rebuilt under the same displayed version. Fingerprint both fetch URLs.
    unique_manifest = f'manifest-{route}-{version}-{application_name[12:-4]}.json'
    (out / unique_manifest).write_text(payload, encoding='utf-8')
    page = out / 'flash.html'
    page.write_text(page.read_text(encoding='utf-8').replace(f'manifest-{route}-{version}.json', unique_manifest), encoding='utf-8')
(out / 'manuals').mkdir()
(out / 'profiles').mkdir()
for name in ('Ayra-Q-Par-6-4CH.json','Ayra-Q-Par-6-7CH.json','Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json'):
    shutil.copyfile(root / 'output/fixtures' / name,out / 'profiles' / name)
for locale, title in [('nl', 'Handleiding-NL'), ('en', 'User-Guide-EN')]:
    for extension, folder in [('pdf', 'pdf'), ('html', 'html')]:
        shutil.copyfile(root / f'output/{folder}/DMX-Light-Studio-{title}-v{version}.{extension}', out / f'manuals/guide-{locale}.{extension}')
# Notices accompany every hosted binary distribution.
license_root = root / 'publication' if (root / 'publication').exists() else root
for name in ('LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
    shutil.copyfile(license_root / name, out / name)
shutil.copytree(license_root / 'third-party-licenses', out / 'third-party-licenses')
hashes = [hashlib.sha256((firmware / name).read_bytes()).hexdigest() + f'  firmware/{version}/' + name for name in sorted(files)]
(out / 'SHA256SUMS.txt').write_text('\n'.join(hashes) + '\n', encoding='utf-8')
build_preview(root,out)
finish_site(out,root,version,parts[-1]['path'])
print(json.dumps({'version': version, 'site': str(out), 'partitions': partitions}, indent=2))

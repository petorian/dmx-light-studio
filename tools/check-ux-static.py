"""Check production main-page references and JavaScript syntax without a device."""
from collections import Counter
from pathlib import Path
import re
import subprocess

root=Path(__file__).resolve().parents[1]
markup=(root/'data/index.html').read_text(encoding='utf-8')
ids=re.findall(r'\bid="([^"]+)"',markup)
assert not [key for key,count in Counter(ids).items() if count>1]
references=set()
dynamic=set()
for name in ['app.js','studio.js','schedule.js','ux.js','pads.js','scene-channels.js','show-files.js','movement.js']:
    source=(root/'data'/name).read_text(encoding='utf-8')
    dynamic.update(re.findall(r'\bid="([\w-]+)"',source))
    dynamic.update(re.findall(r"\['(\w+EditStatus)','apply\w+'\]",source))
    references.update(re.findall(r"\$\('([^']+)'\)",source))
    subprocess.run(['node','--check',str(root/'data'/name)],check=True)
missing=references-set(ids)-dynamic-{f'num{i}' for i in range(4)}
assert not missing,sorted(missing)
for filename in ['shell.js','settings.js','fixtures.js','backup.js','setup.js','system.js','editor-actions.js','task-ux.js','sequences.js','global-colors.js']:
    subprocess.run(['node','--check',str(root/'data'/filename)],check=True)
print('PASS: unique IDs, literal UI references, JavaScript syntax')

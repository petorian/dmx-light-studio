"""Generate ordinary editable example profile data for firmware and host tests."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
# Seed examples are ordinary editable/deletable custom profiles, not reserved profile IDs.
examples=[]
for name in ('ayra-q-par-6-4ch','ayra-q-par-6-7ch'):
    p=json.loads((root/'data/fixtures'/(name+'.json')).read_text(encoding='utf-8'))
    examples.append(dict(manufacturer=p['manufacturer'],model=p['model'],mode=p['mode'],reviewed=True,channels=[dict(name=c['name'],function=c['function'] if c['function'] in ('generic','dimmer','red','green','blue','white','strobe','pan','tilt','fog','control','position','colorwheel') else 'control',default=c.get('default',0),fade=c['function'] in ('dimmer','red','green','blue','white'),**({'ranges':c['ranges']} if c.get('ranges') else {})) for c in p['channels']]))
examples.append(json.loads((root/'output/fixtures/Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json').read_text(encoding='utf-8'))['profile'])
text='#pragma once\nnamespace fixtureexamples {\n'
for i,p in enumerate(examples):text+='const char example'+str(i)+'[]=R"DMXEXAMPLE('+json.dumps(p,ensure_ascii=False,separators=(',',':'))+')DMXEXAMPLE";\n'
text+='const char* const profiles[]={example0,example1,example2};\n}\n'
target=root/'include/generated_fixture_examples.h'
if not target.exists() or target.read_text(encoding='utf-8')!=text:target.write_text(text,encoding='utf-8')

for filename,p in zip(('Ayra-Q-Par-6-4CH.json','Ayra-Q-Par-6-7CH.json'),examples):
    target=root/'output/fixtures'/filename
    payload=json.dumps({'format':'dmx-fixture-profile','schema':1,'profile':p},ensure_ascii=False,indent=2)+'\n'
    if not target.exists() or target.read_text(encoding='utf-8')!=payload:target.write_text(payload,encoding='utf-8')

"""Package the real browser app with an isolated, memory-only example receiver.

No demo assets are embedded in firmware. This build reuses the UI regression
fixture; the app HTML, styles and scripts are always copied from data/.
"""
import json
import re
import runpy
import shutil


def build_preview(root, out):
    fixture = runpy.run_path(str(root/'tools/build-ux-preview.py'))
    demo = out/'demo'
    demo.mkdir()
    for source in (root/'data').iterdir():
        if source.suffix in ('.js', '.css'):
            shutil.copyfile(source, demo/source.name)
    # Dynamic scripts also need the Pages project prefix, not the domain root.
    setup=(demo/'setup.js').read_text(encoding='utf-8')
    setup=setup.replace("'/settings.js'","'settings.js'").replace("'/'+key+'.js'","key+'.js'")
    (demo/'setup.js').write_text(setup,encoding='utf-8')
    config = {'ssid':'Example WiFi','passwordStored':False,'hostname':'dmx-demo',
              'universe':0,'timeoutMs':2500,'loss':0,'staticIp':False,
              'ip':'192.0.2.10','mask':'255.255.255.0','gateway':'192.0.2.1',
              'dns':'192.0.2.1','artnetSource':'','mode':'hotspot',
              'address':'192.0.2.10','hotspot':'DMX-Light-Studio-demo'}
    for name in ('settings','fixtures','system','backup'):
        markup=(root/f'data/{name}.html').read_text(encoding='utf-8')
        if name != 'fixtures':
            # Never ship hardware form handlers or credential inputs in the demo.
            key = 'network' if name == 'settings' else name
            (demo/f'{name}.js').write_text(
                f'window.SetupViews.{key}=(root,context)=>demoSetup("{key}",root,context);',
                encoding='utf-8')
            markup=re.sub(r'<form [^>]+>',lambda m: '<form id="networkForm">' if name=='settings' else '<form>',markup)
            markup=re.sub(r'<input [^>]*type="password"[^>]*>', '<span class="notice">Unavailable in preview</span>', markup)
            markup=markup.replace('href="/recovery"', 'aria-disabled="true"').replace('View factory reset instructions →','Unavailable in preview')
        markup=markup.replace('SETTINGS_CONFIG',json.dumps(config).replace('&','&amp;').replace("'",'&#39;'))
        markup=markup.replace('SETTINGS_CSRF','demo-only').replace('SETTINGS_ERROR','')
        (demo/f'{name}.html').write_text(markup,encoding='utf-8')
    profile=json.loads((root/'output/fixtures/Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json').read_text(encoding='utf-8'))['profile']
    profile['reviewed']=True
    for channel in profile['channels'][3:9]:
        channel['function']='generic';channel['position']={'min':0,'max':255}
    (demo/'example-receiver.js').write_text(
        'const demoAssetFetch=window.fetch.bind(window);\n'+fixture['mock'].replace('window.confirm=()=>true;','')+'\nconst demoMovementProfile='+json.dumps(profile)+';\n'+
        (root/'installer/demo-engine.js').read_text(encoding='utf-8')+'\n'+
        (root/'installer/demo-setup.js').read_text(encoding='utf-8')+'\n'+
        (root/'installer/preview-receiver.js').read_text(encoding='utf-8'),encoding='utf-8')
    markup=(root/'data/index.html').read_text(encoding='utf-8')
    markup=markup.replace('>Save and restart</button>', '>Restart unavailable<br>in preview</button>')
    for label in ('Use hotspot','Try saved Wi-Fi'):
        markup=markup.replace('>'+label+'</button>', '>'+label+' · Unavailable in preview</button>')
    markup=markup.replace('class="brand" href="/"','class="brand" href="https://petorian.github.io/dmx-light-studio/" target="_top"',1)
    markup=markup.replace('Runs on the controller · No cloud','Runs in this tab · No hardware')
    markup=re.sub(r'(src|href)="/([^"#]+\.(?:css|js))"',r'\1="\2"',markup)
    markup=markup.replace('<head>','<head><meta name="robots" content="noindex,follow"><script src="example-receiver.js"></script>')
    markup=markup.replace('<title>DMX Light Studio</title>','<title>App preview — DMX Light Studio</title>')
    markup=markup.replace('</head>','<style>.demo-banner{padding:9px 16px;background:#c1ce81;color:#152239;font:12px/1.5 Consolas,monospace;text-align:center}.demo-banner a{text-decoration:underline}html{scroll-padding-top:200px}</style></head>')
    markup=re.sub(r'(<body\b[^>]*>)',r'\1<div class="demo-banner">APP PREVIEW · Example data only · No DMX or device connection · <a href="../preview.html" target="_top">About this demo</a></div>',markup,count=1)
    (demo/'index.html').write_text(markup,encoding='utf-8')

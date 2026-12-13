"""Render and structurally validate the new PDF; no connected hardware needed."""
from pathlib import Path
import json,re
from PIL import Image,ImageOps,ImageDraw
from pypdf import PdfReader
import pypdfium2 as pdfium
from manual_locales import LANGUAGES,content,basename
ROOT=Path(__file__).resolve().parents[1]
def check(language):
    guide=content(language)
    VERSION,CHAPTERS,SHOTS=guide.VERSION,guide.CHAPTERS,guide.SHOTS
    BASENAME=basename(language)
    out=ROOT/('tmp/pdfs/manual-herzien' if language=='nl' else 'tmp/pdfs/manual-en');out.mkdir(parents=True,exist_ok=True)
    pdf=ROOT/f'output/pdf/{BASENAME}.pdf'
    reader=PdfReader(pdf);pages=[p.extract_text() for p in reader.pages]
    text='\n'.join(pages)
    offline=(ROOT/f'output/html/{BASENAME}.html').read_text(encoding='utf-8')
    assert '/shell.js' not in offline and 'src="/manual-images/' not in offline
    assert offline.count('<img loading="lazy" src="data:image/jpeg;base64,')==len(SHOTS)
    for i in range(1,len(CHAPTERS)+1):assert f'id="chapter-{i}"' in offline
    assert reader.outline and len(reader.outline)==1+len(CHAPTERS)
    startup_headings=[value for kind,value in CHAPTERS[1][1] if kind=='h']
    assert len(startup_headings)==len(set(startup_headings)), 'Duplicate startup procedure headings'
    assert 'guide-logo' in offline, 'Missing current beam identity on the HTML cover'
    # Ordered-list numbering is derived from content, resetting at each subheading.
    for chapter,(_,blocks) in enumerate(CHAPTERS,1):
        expected=[];number=0
        for kind,value in blocks:
            if kind=='h':number=0
            if kind=='steps':expected.append(str(number+1));number+=len(value)
        section=re.search(f'<section id="chapter-{chapter}">(.*?)</section>',offline,re.S).group(1)
        assert re.findall(r'<ol start="(\d+)">',section)==expected,chapter
    figures=[name for _,blocks in CHAPTERS for kind,name in blocks if kind=='figure']
    assert len(figures)==len(set(figures))==len(SHOTS)
    assert set(figures)=={name for _,name,_,_ in SHOTS}
    for _,name,_,_ in SHOTS:
        asset=ROOT/'data/manual-images'/f'{name}.jpg'
        assert asset.exists() and asset.stat().st_size>1000,asset
    for title,_ in CHAPTERS:assert ' '.join(title.split()) in ' '.join(text.split()),title
    for stale in ['Fixtures & Scenes','Apply chase','Edit color presets','Opname uit 0.6.2','USB aan om de apparaat-specifieke','Van losse lamp','Nederlandse uitleg bij','Werkplek','schermken','lichtbeeld','Blackout actief op de knop']:
        assert stale not in text,stale
    assert '\ufffd' not in text
    page_map=json.loads((ROOT/('tmp/pdfs/manual-page-map'+('' if language=='nl' else '-en')+'.json')).read_text())
    for i,(title,_) in enumerate(CHAPTERS,1):assert ' '.join(title.split()) in ' '.join(pages[page_map[f'chapter-{i}']-1].split()),title
    for chapter,name,_,caption in SHOTS:
        actual=page_map['figure-'+name]
        assert page_map[f'chapter-{chapter}']<=actual
        if chapter<len(CHAPTERS):assert actual<page_map[f'chapter-{chapter+1}'],(chapter,name,actual)
        assert ' '.join(caption.split()) in ' '.join(pages[actual-1].split()),name
    for required in (['Live-pads instellen en gebruiken','Update pad','Stop output','SCENE','CHASE','MOVEMENT','SHOW','Import show','Check show','Bestanden importeren en delen','DK Slow Move','Zonder bestaand wifi-netwerk: de hotspot','http://192.168.4.1','Shows samenstellen','Add action','Synced from browser','Movement'] if language=='nl' else ['Setting up and using Live pads','Building Shows','Importing and sharing files','Update pad','Stop output','SCENE','CHASE','MOVEMENT','SHOW','Import show','Check show','http://192.168.4.1','Add action','Synced from browser','Movement']):
        assert required in text,required
    for stale in ['Nogmaals op dezelfde actieve pad drukken doet niets','Elke playback heeft een eigen Stop','Gebruik Stop bij een actieve playback','toont APPLIED']:
        assert stale not in ' '.join(text.split()),stale
    assert 'Links rood' in text and 'Rechts blauw' in text and 'Color cycle' in text
    # Editorial contract: explain all building blocks before the programming tutorials.
    intro=' '.join(pages[page_map['chapter-1']-1:page_map['chapter-2']-1])
    for term in ['Scene','Chase','Movement','Show','Live' ,'Schedule','profiel' if language=='nl' else 'profile']:
        assert term.lower() in intro.lower(),term
    assert not any(word in pages[0].lower() for word in ('voorbeeld','example screenshots'))
    cover=re.search(r'<header>(.*?)</header>',offline,re.S).group(1)
    assert not any(word in cover.lower() for word in ('voorbeeld','example screenshots'))
    assert 'show-structure' in offline
    for stale in ['Network & account','hoofdstuk 19','hoofdstuk 20','hoofdstuk 22']:
        assert stale not in text,stale
    doc=pdfium.PdfDocument(str(pdf));thumbs=[]
    for i,page in enumerate(doc):
        im=page.render(scale=1.35).to_pil();im.save(out/f'page-{i+1:02d}.png')
        thumb=ImageOps.contain(im,(248,350));thumbs.append(thumb)
    for start in range(0,len(thumbs),12):
        batch=thumbs[start:start+12];sheet=Image.new('RGB',(1080,1200),'#dbe3eb');draw=ImageDraw.Draw(sheet)
        for j,im in enumerate(batch):
            x=15+(j%4)*270;y=26+(j//4)*396;sheet.paste(im,(x,y));draw.text((x,y-18),f'Page {start+j+1}',fill='#21324a')
        sheet.save(out/f'contact-{start//12+1}.png')
    print(json.dumps({'pages':len(pages),'chapters':len(CHAPTERS),'figures':len(SHOTS),'pdf':str(pdf),'renders':str(out)},ensure_ascii=False))

for language in LANGUAGES:check(language)

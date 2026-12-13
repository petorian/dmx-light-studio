"""One shared manual structure, with strict source-checked English translations."""
from pathlib import Path
import json
from types import SimpleNamespace
import manual_content as nl
LANGUAGES=('nl','en')
CATALOG=Path(__file__).with_name('manual_en.json')
def basename(language):
    return f'DMX-Light-Studio-Handleiding-NL-v{nl.VERSION}' if language=='nl' else f'DMX-Light-Studio-User-Guide-EN-v{nl.VERSION}'
def content(language='nl'):
    if language not in LANGUAGES:raise ValueError(language)
    entries=json.loads(CATALOG.read_text(encoding='utf-8'));seen=set()
    def text(key,source):
        entry=entries.get(key)
        if not entry or entry.get('source')!=source or not isinstance(entry.get('en'),str) or not entry['en'].strip():
            raise ValueError(f'Update both manual languages: missing or stale English translation at {key}')
        seen.add(key)
        return source if language=='nl' else entry['en']
    def tree(key,value):
        if isinstance(value,str):return text(key,value)
        return [tree(f'{key}.{i}',item) for i,item in enumerate(value)]
    chapters=[]
    for n,(title,blocks) in enumerate(nl.CHAPTERS,1):
        chapters.append([text(f'chapter.{n}.title',title),[[kind,value if kind in ('figure','diagram') else tree(f'chapter.{n}.block.{i}',value)] for i,(kind,value) in enumerate(blocks)]])
    shots=[(chapter,key,text(f'shot.{key}.title',title),text(f'shot.{key}.caption',caption)) for chapter,key,title,caption in nl.SHOTS]
    parts={start:text(f'part.{start}',name) for start,name in nl.PARTS.items()}
    edition=text('edition',nl.EDITION)
    extra=set(entries)-seen-{key for key in entries if key.startswith('ui.')}
    if extra:raise ValueError(f'Remove obsolete English manual translations: {sorted(extra)}')
    def ui(source):
        key='ui.'+source
        if key in entries:return text(key,source)
        if source in ('Scene','Chase','Movement','Show','Schedule','Links rood','Rechts blauw') or source.startswith('Scene '):return source
        if not source.strip():return source
        raise ValueError(f'Missing manual UI/diagram translation: {source}')
    return SimpleNamespace(VERSION=nl.VERSION,EDITION=edition,CHAPTERS=chapters,SHOTS=shots,PARTS=parts,ui=ui,language=language)

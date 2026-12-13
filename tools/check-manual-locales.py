"""Verify paired structure and fail closed on missing/stale translations."""
import copy,json,tempfile,re
from pathlib import Path
import manual_content as nl
import manual_locales as locales

a,b=locales.content('nl'),locales.content('en')
def shape(value):
    if isinstance(value,str):return 'text'
    return [shape(v) for v in value]
assert shape(a.CHAPTERS)==shape(b.CHAPTERS)
assert [s[:2] for s in a.SHOTS]==[s[:2] for s in b.SHOTS]
assert a.VERSION==b.VERSION and a.PARTS.keys()==b.PARTS.keys()
for (_,ab),(_,bb) in zip(a.CHAPTERS,b.CHAPTERS):
    for (ak,av),(bk,bv) in zip(ab,bb):
        assert ak==bk
        if ak in ('diagram','figure'):assert av==bv
# Changes to source text must block either language, before output is written.
original=nl.CHAPTERS[0][1][0][1]
try:
    nl.CHAPTERS[0][1][0][1]=original+' Changed behavior.'
    for language in locales.LANGUAGES:
        try:locales.content(language)
        except ValueError as e:assert 'stale' in str(e)
        else:raise AssertionError('Changed source did not block '+language)
finally:nl.CHAPTERS[0][1][0][1]=original
original_path=locales.CATALOG
entries=json.loads(original_path.read_text(encoding='utf-8'))
# Preserve all numeric limits, timings, addresses and version numbers.
def numbers(text):return sorted(x.replace(',','.') for x in re.findall(r'\d+(?:[.,]\d+)?',text))
for key,item in entries.items():assert numbers(item['source'])==numbers(item['en']),key
with tempfile.TemporaryDirectory() as temp:
    locales.CATALOG=Path(temp)/'en.json'
    try:
        for fault in ('missing','empty','obsolete'):
            broken=copy.deepcopy(entries)
            if fault=='missing':del broken['chapter.1.title']
            elif fault=='empty':broken['chapter.1.title']['en']=''
            else:broken['chapter.99.title']={'source':'old','en':'old'}
            locales.CATALOG.write_text(json.dumps(broken),encoding='utf-8')
            try:locales.content('en')
            except ValueError:pass
            else:raise AssertionError('Translation check accepted '+fault)
    finally:locales.CATALOG=original_path
# Shared app labels must be translated in both diagram renderers.
from manual_diagrams import html_diagram
for language in locales.LANGUAGES:
    guide=locales.content(language)
    for name in ('show-structure','two-scenes'):assert '<figure' in html_diagram(name,guide.ui)
print(json.dumps({'languages':list(locales.LANGUAGES),'chapters':len(a.CHAPTERS),'screenshots':len(a.SHOTS),'translationEntries':len(entries),'staleSourceBlocked':True,'missingEmptyObsoleteBlocked':True}))

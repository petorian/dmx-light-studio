"""Validate the static site at its real GitHub Pages project subdirectory."""
import argparse
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
from site_seo import load_config, metadata

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.tags = []; self.titles = []; self.headings = []; self.scripts = []
        self.active = None; self.content = ''; self.level = 0
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        keys = [key for key, _ in attrs]
        assert len(keys) == len(set(keys)), ('duplicate HTML attributes', tag)
        attrs = dict(attrs); self.tags.append((tag, attrs))
        if tag in ('title', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'script'):
            self.active = tag; self.content = ''; self.attributes = attrs

    def handle_data(self, data):
        if self.active: self.content += data

    def handle_endtag(self, tag):
        if tag != self.active: return
        if tag == 'title': self.titles.append(self.content.strip())
        elif tag.startswith('h'):
            level = int(tag[1]); assert level <= self.level+1, ('heading level skipped', self.content)
            self.level = level; self.headings.append((level, self.content.strip()))
        elif tag == 'script' and self.attributes.get('type') == 'application/ld+json':
            self.scripts.append(json.loads(self.content))
        self.active = None

    def one(self, tag, key, value):
        matches = [attrs for name, attrs in self.tags if name == tag and attrs.get(key) == value]
        assert len(matches) == 1, (tag, key, value, len(matches))
        return matches[0]


def check(out):
    config = load_config(ROOT); base = config['base_url']; titles = set(); descriptions = set(); urls = set(); links = 0
    origin = urlsplit(base); pages = {}
    for name in config['pages']:
        source = (out/name).read_text(encoding='utf-8'); page = Page(source); pages[name] = page
        assert len(page.titles) == 1 and page.titles[0] == config['pages'][name]['title']
        assert page.titles[0] not in titles; titles.add(page.titles[0])
        description = page.one('meta', 'name', 'description')['content']
        assert description and description not in descriptions; descriptions.add(description)
        canonical = page.one('link', 'rel', 'canonical')['href']
        assert canonical == (base if name == 'index.html' else urljoin(base, name)); urls.add(canonical)
        assert page.one('html', 'lang', config['pages'][name]['language'])
        assert sum(level == 1 for level, _ in page.headings) == 1
        for field in ('og:title','og:description','og:url','og:image','og:image:alt','og:locale'):
            assert page.one('meta','property',field)['content']
        assert page.one('meta','property','og:url')['content'] == canonical
        assert page.one('meta','name','twitter:card')['content'] == 'summary_large_image'
        assert page.one('meta','name','twitter:image')['content'] == page.one('meta','property','og:image')['content']
        assert 'noindex' not in page.one('meta','name','robots')['content']
        assert len(page.scripts) == 1
        for tag, attrs in page.tags:
            if tag == 'img':
                assert attrs.get('alt') and attrs.get('width') and attrs.get('height'), (name, attrs)
                assert not attrs['src'].startswith('data:'), ('hosted images should be external', name)
                if name.startswith('manuals/'): assert attrs.get('loading') == 'lazy'
            for key in ('href','src','srcset'):
                value = attrs.get(key)
                if not value: continue
                values = [v.strip().split()[0] for v in value.split(',')] if key == 'srcset' else [value]
                for value in values:
                    absolute = urlsplit(urljoin(urljoin(base,name),value))
                    if absolute.netloc != origin.netloc: continue
                    assert absolute.path.startswith(origin.path), ('escaped project subdirectory', name, value)
                    relative = unquote(absolute.path[len(origin.path):]) or 'index.html'
                    file = (out/relative).resolve(); assert file.is_relative_to(out.resolve()) and file.is_file(), (name,value)
                    if absolute.fragment and file.suffix == '.html':
                        assert re.search(r'id=["\']'+re.escape(unquote(absolute.fragment))+r'["\']',file.read_text(encoding='utf-8')), (name,value)
                    links += 1
        assert not any(word in source.lower() for word in ('googletagmanager.com','google-analytics.com','gtag(', 'fbq('))
        print(json.dumps({'page':name,'title':page.titles[0],'bytes':len(source.encode()),'language':config['pages'][name]['language']}))
    for name in ('manuals/guide-en.html','manuals/guide-nl.html'):
        page = pages[name]
        for language in ('en','nl','x-default'):
            assert page.one('link','hreflang',language)['href'] == urljoin(base,'manuals/guide-'+('en' if language == 'x-default' else language)+'.html')
    application = pages['index.html'].scripts[0]
    assert application['@type'] == 'SoftwareApplication' and application['softwareVersion'] == config_version()
    assert application['offers']['price'] == '0' and application['offers']['priceCurrency'] == 'EUR'
    assert application['isAccessibleForFree'] and not any(k in application for k in ('aggregateRating','review'))
    download = out/application['downloadUrl'].removeprefix(base)
    assert download.read_bytes() == (ROOT/'.pio/build/atoms3-lite/firmware.bin').read_bytes(), 'Firmware changed during site packaging'
    assert (out/'LICENSE').read_bytes() == (ROOT/'publication/LICENSE').read_bytes(), 'License changed'
    ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    sitemap = ET.parse(out/'sitemap.xml')
    locations = [x.text for x in sitemap.findall('s:url/s:loc',ns)]
    assert len(locations) == len(set(locations)) and set(locations) == urls|{base+'manuals/guide-en.pdf',base+'manuals/guide-nl.pdf'}
    for value in locations:
        assert value.startswith(base) and (out/(value.removeprefix(base) or 'index.html')).is_file()
    for source in (ROOT/'installer').glob('google*.html'):
        assert (out/source.name).read_bytes() == source.read_bytes()
        assert base+source.name not in locations
    # Optional verification meta tags must survive a fresh build; blanks emit no placeholders.
    sample = dict(config,google_site_verification='example_GSC-token',bing_site_verification='ABC012')
    test = Page(metadata('<html><head><title>Old</title></head><body></body></html>','index.html',sample,config_version(),'file.bin'))
    assert test.one('meta','name','google-site-verification')['content'] == 'example_GSC-token'
    assert test.one('meta','name','msvalidate.01')['content'] == 'ABC012'
    from PIL import Image
    assert Image.open(out/'assets/social-preview.jpg').size == (1200,630)
    assert not (out/'robots.txt').exists(), 'Do not pretend a project-local robots.txt controls the domain'
    print(json.dumps({'passed':True,'canonicalPages':len(urls),'sitemapUrls':len(locations),'internalTargetsChecked':links,'firmwareAndLicenseUnchanged':True}))


def config_version():
    return re.search(r"^VERSION = '([^']+)'",(ROOT/'tools/manual_content.py').read_text(encoding='utf-8'),re.M)[1]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__); parser.add_argument('site',type=Path)
    check(parser.parse_args().site)

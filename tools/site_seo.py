"""Static Pages metadata and media. No browser scripts or online services."""
import base64
import hashlib
import html
import io
import json
import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET


def load_config(root):
    config = json.loads((root / 'installer/_site.json').read_text(encoding='utf-8'))
    base = config['base_url']
    assert base.startswith('https://') and base.endswith('/')
    assert not urlsplit(base).query and not urlsplit(base).fragment
    return config


def metadata(markup, name, config, version, application_path):
    page = config['pages'][name]
    base = config['base_url']
    absolute = lambda path: urljoin(base, path)
    canonical = base if name == 'index.html' else absolute(name)
    title, description = page['title'], page['description']
    language = page['language']
    esc = lambda value: html.escape(str(value), quote=True)
    # Replace existing tags, so the build never accumulates duplicates.
    markup = re.sub(r'<title>.*?</title>', '', markup, flags=re.S)
    markup = re.sub(r'<meta\b[^>]*\bname=["\']description["\'][^>]*>', '', markup, flags=re.I)
    tags = [f'<title>{esc(title)}</title>',
            f'<meta name="description" content="{esc(description)}">',
            f'<link rel="canonical" href="{canonical}">',
            '<meta name="robots" content="index,follow,max-image-preview:large">']
    tags.append('<link rel="icon" type="image/svg+xml" href="'+('../' if name.startswith('manuals/') else '')+'assets/favicon.svg">')
    social = {
        'og:type': 'article' if name.startswith('manuals/') else 'website',
        'og:site_name': 'DMX Light Studio', 'og:title': title,
        'og:description': description, 'og:url': canonical,
        'og:locale': 'nl_NL' if language == 'nl' else 'en_US',
        'og:image': absolute('assets/social-preview.jpg'),
        'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630',
        'og:image:alt': 'DMX Light Studio Live pads combining color, movement and strobe on an ESP32 DMX controller',
    }
    tags += [f'<meta property="{key}" content="{esc(value)}">' for key, value in social.items()]
    twitter = {'twitter:card': 'summary_large_image', 'twitter:title': title,
               'twitter:description': description, 'twitter:image': social['og:image'],
               'twitter:image:alt': social['og:image:alt']}
    tags += [f'<meta name="{key}" content="{esc(value)}">' for key, value in twitter.items()]
    if name.startswith('manuals/'):
        for lang in ('en', 'nl'):
            tags.append(f'<link rel="alternate" hreflang="{lang}" href="{absolute("manuals/guide-"+lang+".html")}">')
        tags.append(f'<link rel="alternate" hreflang="x-default" href="{absolute("manuals/guide-en.html")}">')
        other = 'en_US' if language == 'nl' else 'nl_NL'
        tags.append(f'<meta property="og:locale:alternate" content="{other}">')
    if name == 'index.html':
        for key, field in [('google-site-verification', 'google_site_verification'),
                           ('msvalidate.01', 'bing_site_verification')]:
            token = config.get(field, '')
            if token:
                assert re.fullmatch(r'[A-Za-z0-9_-]+', token), f'Use only the verification token in {field}'
                tags.append(f'<meta name="{key}" content="{esc(token)}">')
        schema = {'@context': 'https://schema.org', '@type': 'SoftwareApplication',
                  '@id': base+'#software', 'name': 'DMX Light Studio',
                  'url': base, 'description': description, 'softwareVersion': version,
                  'applicationCategory': 'EntertainmentApplication',
                  'operatingSystem': 'ESP32-S3 firmware with a browser-based interface',
                  'softwareRequirements': 'M5Stack ATOM S3 Lite with an external RS485/DMX transceiver. Desktop Chrome or Edge and USB for installation.',
                  'isAccessibleForFree': True, 'inLanguage': ['en', 'nl'],
                  'license': absolute('LICENSE'), 'image': social['og:image'],
                  'screenshot': absolute('assets/live-pads.jpg'),
                  'downloadUrl': absolute(application_path), 'installUrl': absolute('flash.html'),
                  'sameAs': config['repository_url'],
                  'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'EUR',
                             'description': 'Free for personal and other permitted noncommercial use under PolyForm Noncommercial 1.0.0. Hardware is not included.',
                             'url': absolute('flash.html')}}
        # No invented reviews or ratings; valid schema does not promise a rich result.
    else:
        schema = {'@context': 'https://schema.org',
                  '@type': 'TechArticle' if name.startswith('manuals/') else 'WebPage',
                  'name': title, 'description': description, 'url': canonical,
                  'inLanguage': language, 'isPartOf': {'@type': 'WebSite', 'url': base, 'name': 'DMX Light Studio'},
                  'about': {'@id': base+'#software'}}
    tags.append('<script type="application/ld+json">'+json.dumps(schema, ensure_ascii=False).replace('<', '\\u003c')+'</script>')
    return markup.replace('</head>', '\n'+'\n'.join(tags)+'\n</head>')


def prepare_images(root, out):
    # Pillow is already used by the paired manual build. No new runtime dependency.
    from PIL import Image, ImageDraw, ImageFont
    screenshot = root / 'installer/assets/app-overview.jpg'
    source = Image.open(screenshot if screenshot.exists() else root / 'data/manual-images/overview.jpg').convert('RGB')
    assets = out / 'assets'
    for width in (480, 760, 1000):
        resized = source.resize((width, round(source.height*width/source.width)), Image.Resampling.LANCZOS)
        resized.save(assets / f'live-pads-{width}.webp', quality=82, method=6)
    source.save(assets / 'live-pads.jpg', quality=84, optimize=True)
    preview = Image.new('RGB', (1200, 630), '#0b1528')
    shot = source.copy()
    shot.thumbnail((565, 550), Image.Resampling.LANCZOS)
    preview.paste(shot, (615, (630-shot.height)//2))
    draw = ImageDraw.Draw(preview)
    # Pillow's built-in font keeps this reproducible without font downloads.
    regular = lambda size: ImageFont.load_default(size=size)
    bold = regular
    for polygon in [[(45,61),(65,61),(76,111),(66,111)],[(72,54),(91,54),(87,111),(78,111)],[(98,61),(117,61),(96,111),(88,111)]]:
        draw.polygon(polygon,fill='#c1ce81')
    draw.rectangle((66,118,97,124),fill='#c1ce81')
    draw.text((45, 173), 'DMX Light Studio', font=bold(48), fill='#f0f4ff')
    draw.text((45, 259), 'Standalone ESP32', font=regular(32), fill='#c1cfff')
    draw.text((45, 304), 'DMX controller', font=regular(32), fill='#c1cfff')
    draw.text((45, 413), 'Scenes · Chases · Live pads', font=regular(23), fill='#acbcd3')
    draw.text((45, 461), 'Free for personal use', font=regular(24), fill='#c1ce81')
    preview.save(assets/'social-preview.jpg', quality=87, optimize=True)
    return source.size


def hosted_manual(markup, language, out):
    """Keep the downloadable manuals intact; make hosted HTML light and crawlable."""
    from PIL import Image
    image_dir = out / 'manuals/images'
    image_dir.mkdir(parents=True, exist_ok=True)
    sizes = {}
    def extract(match):
        data = base64.b64decode(match[1], validate=True)
        name = hashlib.sha256(data).hexdigest()[:20]+'.jpg'
        (image_dir/name).write_bytes(data)
        sizes['images/'+name] = Image.open(io.BytesIO(data)).size
        return 'images/'+name
    markup = re.sub(r'data:image/jpeg;base64,([A-Za-z0-9+/=]+)', extract, markup)
    def dimensions(match):
        tag = match[0]
        src = re.search(r'src="([^"]+)"', tag)[1]
        width, height = sizes[src]
        return tag[:-1]+f' width="{width}" height="{height}" decoding="async">'
    markup = re.sub(r'<img\b[^>]+>', dimensions, markup)
    heading = 'DMX Light Studio — User guide' if language == 'en' else 'DMX Light Studio — Handleiding'
    markup = re.sub(r'<h1>.*?</h1>', '<h1>'+heading+'</h1>', markup, count=1)
    links = ('<nav aria-label="Project"><a href="../">DMX Light Studio</a> · '
             '<a href="../docs.html">'+('Documentation' if language == 'en' else 'Documentatie')+'</a> · '
             '<a href="guide-'+('nl' if language == 'en' else 'en')+'.html" hreflang="'+('nl' if language == 'en' else 'en')+'">'+('Nederlands' if language == 'en' else 'English')+'</a></nav>')
    return markup.replace('<main>', '<main>'+links, 1)


def finish(out, root, version, application_path):
    config = load_config(root)
    actual = {p.name for p in (root/'installer').glob('*.html')
              if not p.name.startswith('_') and not re.fullmatch(r'google[a-zA-Z0-9]+\.html', p.name)}
    assert actual == {name for name in config['pages'] if '/' not in name}, 'Register each new page in installer/_site.json'
    size = prepare_images(root, out)
    for name in config['pages']:
        file = out/name
        markup = file.read_text(encoding='utf-8')
        if name.startswith('manuals/'):
            markup = hosted_manual(markup, config['pages'][name]['language'], out)
        markup = metadata(markup, name, config, version, application_path)
        if name == 'index.html':
            markup = markup.replace('src="assets/live-pads.jpg"',
                'src="assets/live-pads.jpg" srcset="assets/live-pads-480.webp 480w, assets/live-pads-760.webp 760w, assets/live-pads-1000.webp 1000w" sizes="(max-width: 860px) calc(100vw - 48px), 540px" fetchpriority="high" decoding="async"')
            markup = markup.replace('width="1000" height="960"', f'width="{size[0]}" height="{size[1]}"')
        file.write_text(markup, encoding='utf-8')
    namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'
    xhtml = 'http://www.w3.org/1999/xhtml'
    ET.register_namespace('', namespace)
    ET.register_namespace('xhtml', xhtml)
    sitemap = ET.Element('{'+namespace+'}urlset')
    # Canonical HTML pages plus the two existing public PDF guides.
    paths = list(config['pages'])+['manuals/guide-en.pdf', 'manuals/guide-nl.pdf']
    for name in paths:
        entry = ET.SubElement(sitemap, '{'+namespace+'}url')
        ET.SubElement(entry, '{'+namespace+'}loc').text = config['base_url'] if name == 'index.html' else urljoin(config['base_url'], name)
        if name.startswith('manuals/'):
            extension = Path(name).suffix
            for language in ('en', 'nl', 'x-default'):
                lang = 'en' if language == 'x-default' else language
                ET.SubElement(entry, '{'+xhtml+'}link', rel='alternate', hreflang=language,
                              href=urljoin(config['base_url'], 'manuals/guide-'+lang+extension))
    ET.indent(sitemap)
    ET.ElementTree(sitemap).write(out/'sitemap.xml', encoding='utf-8', xml_declaration=True)

"""Professional offline PDF and self-contained HTML from one content source."""
from pathlib import Path
import base64,re
import html
from manual_locales import content, basename
from manual_diagrams import html_diagram, pdf_diagram

ROOT=Path(__file__).resolve().parents[1]
BRAND_MARK='<svg class="guide-logo" viewBox="0 0 100 100" role="img" aria-label="DMX Light Studio"><g fill="currentColor"><path d="M0 10H27L42 79H29Z M37 0H63L57 79H44Z M73 10H100L71 79H59Z M28 89H72V97H28Z"/></g></svg>'
def configure(language='nl'):
    global VERSION,EDITION,CHAPTERS,SHOTS,PARTS,FIGURES,BASENAME,LANGUAGE,tr
    guide=content(language)
    VERSION,EDITION,CHAPTERS,SHOTS,PARTS=guide.VERSION,guide.EDITION,guide.CHAPTERS,guide.SHOTS,guide.PARTS
    FIGURES={name:(title,caption) for _,name,title,caption in SHOTS}
    BASENAME=basename(language);LANGUAGE=language;tr=guide.ui
configure()
def part_for(chapter):
    return PARTS[max(start for start in PARTS if start<=chapter)]

FIGURES={name:(title,caption) for _,name,title,caption in SHOTS}

def build_html():
    esc=html.escape
    contents=[]
    for i,(title,blocks) in enumerate(CHAPTERS,1):
        parts=[f'<section id="chapter-{i}"><p class="eyebrow">{esc(part_for(i))}</p><h2>{i}. {esc(title)}</h2>']
        step_number=0
        for kind,value in blocks:
            if kind=='h':step_number=0
            if kind=='figure':
                title,caption=FIGURES[value]
                parts.append(f'<figure id="figure-{value}"><a href="/manual-images/{value}.jpg"><img loading="lazy" src="/manual-images/{value}.jpg" alt="{esc(title)}"></a><figcaption>{esc(caption)}</figcaption></figure>')
            elif kind=='diagram':parts.append(html_diagram(value,tr))
            elif kind=='flow':
                parts.append('<div class="concept-flow">'+''.join(f'<div><strong>{esc(a)}</strong><span>{esc(b)}</span></div>' for a,b in value)+'</div>')
            elif kind=='table':
                heads,rows=value
                parts.append('<div class="table-wrap"><table><thead><tr>'+''.join(f'<th>{esc(c)}</th>' for c in heads)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{esc(c)}</td>' for c in row)+'</tr>' for row in rows)+'</tbody></table></div>')
            elif kind=='steps':
                parts.append(f'<ol start="{step_number+1}">'+''.join(f'<li>{esc(v)}</li>' for v in value)+'</ol>');step_number+=len(value)
            else:
                tag='h3' if kind=='h' else 'p';cls=' class="note"' if kind=='note' else ''
                parts.append(f'<{tag}{cls}>{esc(value)}</{tag}>')
        parts.append('</section>');contents.append(''.join(parts))
    toc=''
    for i,(title,_) in enumerate(CHAPTERS,1):
        if i in PARTS:
            if i>1:toc+='</ol>'
            toc+=f'<h3>{esc(PARTS[i])}</h3><ol start="{i}">'
        toc+=f'<li><a href="#chapter-{i}">{esc(title)}</a></li>'
    toc+='</ol>'
    page=f'''<!doctype html><html lang="{LANGUAGE}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Light Studio - {tr('Handleiding')} {VERSION}</title><style>
body{{font:16px/1.65 Segoe UI,system-ui,sans-serif;color:#21324a;background:#f3f6fa;margin:0}}main{{max-width:920px;margin:auto;padding:24px}}a{{color:#214f9e}}main>header,main>section,main>nav{{background:#fff;padding:28px;border-radius:12px;margin:20px 0}}h1{{line-height:1.13;font-size:2.6rem;letter-spacing:-1px}}h2,h3{{line-height:1.35;color:#193e72}}section{{scroll-margin-top:220px}}li{{margin:10px 0}}.note{{padding:14px 18px;background:#eef4fc;border-left:3px solid #4778bd}}table{{border-collapse:collapse;width:100%;font-size:.92em}}th,td{{padding:10px;text-align:left;border-bottom:1px solid #d6deea;vertical-align:top}}th{{background:#e8eff8}}.table-wrap{{overflow-x:auto}}.eyebrow{{letter-spacing:.13em;font-size:.8rem;color:#547194}}img{{display:block;max-width:100%;height:auto;border-radius:8px}}figure{{margin:16px 0}}figcaption{{font-size:.9em;color:#547194;margin-top:12px}}summary{{cursor:pointer;color:#214f9e;padding:12px 0}}details{{border-top:1px solid #d6deea;margin-top:20px}}.concept-flow{{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}}.concept-flow>div{{background:#e8eff8;border-top:3px solid #4778bd;padding:12px}}.concept-flow strong,.concept-flow span{{display:block}}.concept-flow span{{font-size:.8em}}@media(max-width:600px){{main{{padding:12px}}main>header,main>section,main>nav{{padding:18px}}h1{{font-size:2rem}}.concept-flow{{grid-template-columns:1fr 1fr}}}}@media print{{body{{background:#fff;font-size:11pt}}main{{max-width:none;padding:0}}main>section{{break-before:page}}details{{display:block}}}}
</style><style>.example-scenes{{display:grid;grid-template-columns:1fr 1fr;gap:14px}}.example-scene{{padding:18px;background:#eef3f7;border-radius:8px}}.example-scene h3{{margin:6px 0 18px}}.example-lamps{{display:flex;justify-content:space-around;gap:20px}}.example-lamp{{display:flex;flex-direction:column;align-items:center;gap:7px}}.example-bulb{{display:block;width:52px;height:52px;border-radius:50%;border:1px solid #667789}}.sequence{{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;background:#eef3f7}}.sequence span{{text-align:center}}figure{{margin:18px 0 24px}}figcaption{{font-size:.9em;color:#52677d}}@media(max-width:600px){{.example-scenes{{grid-template-columns:1fr}}.sequence{{flex-direction:column}}.sequence>span[aria-hidden]{{transform:rotate(90deg)}}}}</style><link rel="stylesheet" href="/shell.css"><script defer src="/shell.js"></script></head><body><main><a href="/">← Terug naar bediening</a><header><p class="eyebrow">DMX LIGHT STUDIO / {VERSION}</p><h1>{tr('Handleiding')}</h1><p>{EDITION}</p></header><nav aria-label="Inhoud"><h2>{tr('Inhoud')}</h2>{toc}</nav>{''.join(contents)}<footer><p>Light Studio {VERSION} · {EDITION}</p></footer></main></body></html>'''
    page=page.replace('← Terug naar bediening','← '+tr('Terug naar bediening')).replace('aria-label="Inhoud"','aria-label="'+tr('Inhoud')+'"')
    # Shared Stage identity; retain light pages and existing readable print sizing.
    page=page.replace('<header>','<header>'+BRAND_MARK,1).replace('</head>','''<style>
body{background:#eeece3;color:#26384a;font-family:Arial,system-ui,sans-serif}
main>header,main>section,main>nav{border-radius:3px}main>header{background:#0b1528;color:#e8e4d7}
main>header .eyebrow{color:#c1ce81}main>header h1{color:#e8e4d7}.guide-logo{float:right;width:60px;height:60px;color:#c1ce81;margin:0 0 16px 20px}
h2,h3{color:#152239}.eyebrow{font-family:Consolas,'Courier New',monospace;color:#56652e}
a,summary{color:#56652e}.note{background:#f1f3eb;border-left-color:#667746}th{background:#f1f3eb}th,td{border-bottom-color:#d5d9d4}
figcaption{color:#5f6b6c}img,.example-scene{border-radius:3px}.concept-flow>div{background:#f1f3eb;border-top-color:#667746}
@media print{body{background:#fff}main>header{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head>''')
    # Documentation stays offline: do not regenerate or embed controller Help.
    offline=page.replace('<link rel="stylesheet" href="/shell.css"><script defer src="/shell.js"></script>','')
    offline=offline.replace('<body>','<body id="top">').replace('<a href="/">← '+tr('Terug naar bediening')+'</a>','<a href="#inhoud">'+tr('Naar de inhoud')+'</a>').replace('<nav aria-label="'+tr('Inhoud')+'">','<nav id="inhoud" aria-label="'+tr('Inhoud')+'">')
    def embed(match):
        name=match.group(1);data=base64.b64encode((ROOT/'data/manual-images'/name).read_bytes()).decode()
        return 'data:image/jpeg;base64,'+data
    offline=re.sub(r'/manual-images/([^"<>]+\.jpg)',embed,offline)
    offline_dir=ROOT/'output/html';offline_dir.mkdir(parents=True,exist_ok=True)
    (offline_dir/f'{BASENAME}.html').write_text(offline,encoding='utf-8')

def build_pdf():
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle,PageBreak,Image,KeepTogether
    from PIL import Image as PILImage
    import json
    for name,file in [('Guide','arial.ttf'),('GuideBold','arialbd.ttf')]:
        pdfmetrics.registerFont(TTFont(name,str(Path('C:/Windows/Fonts')/file)))
    pdfmetrics.registerFont(TTFont('GuideMono',str(Path('C:/Windows/Fonts')/'consola.ttf')))
    pdfmetrics.registerFontFamily('Guide',normal='Guide',bold='GuideBold')
    navy=colors.HexColor('#0b1528');teal=colors.HexColor('#56652e');ink=colors.HexColor('#26384a');muted=colors.HexColor('#5f6b6c');line=colors.HexColor('#d5d9d4');soft=colors.HexColor('#f1f3eb')
    body=ParagraphStyle('Body',fontName='Guide',fontSize=10.2,leading=15.3,textColor=ink,spaceAfter=9,allowWidows=0,allowOrphans=0)
    small=ParagraphStyle('Small',parent=body,fontSize=8.5,leading=12,textColor=muted,spaceAfter=7)
    title=ParagraphStyle('Title',parent=body,fontName='GuideBold',fontSize=34,leading=40,textColor=colors.white,spaceAfter=19)
    deck=ParagraphStyle('Deck',parent=body,fontSize=12,leading=19,textColor=colors.HexColor('#cbd9e8'),spaceAfter=10)
    h2=ParagraphStyle('Chapter',parent=body,fontName='GuideBold',fontSize=22,leading=27,textColor=navy,spaceAfter=19,keepWithNext=True)
    h3=ParagraphStyle('Heading',parent=body,fontName='GuideBold',fontSize=11.5,leading=16,textColor=teal,spaceBefore=10,spaceAfter=6,keepWithNext=True)
    note=ParagraphStyle('Note',parent=body,fontSize=9.4,leading=14,backColor=soft,borderColor=teal,borderWidth=.4,borderPadding=10,spaceBefore=8,spaceAfter=17)
    cell=ParagraphStyle('Cell',parent=body,fontSize=9.1,leading=13.2,spaceAfter=0)
    cellhead=ParagraphStyle('CellHead',parent=cell,fontName='GuideBold',textColor=navy)
    label=ParagraphStyle('Label',parent=small,fontName='GuideMono',textColor=teal,spaceAfter=8)
    tocstyle=ParagraphStyle('TOC',parent=body,fontSize=10,leading=14,spaceAfter=0)
    target=ROOT/f'output/pdf/{BASENAME}.pdf';target.parent.mkdir(parents=True,exist_ok=True)
    P=lambda text,style=body:Paragraph(html.escape(text),style)
    width=170*mm
    page_map={}
    class GuideDoc(SimpleDocTemplate):
        def afterFlowable(self,flowable):
            key=getattr(flowable,'guide_key',None)
            if key:
                page_map[key]=self.page
                self.canv.bookmarkPage(key)
                if getattr(flowable,'guide_outline',True):self.canv.addOutlineEntry(getattr(flowable,'guide_title',key),key,level=0,closed=False)
    def heading(text,key):
        p=P(text,h2);p.guide_key=key;p.guide_title=text;return p
    def table(heads,rows,widths=None):
        widths=widths or ([width*.29,width*.71] if len(heads)==2 else [width/len(heads)]*len(heads))
        t=Table([[P(c,cellhead) for c in heads]]+[[P(c,cell) for c in row] for row in rows],colWidths=widths,repeatRows=1,hAlign='LEFT')
        t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),soft),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LINEBELOW',(0,0),(-1,-1),.35,line)]))
        return t
    def footer(canvas,doc):
        if doc.page==1:
            canvas.setFillColor(navy);canvas.rect(0,0,210*mm,297*mm,fill=1,stroke=0)
            canvas.setFillColor(colors.HexColor('#c1ce81'))
            x,y,size=154*mm,242*mm,34*mm
            for vertices in [[(0,10),(27,10),(42,79),(29,79)],[(37,0),(63,0),(57,79),(44,79)],[(73,10),(100,10),(71,79),(59,79)],[(28,89),(72,89),(72,97),(28,97)]]:
                path=canvas.beginPath()
                for n,(px,py) in enumerate(vertices):
                    (path.moveTo if n==0 else path.lineTo)(x+px*size/100,y+(100-py)*size/100)
                path.close();canvas.drawPath(path,stroke=0,fill=1)
            canvas.setFont('Guide',9);canvas.setFillColor(colors.HexColor('#b8cbdc'));canvas.drawString(20*mm,17*mm,'M5STACK ATOM S3 LITE')
            return
        canvas.setStrokeColor(line);canvas.setLineWidth(.5);canvas.line(20*mm,19*mm,190*mm,19*mm)
        canvas.setFont('Guide',8);canvas.setFillColor(muted);canvas.drawString(20*mm,12*mm,'DMX LIGHT STUDIO  /  '+VERSION);canvas.drawRightString(190*mm,12*mm,f'{doc.page:02d}')
        canvas.setFont('GuideMono',8);canvas.setFillColor(teal);canvas.drawString(20*mm,284*mm,tr('HANDLEIDING  /  BEDIENEN EN PROGRAMMEREN'))
    chapter_label=ParagraphStyle('ChapterLabel',parent=label,keepWithNext=True)
    def story(known):
        out=[Spacer(1,13*mm),P('DMX LIGHT STUDIO',ParagraphStyle('CoverLabel',parent=deck,fontSize=15,leading=20,spaceAfter=18)),P(tr('Handleiding'),title),P(tr('Versie')+' '+VERSION+'  |  '+EDITION,deck),Spacer(1,12*mm)]
        cover=ROOT/'data/manual-images/overview.jpg'
        if cover.exists():
            with PILImage.open(cover) as im:w,h=im.size
            scale=min(width/w,96*mm/h);out.append(Image(str(cover),width=w*scale,height=h*scale,hAlign='LEFT'))
        out.extend([PageBreak(),heading(tr('Inhoud'),'contents')])
        rows=[]
        for i,(name,_) in enumerate(CHAPTERS,1):
            if i in PARTS:rows.append([P('',label),P(PARTS[i].upper(),label),P('',label)])
            rows.append([P(f'{i:02d}',label),Paragraph(f'<link href="#chapter-{i}" color="#26384a">{html.escape(name)}</link>',tocstyle),P(str(known.get(f'chapter-{i}','—')),tocstyle)])
        t=Table(rows,colWidths=[12*mm,146*mm,12*mm]);t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('ALIGN',(-1,0),(-1,-1),'RIGHT'),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LINEBELOW',(0,0),(-1,-1),.3,line),('LEFTPADDING',(0,0),(-1,-1),0)]));out.append(t)
        for i,(name,blocks) in enumerate(CHAPTERS,1):
            out.extend([PageBreak(),P(f'{part_for(i).upper()} / {i:02d}',chapter_label),heading(name,f'chapter-{i}')])
            step_number=0
            for block_index,(kind,value) in enumerate(blocks):
                if kind=='h':step_number=0
                if kind=='figure':
                    titletext,caption=FIGURES[value]
                    path=ROOT/'data/manual-images'/f'{value}.jpg'
                    with PILImage.open(path) as im:w,h=im.size
                    figure_width={'blackout-control':70,'color-buttons':95,'fixture-choice':110,'rgbw':115,'manual-intensity':110,'effects7':110,'live-pad-editor':87,'live-transport':105}.get(value,170)*mm
                    figure_height=(90 if value=='playbacks' else 140 if value in ('fixtures-import','rgbw','effects7') else 128)*mm
                    scale=min(figure_width/w,figure_height/h)
                    pic=Image(str(path),width=w*scale,height=h*scale,hAlign='LEFT')
                    anchor=P(caption,small);anchor.guide_key='figure-'+value;anchor.guide_outline=False
                    prefix=[]
                    if out and getattr(out[-1],'guide_attach_to_figure',False):
                        prefix.insert(0,out.pop())
                        if out and getattr(out[-1],'guide_subheading',False):prefix.insert(0,out.pop())
                    for item in prefix:item.keepWithNext=False
                    out.append(KeepTogether(prefix+[pic,Spacer(1,6),anchor]))
                elif kind=='diagram':
                    out.append(pdf_diagram(value,tr))
                    if block_index+1<len(blocks):out.append(Spacer(1,12))
                elif kind=='table':
                    grid=table(*value)
                    if out and getattr(out[-1],'guide_subheading',False) and len(value[1])<=9:
                        subheading=out.pop();subheading.keepWithNext=False
                        out.append(KeepTogether([subheading,grid]))
                    else:out.append(KeepTogether([grid]) if len(value[1])<=6 else grid)
                    out.append(Spacer(1,10))
                elif kind=='flow':
                    cells=[Paragraph(f'<b>{html.escape(a)}</b><br/>{html.escape(b)}',cell) for a,b in value]
                    t=Table([cells],colWidths=[width/4]*4);t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),soft),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),12),('BOTTOMPADDING',(0,0),(-1,-1),12),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8)]));out.extend([t,Spacer(1,12)])
                elif kind=='steps':
                    for n,text in enumerate(value,step_number+1):
                        step=Table([[P(f'{n:02d}',label),P(text)]],colWidths=[11*mm,width-11*mm]);step.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),4)]));out.append(step)
                        if n==step_number+len(value) and block_index+1<len(blocks) and blocks[block_index+1][0]=='figure':step.guide_attach_to_figure=True
                    step_number+=len(value)
                else:
                    paragraph=P(value,h3 if kind=='h' else note if kind=='note' else body)
                    if kind=='h':paragraph.guide_subheading=True
                    if block_index+1<len(blocks) and blocks[block_index+1][0]=='figure':paragraph.guide_attach_to_figure=True
                    elif block_index+1<len(blocks) and blocks[block_index+1][0]=='diagram':paragraph.keepWithNext=True
                    out.append(paragraph)
        return out
    # Actual page numbers are captured from layout, never guessed from chapter count.
    known={}
    for _ in range(3):
        page_map.clear()
        doc=GuideDoc(str(target),pagesize=(210*mm,297*mm),rightMargin=20*mm,leftMargin=20*mm,topMargin=25*mm,bottomMargin=24*mm,title='DMX Light Studio - '+tr('Handleiding')+' '+VERSION,author='DMX Light Studio')
        doc.build(story(known),onFirstPage=footer,onLaterPages=footer)
        if known==page_map:break
        known=dict(page_map)
    else:raise RuntimeError('Page references did not converge')
    (ROOT/'tmp/pdfs').mkdir(parents=True,exist_ok=True)
    (ROOT/('tmp/pdfs/manual-page-map'+('' if LANGUAGE=='nl' else '-en')+'.json')).write_text(json.dumps(page_map,indent=2),encoding='utf-8')
    print(target)

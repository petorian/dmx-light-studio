"""The same two-lamp example as vector artwork in PDF and responsive HTML."""
SCENES=[('Links rood',[('Links','rood','#dc3545'),('Rechts','uit','#667789')]),('Rechts blauw',[('Links','uit','#667789'),('Rechts','blauw','#286bdd')])]
# Shared screen coordinates keep the PDF and HTML relationship diagrams identical.
STRUCTURE_BOXES=[
 (0,18,140,40,'Scene','gekozen kanaalwaarden',''),
 (170,18,140,40,'Chase','reeks scenes',''),
 (340,18,140,40,'Movement','berekende posities',''),
 (120,88,240,45,'Show','stappen met gelijktijdige acties',''),
 (0,163,285,64,'Live-pad','Scene, Chase, Movement of Show','handmatig aan/uit'),
 (300,163,180,64,'Schedule','Chase of Show','op datum en tijd')]
STRUCTURE_PATHS=[[(143,38),(167,38)],[(70,58),(70,72),(160,72),(160,88)],[(240,58),(240,88)],[(410,58),(410,72),(320,72),(320,88)]]
STRUCTURE_ALT='Samenstellen: scenes vormen chases; scenes, chases en Movements kunnen samen in een Show. Starten: een Live-pad start rechtstreeks een Scene, Chase, Movement of Show. Schedule start een Chase of Show op datum en tijd.'

def _html_diagram(name):
    if name=='show-structure':
        from html import escape
        parts=['<figure class="show-structure"><svg viewBox="0 0 480 230" role="img" aria-label="'+escape(STRUCTURE_ALT)+'" style="display:block;width:100%;height:auto"><defs><marker id="show-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#547194"/></marker></defs>']
        for points in STRUCTURE_PATHS:
            path='M '+' L '.join(f'{x} {y}' for x,y in points)
            parts.append(f'<path d="{path}" fill="none" stroke="#547194" stroke-width="1.5" marker-end="url(#show-arrow)"/>')
        for y,title in [(10,'Samenstellen'),(153,'Starten')]:
            parts.append(f'<text x="0" y="{y}" font-family="Arial,sans-serif" font-size="10" font-weight="bold" fill="#007d7d">{title}</text>')
        for x,y,w,h,title,sub,extra in STRUCTURE_BOXES:
            parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="7" fill="#eef3f7" stroke="#dce4ec"/>')
            for dy,value,size,bold in [(17,title,14,True),(33,sub,10,False),(51,extra,10,False)]:
                if value:parts.append(f'<text x="{x+w/2}" y="{y+dy}" text-anchor="middle" font-family="Arial,sans-serif" font-size="{size}" font-weight="{"bold" if bold else "normal"}" fill="#19334a">{escape(value)}</text>')
        return ''.join(parts)+'</svg><figcaption>Live-pads starten losse onderdelen of een complete Show. Schedule start een chase of Show.</figcaption></figure>'
    if name=='two-scenes':
        cards=[]
        for i,(title,lamps) in enumerate(SCENES,1):
            items=''.join(f'<div class="example-lamp"><span class="example-bulb" style="background:{color}"></span><strong>{label}</strong><span>{state}</span></div>' for label,state,color in lamps)
            cards.append(f'<div class="example-scene"><span>Scene {i}</span><h3>{title}</h3><div class="example-lamps">{items}</div></div>')
        return '<figure class="lamp-example" aria-label="Scene Links rood: links rood en rechts uit. Scene Rechts blauw: links uit en rechts blauw."><div class="example-scenes">'+''.join(cards)+'</div><figcaption>Elke scene bewaart de instellingen van beide lampen.</figcaption></figure>'
    return '<figure class="sequence-example"><div class="sequence"><span><strong>Links rood</strong><br>3 seconden</span><span aria-hidden="true">→</span><span><strong>Rechts blauw</strong><br>3 seconden</span><span aria-hidden="true">→</span><span><strong>Opnieuw</strong><br>vanaf Links rood</span></div><figcaption>De chase Afwisselen herhaalt deze volgorde.</figcaption></figure>'

def html_diagram(name,tr=lambda s:s):
    import re,html
    svg=_html_diagram(name)
    svg=re.sub(r'(?<=>)[^<>]+(?=<)',lambda m:html.escape(tr(html.unescape(m.group()))),svg)
    return re.sub(r'aria-label="([^"]+)"',lambda m:'aria-label="'+html.escape(tr(html.unescape(m.group(1))))+'"',svg)

def pdf_diagram(name,tr=lambda s:s):
    from reportlab.graphics.shapes import Drawing,Rect,Circle,Line,String,Polygon
    from reportlab.lib import colors
    navy=colors.HexColor('#19334a');muted=colors.HexColor('#667789');soft=colors.HexColor('#eef3f7')
    if name=='show-structure':
        d=Drawing(480,230)
        link=colors.HexColor('#547194')
        def arrow(points):
            for (x1,y1),(x2,y2) in zip(points,points[1:]):d.add(Line(x1,y1,x2,y2,strokeColor=link,strokeWidth=1.5))
            x,y=points[-1];x0,y0=points[-2]
            if y<y0:d.add(Polygon([x,y,x-3,y+6,x+3,y+6],fillColor=link,strokeColor=None))
            else:d.add(Polygon([x,y,x-6,y-3,x-6,y+3],fillColor=link,strokeColor=None))
        for points in STRUCTURE_PATHS:arrow([(x,230-y) for x,y in points])
        for y,title in [(10,'Samenstellen'),(153,'Starten')]:d.add(String(0,230-y,tr(title),fontName='GuideBold',fontSize=10,fillColor=colors.HexColor('#007d7d')))
        for x,y,w,h,title,sub,extra in STRUCTURE_BOXES:
            d.add(Rect(x,230-y-h,w,h,rx=7,ry=7,fillColor=soft,strokeColor=colors.HexColor('#dce4ec')))
            for dy,value,size,bold in [(17,title,14,True),(33,sub,10,False),(51,extra,10,False)]:
                if value:d.add(String(x+w/2,230-y-dy,tr(value),fontName='GuideBold' if bold else 'Guide',fontSize=size,textAnchor='middle',fillColor=navy))
        return d
    if name=='two-scenes':
        d=Drawing(480,195)
        for i,(title,lamps) in enumerate(SCENES):
            x=i*246
            d.add(Rect(x,0,234,195,rx=9,ry=9,fillColor=soft,strokeColor=None))
            d.add(String(x+16,172,f'Scene {i+1}',fontName='Guide',fontSize=11,fillColor=muted))
            d.add(String(x+16,148,tr(title),fontName='GuideBold',fontSize=17,fillColor=navy))
            for j,(label,state,color) in enumerate(lamps):
                cx=x+65+j*104
                d.add(Line(cx,63,cx,48,strokeColor=muted,strokeWidth=3))
                d.add(Line(cx-17,48,cx+17,48,strokeColor=muted,strokeWidth=3))
                d.add(Circle(cx,91,29,fillColor=colors.HexColor(color) if state!='uit' else colors.HexColor('#e1e7ed'),strokeColor=muted,strokeWidth=1))
                d.add(String(cx,27,tr(label),fontName='GuideBold',fontSize=13,textAnchor='middle',fillColor=navy))
                d.add(String(cx,10,tr(state),fontName='Guide',fontSize=13,textAnchor='middle',fillColor=navy))
        return d
    d=Drawing(480,77)
    for i,(title,sub) in enumerate([('Links rood','3 seconden'),('Rechts blauw','3 seconden'),('Opnieuw','vanaf Links rood')]):
        x=i*166
        d.add(Rect(x,7,148,65,rx=7,ry=7,fillColor=soft,strokeColor=None))
        d.add(String(x+74,46,tr(title),fontName='GuideBold',fontSize=13,textAnchor='middle',fillColor=navy))
        d.add(String(x+74,24,tr(sub),fontName='Guide',fontSize=11,textAnchor='middle',fillColor=navy))
        if i<2:d.add(Polygon([x+153,42,x+160,37,x+153,32],fillColor=navy,strokeColor=None))
    return d

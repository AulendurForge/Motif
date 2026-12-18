"""Build the bundled vector library from the CC0 subset of Bioicons."""
import sys, re, json, hashlib, html, subprocess, csv
from pathlib import Path
from xml.etree import ElementTree as ET
from urllib.parse import quote
base=Path(sys.argv[1])
root=base/'static/icons'
version=subprocess.check_output(['git','-C',str(base),'rev-parse','HEAD'],text=True).strip()
skip={'Machine_Learning','Safety_symbols','General_items','People-Other','Scientific_graphs','Computer_hardware','Chemo-_and_Bioinformatics','Viruses'}
tags=set('svg g path circle ellipse line polyline polygon rect text tspan defs linearGradient radialGradient stop clipPath use marker'.split())
attributes=set(('id x y dx dy d points x1 y1 x2 y2 cx cy r rx ry width height transform opacity fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity stroke-miterlimit paint-order color gradientUnits gradientTransform gradientSpread gradientSpreadMethod spreadMethod offset stop-color stop-opacity fx fy fr href clip-path clip-rule clipPathUnits marker-end marker-mid marker-start markerWidth markerHeight refX refY orient markerUnits preserveAspectRatio viewBox font-size font-style font-weight font-family text-anchor dominant-baseline textLength lengthAdjust letter-spacing display visibility vector-effect').split())
def valid(v):
    return len(v)<800000 and not re.search(r'(?i)[\\<>{};@]|(?:https?|data|javascript):|url(?!\(#[\w.:-]+\))',v)
def clean(path):
    data=path.read_text()
    if re.search(r'<(?:script|image|foreignObject)\b|<!ENTITY|CC BY|creativecommons.org/licenses/',data,re.I):return
    doc=ET.fromstring(data)
    box=doc.get('viewBox')
    if not box:
        def number(s):return float(re.sub('[a-z]+$','',s or '0'))
        box=f"0 0 {number(doc.get('width'))} {number(doc.get('height'))}"
    x,y,w,h=map(float,re.split('[ ,]+',box.strip()))
    if w<=0 or h<=0 or max(w/h,h/w)>15:return
    rules={}
    for style in doc.findall('.//{*}style'):
        for classes,values in re.findall(r'([^{}]+)\{([^}]+)\}',style.text or ''):
            for name in classes.split(','):
                rules[name.strip()]=rules.get(name.strip(),'')+';'+values
    ids={e.get('id'):'ICONID'+str(i) for i,e in enumerate(doc.iter()) if e.get('id')}
    def visit(e):
        tag=e.tag.split('}')[-1]
        if tag not in tags:return ''
        attrs={k.split('}')[-1]:v for k,v in e.attrib.items() if not k.startswith('{') or k.endswith('}href')}
        style=';'.join([rules.get(tag,''),*(rules.get('.'+k,'') for k in e.get('class','').split()),e.get('style','')])
        for part in style.split(';'):
            if ':' in part:
                k,v=part.split(':',1)
                attrs[k.strip()]=v.strip()
        applied=[]
        for k,v in attrs.items():
            if k not in attributes or not valid(v):continue
            if k=='id':v=ids[v]
            if k=='href':
                if not v.startswith('#') or v[1:] not in ids: continue
                v='#'+ids[v[1:]]
            if tag=='svg' and k in ['width','height','viewBox','x','y']:continue
            v=re.sub(r'url\(#([\w.:-]+)\)',lambda m:'url(#'+ids.get(m[1],'ICONIDmissing')+')',v)
            applied.append(f' {k}="{html.escape(v,quote=True)}"')
        tag='g' if tag=='svg' else tag
        inner=html.escape(e.text or '') if tag in ['text','tspan'] else ''
        for child in e:
            inner+=visit(child)
            if tag in ['text','tspan']:inner+=html.escape(child.tail or '')
        return '<'+tag+''.join(applied)+('>'+inner+'</'+tag+'>' if inner else '/>')
    body=visit(doc)
    return dict(box=[x,y,w,h],body=body)
assets=[]
provenance=[]
for m in json.loads((root/'icons.json').read_text()):
    if m['license']!='cc-0' or m['category'] in skip:continue
    name=m['name']
    if re.search('cas9|vector_library|lentivirus|logo|transposase|expression_vector|plasmid_library|GROMACS|_noH$',name,re.I):continue
    if name in {'New_celegans','Yeast_new','Xenopus_new','Beaker_water','Dicot_ApicalHook','TomatoFruit','Leaf','96well_pcr_plate_sky'}:continue
    p=root/m['license']/m['category']/m['author'].replace(' ','_')/(name+'.svg')
    if not p.is_file() or p.stat().st_size>270000:continue
    try: art=clean(p)
    except (ET.ParseError,ValueError):continue
    if not art:continue
    src=p.relative_to(base).as_posix()
    uid='bio-'+hashlib.sha256(src.encode()).hexdigest()[:10]
    title=re.sub('[_-]+',' ',name).strip().replace('Fluoresent','Fluorescent')
    assets.append(dict(id=uid,name=title[0].upper()+title[1:],category=m['category'].replace('_',' '),author=m['author'].replace('_',' '),source=quote(src),**art))
    entry=assets[-1]
    provenance.append([uid,entry['name'],entry['author'],entry['category'],'CC0-1.0','https://github.com/duerrsimon/bioicons/blob/'+version+'/'+entry['source'],hashlib.sha256(p.read_bytes()).hexdigest(),hashlib.sha256(art['body'].encode()).hexdigest()])
if not assets: raise ValueError("The source checkout contains no eligible CC0 files.")
with Path('artwork/bioicons.csv').open('w',encoding='utf-8',newline='') as manifest:
    writer=csv.writer(manifest,lineterminator='\n')
    writer.writerow(['id','title','creator','category','license','source','original_sha256','svg_body_sha256'])
    writer.writerows(provenance)
Path('src/bioicons.json').write_text(json.dumps(dict(version=version,assets=assets),separators=(',',':'),ensure_ascii=False))
print(len(assets),'CC0 illustrations,',sum(len(a['body']) for a in assets),'bytes')

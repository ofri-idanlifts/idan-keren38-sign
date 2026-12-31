import pdfplumber,sys,json,re
pdf=pdfplumber.open(sys.argv[1]); sizes=json.load(open(sys.argv[2],encoding='utf-8'))['sizes']
out={}
for pi,p in enumerate(pdf.pages):
    ch=[c for c in p.chars if c['size']<2]
    rows={}
    for c in ch: rows.setdefault(round(c['bottom']),[]).append(c)
    for y,cs in rows.items():
        cs.sort(key=lambda c:c['x0']); s=''.join(c['text'] for c in cs)
        for m in re.finditer(r'@(\w+)@',s):
            seg=cs[m.start():m.end()]
            cx=(seg[0]['x0']+seg[-1]['x1'])/2; b=max(c['bottom'] for c in seg)
            w,h=sizes[m.group(1)]
            out[m.group(1)]=[pi,round(cx-w/2,1),round(b-h,1),round(cx+w/2,1),round(b,1)]
missing=set(sizes)-set(out)
print(json.dumps(out,ensure_ascii=False)); 
if missing: print('MISSING',missing,file=sys.stderr); sys.exit(1)

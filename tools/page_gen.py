# python3 page_gen.py base_template.html app.js contract.pdf fields.json pagecfg.json imgdir pdflib.js out.html
import sys,json,base64,re,glob
base,appjs,pdfp,fields,pcfg,imgdir,lib,out=sys.argv[1:]
t=open(base,encoding='utf-8').read(); c=json.load(open(pcfg,encoding='utf-8'))
html_part=t.split('<script>/*PDFLIB*/</script>')[0]
def rep(a,b):
    global html_part
    assert html_part.count(a)==1,a; html_part=html_part.replace(a,b)
rep('<label class="f"><span>שם מלא של נציג ועד הבית</span><input type="text" id="name" autocomplete="name" required></label>',
    '<label class="f"><span>שם מלא – נציג/ה 1 של ועד הבית</span><input type="text" id="name1" autocomplete="name" required></label>\n    <label class="f"><span>שם מלא – נציג/ה 2 של ועד הבית</span><input type="text" id="name2" required></label>')
rep('ומוסמך/ת לחתום בשם ועד הבית.','ואנו מוסמכים לחתום בשם ועד הבית.')
pads=''.join(f'''
    <h3 class="padh">חתימת <span id="who{n}">נציג/ה {n}</span></h3>
    <div class="padwrap" id="padw{n}">
      <canvas id="pad{n}" aria-label="משטח חתימה של נציג/ה {n}"></canvas>
      <div class="padline"></div>
      <div class="padhint" id="hint{n}">נציג/ה {n} – חתמו כאן</div>
    </div>
    <div class="row"><button type="button" class="ghost" id="clear{n}">ניקוי חתימה</button></div>''' for n in (1,2))
m=re.search(r'    <p class="sub" style="margin-top:14px">.*?<div class="row"><button type="button" class="ghost" id="clear">ניקוי חתימה</button></div>',html_part,re.S)
html_part=html_part[:m.start()]+'    <p class="sub" style="margin-top:14px">כל אחד מהנציגים חותם במסגרת שלו (עם האצבע, או עם העכבר במחשב). כל חתימה תופיע בחוזה בסעיף 6 ובעמוד החתימות.</p>'+pads+html_part[m.end():]
rep('#pad{display:block;width:100%;height:210px;touch-action:none;cursor:crosshair}','canvas[id^=pad]{display:block;width:100%;height:190px;touch-action:none;cursor:crosshair}\n.padh{font-size:17px;margin:18px 0 8px}')
m=re.search(r'<p class="small" id="shareNote">.*?</p>',html_part,re.S)
html_part=html_part[:m.start()]+f'<p class="small" id="shareNote" data-fallback="{c["fallback"]}">{c["note"]}</p>'+html_part[m.end():]
html_part=re.sub(r'<footer>.*?</footer>','<footer>עידן הנדסת מעליות · 04-8750205 · info@idanlifts.co.il · info2@idanlifts.co.il</footer>',html_part)
for a,b in c.get('replace',[]): rep(a,b)
for k in ('TITLE','HEADER','H1','ADDR','PHONE'): html_part=html_part.replace('{{'+k+'}}',c.get(k.lower(),''))
pages=['data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob(imgdir+'/p-*.jpg'),key=lambda s:int(re.search(r'p-(\d+)',s).group(1)))]
assert html_part.count('(9 עמודים)')==1
html_part=html_part.replace('(9 עמודים)',f'({len(pages)} עמודים)')
js=open(appjs,encoding='utf-8').read()
js=js.replace('/*PDFB64*/',base64.b64encode(open(pdfp,'rb').read()).decode(),1).replace('/*PAGES*/',json.dumps(pages),1)
js=js.replace('/*FIELDS*/',open(fields).read().strip(),1).replace('/*FILENAME*/',json.dumps(c['filename'],ensure_ascii=False),1)
js=js.replace('/*DOCTITLE*/',json.dumps(c['doctitle'],ensure_ascii=False),1).replace('/*SHARETEXT*/',json.dumps(c['share'],ensure_ascii=False),1)
libjs=open(lib,encoding='utf-8').read().replace('</script','<\\/script')
open(out,'w',encoding='utf-8').write(html_part+'<script>'+libjs+'</script>\n<script>\n'+js+'</script>\n</body>\n</html>\n')
print('ok')

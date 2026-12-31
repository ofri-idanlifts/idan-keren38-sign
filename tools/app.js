{
const PDF_B64 = "/*PDFB64*/";
const PAGES = /*PAGES*/;
const F = /*FIELDS*/; // key -> [page, x0, top, x1, bottom] in PDF points from the top of the page
const FILE_NAME = /*FILENAME*/;
const DOC_TITLE = /*DOCTITLE*/;
const SHARE_TEXT = /*SHARETEXT*/;
const $ = id => document.getElementById(id);
const pad2 = n => String(n).padStart(2, '0');

$('pages').innerHTML = PAGES.map((s, i) => `<img src="${s}" alt="עמוד ${i + 1} של ההסכם" loading="lazy" width="992" height="1403">`).join('');
const now = new Date();
$('date').value = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

// One signature pad per representative
function makePad(n) {
  const cv = $('pad' + n), ctx = cv.getContext('2d');
  const st = { has: false, strokes: [], drawing: false, last: null, cv };
  const line = (a, b) => { ctx.strokeStyle = '#0d2a6b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const redraw = () => { ctx.clearRect(0, 0, cv.width, cv.height); for (const s of st.strokes) { line(s[0], { x: s[0].x + .1, y: s[0].y }); for (let i = 1; i < s.length; i++) line(s[i - 1], s[i]); } };
  const size = () => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); redraw(); };
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); st.drawing = true; st.last = pos(e); st.strokes.push([st.last]); line(st.last, { x: st.last.x + .1, y: st.last.y }); st.has = true; $('hint' + n).style.display = 'none'; $('padw' + n).classList.remove('bad'); });
  cv.addEventListener('pointermove', e => { if (!st.drawing) return; e.preventDefault(); const p = pos(e); line(st.last, p); st.strokes[st.strokes.length - 1].push(p); st.last = p; });
  const end = () => { st.drawing = false; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
  $('clear' + n).addEventListener('click', () => { st.strokes = []; st.has = false; redraw(); $('hint' + n).style.display = ''; });
  new ResizeObserver(size).observe(cv);
  st.png = () => {
    const d = devicePixelRatio || 1, pts = st.strokes.flat(), m = 6;
    const x0 = Math.max(0, Math.min(...pts.map(p => p.x)) - m), y0 = Math.max(0, Math.min(...pts.map(p => p.y)) - m);
    const x1 = Math.min(cv.clientWidth, Math.max(...pts.map(p => p.x)) + m), y1 = Math.min(cv.clientHeight, Math.max(...pts.map(p => p.y)) + m);
    const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * d); c.height = Math.ceil((y1 - y0) * d);
    c.getContext('2d').drawImage(cv, x0 * d, y0 * d, c.width, c.height, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/png'), w: c.width, h: c.height };
  };
  return st;
}
const pads = [makePad(1), makePad(2)];
const showNames = () => { for (const n of [1, 2]) $('who' + n).textContent = $('name' + n).value.trim() || ('נציג/ה ' + n); };
['name1', 'name2'].forEach(id => $(id).addEventListener('input', showNames));

// Steps indicator and the floating "to signing" button
function step(n) { [...$('steps').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'on' : ''; }); }
const fin = () => document.body.classList.contains('fin');
const jumpVis = () => { $('jump').classList.toggle('hide', $('sign').getBoundingClientRect().top < innerHeight || fin()); };
const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && !fin()) step({ read: 0, details: 1, sign: 2 }[e.target.id]); jumpVis(); }, { threshold: .25 });
['read', 'details', 'sign'].forEach(id => io.observe($(id)));
addEventListener('scroll', jumpVis, { passive: true });
$('jump').addEventListener('click', () => $('details').scrollIntoView());

// Text -> transparent PNG, so Hebrew renders correctly without embedding a font
function textPng(txt, wPt, hPt, align) {
  const S = 6, c = document.createElement('canvas'); c.width = Math.ceil(wPt * S); c.height = Math.ceil(hPt * S);
  const g = c.getContext('2d'); let fs = hPt * S * 0.78;
  const font = () => `500 ${fs}px Heebo, Arial, sans-serif`; g.font = font();
  while (g.measureText(txt).width > c.width && fs > 4) { fs *= 0.92; g.font = font(); }
  g.fillStyle = '#0d2a6b'; g.direction = /[\u0590-\u05FF]/.test(txt) ? 'rtl' : 'ltr'; g.textAlign = 'left';
  const w = g.measureText(txt).width;
  const x = align === 'right' ? c.width - w : align === 'left' ? 0 : (c.width - w) / 2;
  g.fillText(txt, x, c.height * 0.8);
  return c.toDataURL('image/png');
}
const b64ToBytes = b => Uint8Array.from(atob(b), ch => ch.charCodeAt(0));
let pdfFile = null;

function validate() {
  const bad = [];
  for (const n of [1, 2]) { const el = $('name' + n), ok = !!el.value.trim(); el.classList.toggle('bad', !ok); if (!ok) bad.push([el, 'נא למלא את שמות שני הנציגים.']); }
  for (const id of ['c1', 'c2']) { const ok = $(id).checked; $(id + 'w').classList.toggle('bad', !ok); if (!ok) bad.push([$(id + 'w'), 'נא לסמן את שני האישורים.']); }
  pads.forEach((p, i) => { $('padw' + (i + 1)).classList.toggle('bad', !p.has); if (!p.has) bad.push([$('padw' + (i + 1)), `חסרה חתימה של נציג/ה ${i + 1}.`]); });
  if (bad.length) { $('msg').textContent = bad[0][1]; bad[0][0].scrollIntoView({ block: 'center' }); return false; }
  $('msg').textContent = ''; return true;
}

$('go').addEventListener('click', async () => {
  if (!validate()) return;
  const btn = $('go'); btn.disabled = true; btn.textContent = 'יוצר את החוזה…';
  try {
    await document.fonts.ready;
    const doc = await PDFLib.PDFDocument.load(b64ToBytes(PDF_B64));
    const pages = doc.getPages();
    const box = k => { const [p, x0, t, x1, b] = F[k]; const H = pages[p].getHeight(); return { pg: pages[p], x0, t, x1, b, H }; };
    const put = async (k, txt, align = 'center', bx) => {
      if (!txt) return; const { pg, x0, t, x1, b, H } = bx || box(k);
      const img = await doc.embedPng(textPng(txt, x1 - x0, b - t - 1.5, align));
      pg.drawImage(img, { x: x0, y: H - b + 1.5, width: x1 - x0, height: b - t - 1.5 });
    };
    const [yy, mm, dd] = ($('date').value || '').split('-');
    await put('date', dd ? `${dd}/${mm}/${yy}` : '');
    const n1 = $('name1').value.trim(), n2 = $('name2').value.trim();
    await put('name1', n1); await put('name2', n2); await put('n1end', n1); await put('n2end', n2);
    await put('addr', $('addr').value.trim()); await put('phone', $('phone').value.trim()); await put('email', $('email').value.trim());
    const t = new Date(), stamp = `נחתם דיגיטלית ${pad2(t.getDate())}/${pad2(t.getMonth() + 1)}/${t.getFullYear()} ${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
    for (const n of [1, 2]) {
      const s = pads[n - 1].png(), sig = await doc.embedPng(s.url);
      for (const k of ['pay' + n, `s${n}end`]) {
        const { pg, x0, t: tp, x1, b, H } = box(k);
        const bw = x1 - x0, bh = b - tp, kk = Math.min(bw / s.w, bh / s.h), w = s.w * kk, h = s.h * kk;
        pg.drawImage(sig, { x: x0 + (bw - w) / 2, y: H - b + 1, width: w, height: h });
      }
      const e = box(`s${n}end`);
      await put('', stamp, 'right', { ...e, t: e.b + 2, b: e.b + 11 });
    }
    doc.setTitle(DOC_TITLE); doc.setModificationDate(t);
    pdfFile = new File([await doc.save()], FILE_NAME, { type: 'application/pdf' });
    document.body.classList.add('fin');
    $('flow').style.display = 'none'; $('done').style.display = 'block'; $('jump').classList.add('hide');
    step(3); scrollTo(0, 0);
    if (!(navigator.canShare && navigator.canShare({ files: [pdfFile] }))) {
      $('share').style.display = 'none'; $('dl').className = 'wa';
      $('shareNote').innerHTML = $('shareNote').dataset.fallback;
    }
  } catch (err) {
    console.error(err);
    $('msg').textContent = 'משהו השתבש ביצירת הקובץ. נסו שוב, ואם זה חוזר – פנו אלינו בטלפון 04-8750205.';
  }
  btn.disabled = false; btn.textContent = 'יצירת החוזה החתום';
});
$('share').addEventListener('click', async () => {
  if (!pdfFile) return;
  try { await navigator.share({ files: [pdfFile], title: 'חוזה חתום', text: SHARE_TEXT }); }
  catch (e) { if (e.name !== 'AbortError') $('dl').click(); }
});
$('dl').addEventListener('click', () => {
  if (!pdfFile) return;
  const u = URL.createObjectURL(pdfFile), a = document.createElement('a');
  a.href = u; a.download = FILE_NAME; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
});
$('back').addEventListener('click', () => { document.body.classList.remove('fin'); $('done').style.display = 'none'; $('flow').style.display = ''; $('sign').scrollIntoView(); });
}

// node render.js in.html out.pdf  (reads in.html.hf.json)
const fs=require('fs'); const {chromium}=require('playwright');
(async()=>{const [i,o]=process.argv.slice(2); const hf=JSON.parse(fs.readFileSync(i+'.hf.json','utf8'));
const b=await chromium.launch(); const p=await b.newPage(); await p.goto('file://'+i); await p.waitForLoadState('networkidle');
await p.pdf({path:o,format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:hf.header,footerTemplate:hf.footer,margin:{top:'30mm',bottom:'22mm',left:'20mm',right:'20mm'},preferCSSPageSize:false});
await b.close();})();

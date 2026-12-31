// Demo numbers, data saved by the first design, and an accessibility pass. Run: node tests/design.test.js
const {chromium}=require('playwright');const path=require('path');
const U=require('url').pathToFileURL(path.join(__dirname,'..','index.html')).href;let fail=0;
const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)fail++;console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(a)+' expected '+JSON.stringify(b))};
const audit=()=>{const out=[],lum=c=>{const f=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=s=>{cv.clearRect(0,0,1,1);cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
 for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect(),st=getComputedStyle(e);if(!r.width||st.visibility==='hidden'||st.clipPath!=='none'||e.closest('.sr,:disabled,[aria-hidden=true]'))continue;
  if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){let b=e,stack=[],grad=false;while(b){const s=getComputedStyle(b);if(s.backgroundImage!=='none'&&/gradient/.test(s.backgroundImage)){const m=s.backgroundImage.match(/(rgba?|color)\([^)]*\)/g),fg=lum(rgb(st.color));stack.push(m.sort((x,y)=>Math.abs(lum(rgb(x))-fg)-Math.abs(lum(rgb(y))-fg))[0]);break}const c=rgb(s.backgroundColor);if(c[3])stack.push(s.backgroundColor);if(c[3]===1)break;b=b.parentElement}
   let bg=[255,255,255];for(const c of stack.reverse()){const x=rgb(c);bg=bg.map((v,i)=>v*(1-x[3])+x[i]*x[3])}
   const a=lum(rgb(st.color)),z=lum(bg),k=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),big=parseFloat(st.fontSize)>=24;if(k<(big?3:4.5))out.push(`contrast ${k.toFixed(2)} .${e.className} "${e.textContent.trim().slice(0,20)}"`);
   if(parseFloat(st.fontSize)<12)out.push('small text '+e.textContent.slice(0,20));
   const fam=st.fontFamily.split(',')[0].replace(/"/g,''),want=e.matches('.logo b,.hero h2,.hero .hp b')?'Fraunces':e.matches('.id,textarea')?'ui-monospace':'Inter';if(fam!==want)out.push(`font ${fam} .${e.className} "${e.textContent.trim().slice(0,20)}"`);
   if(!['400','500','600','700'].includes(st.fontWeight)||st.fontStyle!=='normal'||!/tabular/.test(st.fontVariantNumeric))out.push('type rule .'+e.className);if(e.scrollWidth>e.clientWidth+1&&st.display!=='inline'&&e.clientWidth&&!e.matches('.prog,.col,.col *,.chips,.stack thead *'))out.push('text cut #'+e.id+' .'+e.className+' '+e.textContent.trim().slice(0,20))}
  if(e.matches('button,label.ck,input:not([type=checkbox]),summary')&&(r.height<43.5||(r.width<43.5&&!e.matches('.col'))))out.push(`target ${Math.round(r.width)}x${Math.round(r.height)} #${e.id}`);
  if(e.matches('button,input')&&!(e.textContent.trim()||e.ariaLabel||e.labels?.length||e.type==='file'))out.push('no name #'+e.id)}
 return[...new Set(out)]};
{ // every font setting outside the tokens must point at a token
 const css=require('fs').readFileSync(path.join(__dirname,'..','index.html'),'utf8'),st=css.slice(css.indexOf('<style>'),css.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g,'').replace(/:root\{[^}]*\}|@font-face\{[^}]*\}/g,'');
 const bad=[...st.matchAll(/[{;]\s*((?:font|font-size|font-weight|font-family|letter-spacing):[^;}]*)/g)].map(m=>m[1]).filter(d=>!/^[a-z-]+:var\(--(t|w|ls)-[a-z0-9]+\)$/.test(d));
 eq('no hardcoded type in the styles',bad,[]);eq('no hardcoded type in the script',css.slice(css.indexOf('<script>')).match(/font-(size|weight|family)|font:/g),null)}
(async()=>{const b=await chromium.launch();
const page=async(w,h=844)=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await c.newPage();p.on('pageerror',e=>{fail++;console.log('PAGEERROR',e.message)});await p.clock.setFixedTime(new Date('2026-12-31T10:00:00'));return p};
const nums=p=>p.evaluate(()=>['n','d0','d1','d2','f','p','w1','w2','w3'].map(k=>+document.querySelector(`[data-n=${k}]`).textContent));
await Promise.all([360,390,768,1024,1440].map(async w=>{const p=await page(w);await p.goto(U);await p.click('#e-demo');
 if([360,1440].includes(w))eq(w+' type scale',await p.evaluate(()=>['.hp b','h1','.kpi .big','.card h2','.kpi .lbl','body'].map(q=>getComputedStyle(document.querySelector(q)).fontSize)),w<700?['34px','24px','30px','16px','12px','15px']:['44px','28px','36px','16px','12px','15px']);
 eq(w+' demo numbers',await nums(p),[104,104,96,90,86,18,8,6,4]);
 for(const v of ['dashboard','paintings','reports','backup']){await p.click('#nav-'+v);eq(`${w} ${v} audit`,await p.evaluate(audit),[]);eq(`${w} ${v} no sideways scroll`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}
 await p.click('#nav-reports');for(const t of 'wm'){await p.click('#tab-'+t);eq(`${w} ${t} audit`,await p.evaluate(audit),[]);eq(`${w} ${t} no sideways scroll`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}
 await p.click('#nav-paintings');eq(w+' starts at the first',await p.textContent('.row .id'),'MP-001');await p.click('#ord-n');await p.click('#c104');await p.click('#c99');eq(w+' bulk bar audit',await p.evaluate(audit),[]);eq(w+' button labels fit',await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+1&&!b.matches('.prog,.col')).map(b=>b.id)),[]);await p.click('#bx');
 await p.click('#dh');eq(w+' demo notice hides, status says demo',[await p.locator('#cd').count(),await p.textContent('#stat')],[0,'Demo data'])}));
// data written by the first design, exact shape
const p=await page(1440);const it=(n,d)=>({n,name:'Fish '+n,size:'A4',start:'2026-12-01',d,u:5});
const old={epoch:'abc',prev:null,synced:false,items:{1:it(1,['2026-12-01','2026-12-02','2026-12-03','2026-12-04']),2:it(2,['2026-12-05','','','']),3:{n:3,x:1,u:6}},set:{t:[2,0,0],bk:'2026-12-10',u:4},dirty:{},md:false};
await p.addInitScript(o=>localStorage.getItem('mithila-tracker-v1')||localStorage.setItem('mithila-tracker-v1',o),JSON.stringify(old));await p.goto(U);
eq('old data loads',await nums(p),[2,2,1,1,1,1,1,0,0]);eq('old data not rewritten',await p.evaluate(()=>localStorage.getItem('mithila-tracker-v1')),JSON.stringify(old));eq('name',await p.title(),'Mithilika');
await p.keyboard.press('Tab');await p.fill('#gq','fish 2');eq('global search opens list',[await p.inputValue('#q'),await p.locator('.row').count()],['fish 2',1]);
await p.fill('#q','');await p.hover('.row >> nth=0');await p.click('#x2');await p.click('#ayes');eq('row delete',await p.locator('.row').count(),1);await p.click('#tu');eq('row delete undone',await p.locator('.row').count(),2);
await b.close();console.log('failures',fail);process.exitCode=fail?1:0})();

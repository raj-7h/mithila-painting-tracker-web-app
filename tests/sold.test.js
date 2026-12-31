// Mark Sold. Run: node tests/sold.test.js [folder for screenshots]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
// served over http: Chromium can drop localStorage on reload of a file:// page that uses an init script
const srv=require('http').createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);return r.end()}r.setHeader('content-type','text/html');r.end(fs.readFileSync(path.join(__dirname,'..','index.html')))}).listen(0),U=`http://localhost:${srv.address().port}/`,SHOT=process.argv[2];let fail=0;
const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)fail++;console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(a)+' expected '+JSON.stringify(b))};
const T='2026-12-31',store=(L)=>JSON.stringify({epoch:'old',prev:null,synced:false,items:Object.fromEntries(L.map((x,i)=>[i+1,{n:i+1,name:'Fish',size:x.size,start:'2026-10-01',d:x.d||['','','',''],u:5}])),set:{t:[2,0,0],bk:'',u:4},dirty:{},md:false});
const done=d=>[d,d,d,d],many=(n,o)=>Array.from({length:n},()=>o);
(async()=>{const b=await chromium.launch();
const open=async(items,pap,w=402,h=874)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true}),p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>{fail++;console.log('PAGEERROR',e.message)});await p.clock.setFixedTime(new Date(T+'T10:00:00'));
 await p.addInitScript(([a,q])=>{if(localStorage.seeded)return;localStorage.seeded=1;if(a)localStorage.setItem('mithila-tracker-v1',a);if(q)localStorage.setItem('mithila-paper-v1',q)},[items&&store(items),pap&&JSON.stringify(pap)]);await p.goto(U);return p};
const P=(fed,rate)=>({set:{l:30,w:22,rate,u:1},log:fed?{a:{id:'a',q:fed,date:'2026-10-01',note:'',x:0,u:1}}:{},hid:false,dirty:false});
const go=(p,v)=>p.click('#nav-'+v),left=async p=>{await go(p,'dashboard');return p.textContent('#pleft')},val=async p=>{await go(p,'dashboard');return p.textContent('#pval')};
const shot=(p,n,o={})=>SHOT&&p.screenshot({path:`${SHOT}/so-${n}.png`,...o});
const txt=async(p,q)=>(await p.textContent(q)).replace(/\s+/g,' ').trim(),items=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mithila-tracker-v1')).items);
const L32=n=>many(n,{size:'32-piece size',d:done('2026-12-20')});
const jobs=[
// sell half, then the rest, undo
async()=>{const p=await open(L32(32),P(10,1200));eq('before',[await val(p),await p.locator('#psold').count()],['₹1,200',0]);
 await go(p,'paintings');await p.click('#f-4');await shot(p,'finished');for(let i=1;i<=16;i++)await p.click('#c'+i);await shot(p,'bulk');await p.click('#bsell');
 eq('summary',await txt(p,'#calc'),'16 paintings • 0.50 full sheets • ₹600 — mark as sold?');await p.fill('#sby','Asha & <b>Co</b>');await shot(p,'sheet');await p.click('#sellgo');
 eq('half sold',[await val(p),await txt(p,'#psold'),await left(p)],['₹600','Sold so far: ₹600, 16 paintings','9.00']);await p.reload();eq('after refresh',await val(p),'₹600');
 await go(p,'paintings');eq('chips',[await p.textContent('#f-4 b'),await p.textContent('#f-sold b'),await p.textContent('#f-all b')],['16','16','32']);
 await p.click('#f-4');await p.click('#sa');await p.click('#bsell');await p.click('#sellgo');eq('all sold is exactly zero',[await val(p),await txt(p,'#psold'),await p.textContent('#pfin'),await left(p)],['₹0','Sold so far: ₹1,200, 32 paintings','32','9.00']);await shot(p,'zero');
 await p.click('#tu');await p.waitForTimeout(50);eq('undo sale from the message',await val(p),'₹600');
 await go(p,'paintings');await p.click('#f-sold');await shot(p,'list');const it=(await items(p))[1];eq('saved with the painting',[it.sd,it.sa,it.sb,it.size,it.d.length],[T,37.5,'Asha & <b>Co</b>','32-piece size',4]);
 await p.click('#i1');eq('note is text',await p.locator('#soldbox b b').count(),0);await shot(p,'one');eq('cannot undo Finished or finish again',[await p.locator('#und').count(),await p.locator('#osell').count(),await p.locator('#o-go').count()],[0,0,0]);
 await p.click('#unsold');await p.click('#sx');eq('undo sold: amount is back',[await val(p),await txt(p,'#psold')],['₹637.50','Sold so far: ₹562.50, 15 paintings']);
 await go(p,'paintings');await p.click('#f-sold');await p.click('#sa');await p.click('#bun');eq('undo sold in bulk',[await val(p),await p.locator('#psold').count()],['₹1,200',0]);
 await go(p,'paintings');await p.fill('#q','asha');eq('undone sale leaves nothing behind',await p.locator('.row').count(),0);},
// the amount is fixed on the day of sale
async()=>{const p=await open(L32(64),P(10,1200));await go(p,'paintings');for(let i=33;i<=64;i++)await p.click('#c'+i);await p.click('#bsell');await p.click('#sellgo');
 await go(p,'backup');await p.click('#s-rate');await p.fill('#rate','2400');await p.click('#ratego');eq('rate change: only unsold moves',[await val(p),await txt(p,'#psold')],['₹2,400','Sold so far: ₹1,200, 32 paintings']);
 await go(p,'paintings');await p.click('#f-sold');await p.click('#i33');await p.click('#sale');await p.fill('#sby','Ravi');await p.fill('#sdate','2026-12-22');await p.click('#sellgo');const it=(await items(p))[33];eq('edit sale keeps amount',[it.sd,it.sa,it.sb],['2026-12-22',37.5,'Ravi']);
 await p.click('#i33');await p.click('#szmp');await p.click('#sz2');await p.click('#osv');eq('size edit keeps sold amount',(await items(p))[33].sa,37.5);await p.click('#tu');
 await go(p,'reports');await p.click('#tab-m');eq('month: value and sold',await p.evaluate(()=>[...document.querySelectorAll('tbody tr:first-child .earn')].map(e=>e.textContent)),['₹3,600','₹1,20032 sold']);eq('lifetime',[await p.textContent('#rsold'),await p.textContent('#runsold')],['₹1,200','₹2,400']);await shot(p,'month',{fullPage:true});
 await go(p,'paintings');await p.click('#f-sold');await p.click('#i33');await p.click('#odel');eq('delete warns about sold total',/1 is sold: ₹37.50 also leaves/.test(await txt(p,'#sheet')),true);await p.click('#ano');},
// who can be sold, and when
async()=>{const p=await open([{size:'32-piece size',d:done('2026-12-20')},{size:'32-piece size',d:[T,T,T,'']},{size:'',d:done('2026-12-20')},{size:'2-piece size',d:done('2026-12-28')}],P(10,1200));await go(p,'paintings');
 eq('unfinished has no Sold button',await p.getAttribute('#g2','data-a'),'mark');await p.click('#c2');eq('nor in bulk',await p.locator('#bsell').count(),0);await p.click('#c1');await p.click('#c3');await p.click('#c4');eq('mixed keeps stage button first',[await p.textContent('#bsell'),await p.locator('#bm').count()],['Mark Sold (3)',1]);await shot(p,'mixed');await p.click('#bsell');
 eq('only finished with a size',[await txt(p,'#calc'),/1 painting has no size/.test(await txt(p,'#sheet'))],['2 paintings • 0.53 full sheets • ₹637.50 — mark as sold?',true]);await p.fill('#sdate','2026-12-25');await p.dispatchEvent('#sdate','change');eq('not before it was finished',[await p.isDisabled('#sellgo'),/MP-004 was finished on 28 Dec/.test(await txt(p,'#sheet'))],[true,true]);await shot(p,'warn');await p.fill('#sdate','2026-12-29');await p.dispatchEvent('#sdate','change');await p.click('#sellgo');
 const i=await items(p);eq('right ones sold',[1,2,3,4].map(n=>i[n].sd||''),['2026-12-29','','','2026-12-29']);await p.click('#i1');eq('finish date stops at the sale',await p.getAttribute('#sg3','max'),'2026-12-29');
 const q=await open(L32(2),P(10,0));await go(q,'paintings');await q.click('#g1');eq('no price: cannot sell at zero',[await q.isDisabled('#sellgo'),await q.locator('#sellrt').count()],[true,1]);await q.click('#sellrt');await q.fill('#rate','1200');await q.click('#ratego');eq('set rate, back to the sale',[await q.isDisabled('#sellgo'),/₹37.50/.test(await txt(q,'#calc'))],[false,true]);},
// backup, import, reset, files, odd fractions, demo
async()=>{const p=await open([...many(7,{size:'7-piece size',d:done('2026-12-20')}),...L32(1)],P(10,1200));await go(p,'paintings');for(let i=1;i<=7;i++)await p.click('#c'+i);await p.click('#bsell');await p.fill('#sby','=Mela');await p.click('#sellgo');eq('sevenths add up',[await val(p),await txt(p,'#psold')],['₹37.50','Sold so far: ₹1,200, 7 paintings']);
 await go(p,'backup');const file=async q=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(q)]);return fs.readFileSync(await d.path(),'utf8')};const bak=await file('#ex'),b1=JSON.parse(bak).paintings[0];eq('backup has the sale',[b1.soldDate,b1.soldAmount,b1.soldNote],[T,171.428571,'=Mela']);
 const l=(await file('#csp')).split('\r\n')[1];eq('list file',l.endsWith("171.43,2026-12-31,171.43,'=Mela"),true);eq('report file',(await file('#cs')).split('\r\n')[1].endsWith(',7,1200'),true);
 await p.click('#rs');await p.click('#ayes');const imp=async t=>{await p.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(t)});};await imp(bak);await p.click('#ayes');eq('restored',[await val(p),await txt(p,'#psold')],['₹37.50','Sold so far: ₹1,200, 7 paintings']);
 const j=JSON.parse(bak);j.paintings[0].soldDate='2026-12-01';await imp(JSON.stringify(j));await p.waitForFunction(()=>/damaged/.test(document.getElementById('toast').textContent)).catch(()=>{});eq('damaged sale refused',/sale of MP-001 in the backup is damaged/.test(await p.textContent('#toast')),true);for(const x of j.paintings){delete x.soldDate;delete x.soldAmount;delete x.soldNote}await imp(JSON.stringify(j));await p.click('#ayes');eq('older backup',await val(p),'₹1,237.50');
 const was=JSON.stringify(await items(p));await go(p,'backup');await p.click('#do');eq('demo has sales',await p.locator('#psold').count(),1);await p.click('#cd');eq('mine untouched',JSON.stringify(await items(p)),was);},
// pictures and fit
async()=>{await Promise.all([[1440,900],[1024,800],[768,900],[402,874],[360,740]].map(async([w,h])=>{const p=await open(null,null,w,h);await p.click('#e-demo');for(const v of ['dashboard','paintings','reports']){await go(p,v);if(v==='reports')await p.click('#tab-m');if(v==='paintings'){const n=await p.evaluate(()=>{const f=[...document.querySelectorAll('.row')];return f.find(r=>r.querySelector('.sell')).querySelector('input').id});await p.click('#'+n)}await p.evaluate(()=>document.getElementById('toast').innerHTML='');eq(`${w} ${v} fits`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await shot(p,`${w}-${v}`,{fullPage:v!=='paintings'})}}))}];
await Promise.all(jobs.map((f,i)=>f().catch(e=>{fail++;console.log('FAIL job',i,e.message.split('\n').slice(0,3).join(' '),e.stack.match(/sold.test.js:\d+:\d+/g)?.[0])})));
await b.close();srv.close();console.log('failures',fail);process.exitCode=fail?1:0})();

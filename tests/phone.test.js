// iPhone 16 Pro: notch, home bar and keyboard. Run: node tests/phone.test.js [folder for screenshots]
// Chromium stands in for Safari, and the keyboard is simulated the way iOS reports it: the page keeps its size, only visualViewport shrinks.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),http=require('http');
const R=path.join(__dirname,'..'),U=require('url').pathToFileURL(path.join(R,'index.html')).href,SHOT=process.argv[2];let fail=0;
const ok=(n,a,x='')=>{if(!a)fail++;console.log(a?'ok  ':'FAIL',n,a?'':JSON.stringify(x))};
const fakeVV=()=>{const t=new EventTarget(),s={cut:0,off:0};Object.defineProperties(t,{width:{get:()=>innerWidth},height:{get:()=>innerHeight-s.cut},offsetTop:{get:()=>s.off},offsetLeft:{get:()=>0},scale:{get:()=>1}});
 Object.defineProperty(window,'visualViewport',{value:t});window.__kb=(cut,off=0)=>{s.cut=cut;s.off=off;t.dispatchEvent(new Event('resize'))}};
(async()=>{const b=await chromium.launch();
const open=async(w,h,safe)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:2}),p=await c.newPage();p.on('pageerror',e=>{fail++;console.log('PAGEERROR',e.message)});
 await p.clock.setFixedTime(new Date('2026-12-31T10:00:00'));await p.addInitScript(fakeVV);await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets:safe});await p.goto(U);return p};
const box=(p,q)=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return{t:r.top,b:r.bottom,l:r.left,r:r.right,h:r.height}},q);
const seen=(p,q)=>p.evaluate(q=>{const e=document.querySelector(q),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!h&&(h===e||e.contains(h)||h.contains(e))},q);
const H=874,W=402,KB=336,top=H-KB;
for(const [name,safe] of [['safari',{top:0,bottom:34,left:0,right:0}],['installed',{top:62,bottom:34,left:0,right:0}]]){
 const p=await open(W,H,safe),shot=async n=>SHOT&&p.screenshot({path:`${SHOT}/ph-${name}-${n}.png`}),key=async(on,off=0)=>{await p.evaluate(([c,o])=>__kb(c,o),[on?KB:0,off]);await p.waitForTimeout(100)};
 // iOS shows the keyboard over the page: paint a stand-in so screenshots read right
 const paint=on=>p.evaluate(([on,k])=>{document.getElementById('__k')?.remove();if(on){const d=document.createElement('div');d.id='__k';d.popover='manual';d.style.cssText=`position:fixed;inset:auto 0 0;width:100%;height:${k}px;margin:0;border:0;background:#D1D3D9;pointer-events:none`;document.body.append(d);d.showPopover()}},[on,KB]);
 await p.click('#e-demo');let n=await box(p,'nav');ok(name+' bar clears the home bar',n.b<=H-20&&n.b>=H-40,n);ok(name+' title clears the notch',(await box(p,'h1')).t>=safe.top);
 for(const v of ['dashboard','paintings','reports','backup']){await p.click('#nav-'+v);await shot(v);ok(`${name} ${v} fits`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.evaluate(()=>scrollTo(0,1e6));await p.waitForTimeout(60);const e=await p.evaluate(()=>document.querySelector('main').getBoundingClientRect().bottom);n=await box(p,'nav');ok(`${name} ${v} end is not under the bar`,e<=n.t,[e,n.t])}
 await p.click('#nav-paintings');await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(60);ok(name+' search sticks below the notch',(await box(p,'.tools .sea')).t>=safe.top-1);
 // every small text field would make Safari zoom in
 const small=()=>p.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(e=>e.id));
 ok(name+' no zoom, list',!(await small()).length,await small());
 await p.focus('#q');await key(1);ok(name+' bar hides while typing',await p.evaluate(()=>getComputedStyle(document.querySelector('nav')).visibility)==='hidden');await p.keyboard.press('Enter');ok(name+' search key puts keyboard away',await p.evaluate(()=>document.activeElement.id!=='q'));await key(0);ok(name+' bar comes back',await p.evaluate(()=>getComputedStyle(document.querySelector('nav')).visibility)==='visible');
 // sheets
 const sheet=async(what,field,btn,off)=>{await p.focus(field);await key(1,off);const s=await box(p,'#sheet'),f=await box(p,field),g=await box(p,btn),lo=top+off;
  ok(`${name} ${what} sheet sits above keyboard`,Math.abs(s.b-lo)<2&&s.t>=off,s);ok(`${name} ${what} field visible`,f.t>=s.t&&f.b<=lo&&await seen(p,field),[f,s]);if(btn)ok(`${name} ${what} button reachable`,g.b<=lo&&await seen(p,btn),g);ok(`${name} ${what} no zoom`,!(await small()).length)};
 await p.click('#fab');await shot('add');
 for(const [f,o] of [['#aq',0],['#an',0],['#szl',120]]){await sheet('add '+f,f,'#ago',o)}await key(1);await paint(1);await shot('add-kb');await paint(0);
 await p.evaluate(()=>{window.__f=document.querySelector('#aq')});await p.fill('#aq','');await p.focus('#aq');await p.keyboard.type('25');ok(name+' field survives typing',await p.evaluate(()=>__f===document.activeElement&&__f.value==='25'&&document.querySelector('#ago').textContent.includes('129')));await key(0);await p.click('#sx');
 await p.click('#tb-upd');await shot('upd');for(const i of [1,2,3])await sheet('update '+i,'#u'+i,'#usv',0);await p.evaluate(()=>{window.__f=document.activeElement});await p.keyboard.type('3');ok(name+' count survives typing',await p.evaluate(()=>__f===document.activeElement&&__f.value==='3'));await paint(1);await shot('upd-kb');await paint(0);await key(0);
 ok(name+' sheet returns to the bottom',Math.abs((await box(p,'#sheet')).b-H)<1);await p.mouse.click(200,safe.top+4);
 ok(name+' tap outside closes',!(await p.evaluate(()=>document.querySelector('#dlg').open)));
 await p.click('.row .info');await shot('one');await sheet('edit name','#en','#osv',0);await sheet('edit size','#szl','#osv',0);await paint(1);await shot('one-kb');await paint(0);await key(0);await p.click('#sx');
 await p.click('#nav-backup');await p.click('#cd');await p.click('details summary');ok(name+' no zoom, settings',!(await small()).length,await small());await p.context().close()}
// on its side
{const p=await open(874,402,{top:0,bottom:21,left:62,right:62});await p.click('#e-demo');for(const v of ['dashboard','paintings','reports','backup']){await p.click('#nav-'+v);ok('sideways '+v,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&(await box(p,'main')).l>=62&&(await box(p,'main')).r<=812);SHOT&&await p.screenshot({path:`${SHOT}/ph-side-${v}.png`})}
 await p.click('#fab');await p.focus('#an');await p.evaluate(()=>__kb(200));await p.waitForTimeout(100);const f=await box(p,'#an');ok('sideways typing',f.b<=202&&await seen(p,'#an'),f)}
// installable, and opens with no internet
{const T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'},srv=http.createServer((q,r)=>{const f=path.join(R,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||''});r.end(fs.readFileSync(f))}).listen(0);
 const port=srv.address().port,c=await b.newContext(),p=await c.newPage(),u=`http://localhost:${port}/`;await p.goto(u);const m=await (await p.request.get(u+'manifest.webmanifest')).json();ok('manifest',m.display==='standalone'&&m.short_name==='Mithilika');
 const refs=await p.evaluate(()=>[...document.querySelectorAll('link[rel^=apple],link[rel=manifest]')].map(l=>l.href));for(const x of [...refs,...m.icons.map(i=>u+i.src)])if((await p.request.get(x)).status()!==200)ok('missing '+x,false);
 await p.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;await new Promise(r=>setTimeout(r,500))});await p.reload();srv.close();srv.closeAllConnections();await c.setOffline(true);await p.reload();ok('opens offline',await p.locator('#e-demo').count()===1);}
await b.close();console.log('failures',fail);process.exitCode=fail?1:0})();

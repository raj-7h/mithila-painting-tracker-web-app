// End-to-end checks. Needs Playwright with Chromium. Run: node tests/app.test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const S=fs.mkdtempSync(path.join(require('os').tmpdir(),'mithila-')); // screenshots go here
let fail=0;const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)fail++;console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(a)+' expected '+JSON.stringify(b))};
const URL_=require('url').pathToFileURL(path.join(__dirname,'..','index.html')).href;
// fake account store, shared through node, with merge semantics
const mock=()=>{window.__cb=[];const wrap=()=>{const all=JSON.parse(window.__dump||'{}');return{docs:Object.keys(all).sort().map(id=>({id,exists:true,data:()=>all[id]})),metadata:{fromCache:false}}};
 window.__push=j=>{window.__dump=j;window.__cb.forEach(f=>f(wrap()))};
 const mk=id=>({get:async()=>({exists:id in JSON.parse(await __db('all')),data(){}}),set:async d=>{await __db('set',id,JSON.stringify(d))},update:async d=>{const r=await __db('update',id,JSON.stringify(d));if(r==='no')throw{code:'invalid_argument'}},delete:async()=>{await __db('del',id)}});
 window.claude={use:async n=>n==='user'?{id:async()=>'u1'}:n==='db'?{collection:p=>({doc:mk,onSnapshot(f){window.__cb.push(f);__db('all').then(j=>{window.__dump=j;f(wrap())})}})}:n==='downloads'?{save:async o=>{await __save(o.filename,o.data);return{status:'saved'}}}:null}};
(async()=>{
const b=await chromium.launch();
const mkctx=async(o={},db)=>{const c=await b.newContext({viewport:{width:375,height:740},hasTouch:true,...o});if(db){
 await c.exposeFunction('__save',(f,d)=>{db.saved=[f,d]});
 const merge=(a,b)=>{for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?merge(a[k],b[k]):b[k];return a};
 await c.exposeFunction('__db',async(op,id,j)=>{if(op==='all')return JSON.stringify(db.d);db.w=(db.w||0)+1;if(op==='set')db.d[id]=JSON.parse(j);if(op==='del')delete db.d[id];if(op==='update'){if(!db.d[id])return'no';merge(db.d[id],JSON.parse(j))}
  for(const p of db.pages)if(!p.isClosed())p.evaluate(x=>window.__push&&__push(x),JSON.stringify(db.d)).catch(()=>{});return'ok'});
 await c.addInitScript(mock)}
 const p=await c.newPage();if(db)db.pages.push(p);p.on('pageerror',e=>{fail++;console.log('PAGEERROR',e.message)});p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&console.log('CONSOLE',m.text()));return p};
const dash=async p=>{await p.waitForTimeout(550);return p.evaluate(()=>{const g=k=>+document.querySelector(`[data-n=${k}]`)?.textContent;return{n:g('n'),f:g('f'),p:g('p'),c:g('w1'),b:g('w2'),fi:g('w3'),t:[0,1,2,3].map(i=>g('t'+i)),bn:document.querySelector('.pend .tag')?.closest('.lab').textContent}})};
const day=async(p)=>p.evaluate(()=>[...document.querySelectorAll('#daytab .rc')].map(r=>{const d=+r.querySelector('.big').textContent,t=[...r.querySelectorAll('p')].find(x=>/^Total so far/.test(x.textContent));return[d,t?+t.querySelector('b').textContent:d]}));
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA')};
const over=async(p,n)=>eq('no sideways scroll '+n,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
const db={d:{},pages:[]};let p=await mkctx({},db);await p.goto(URL_);await p.waitForTimeout(400);
await p.screenshot({path:S+'/empty.png'});
await p.click('#e-add');await p.screenshot({path:S+'/add.png'});await p.click('#ago');
eq('bulk add ids',Object.keys((await dash(p),db.d)).length>0,true);
await p.click('#b-upd');for(const [i,v] of [[0,10],[1,6],[2,4],[3,3]])await p.fill('#u'+i,String(v));
await p.screenshot({path:S+'/upd.png'});await p.click('#usv');
eq('exact case',await dash(p),{n:10,f:3,p:7,c:4,b:2,fi:1,t:[10,6,4,3],bn:'To color Bottleneck'});
await p.click('#tu');eq('undo update',(await dash(p)).p,10);
await p.click('#b-upd');for(const [i,v] of [[0,10],[1,6],[2,4],[3,3]])await p.fill('#u'+i,String(v));await p.click('#usv');await dash(p);await p.waitForTimeout(700);
await p.evaluate(()=>document.getElementById('toast').innerHTML='');await p.screenshot({path:S+'/dash.png',fullPage:true});await over(p,'dash');
await p.reload();eq('after reopening',await dash(p),{n:10,f:3,p:7,c:4,b:2,fi:1,t:[10,6,4,3],bn:'To color Bottleneck'});
// second device, no local data
let p2=await mkctx({viewport:{width:1280,height:900}},db);await p2.goto(URL_);eq('second device same data',(await dash(p2)).p,7);await p2.screenshot({path:S+'/desk.png',fullPage:true});
// list: one tap, undo, bulk
await p.click('#nav-paintings');await p.click('#f-1');eq('chip count',await p.textContent('#f-1'),'To color 4');
await p.click('.go >> nth=0');await p.waitForTimeout(600);eq('one tap',await p.textContent('#f-1'),'To color 3');await over(p,'list');
await p.waitForTimeout(900);await p2.waitForTimeout(300);eq('live on other device',(await dash(p2)).c,3);
await p.click('#tu');await p.waitForTimeout(200);eq('undo tap',await p.textContent('#f-1'),'To color 4');
await p.click('#f-all');await p.click('#c7');await p.click('#c5');await p.click('#c4');await p.screenshot({path:S+'/bulk.png'});await p.click('#bm');await p.waitForTimeout(200);
eq('bulk mixed',await p.evaluate(()=>['1','2','3','4'].map(i=>+document.querySelector('#f-'+i+' b').textContent)),[3,2,1,4]);await p.click('#tu');
eq('bulk undone',await p.evaluate(()=>['1','2','3','4'].map(i=>+document.querySelector('#f-'+i+' b').textContent)),[4,2,1,3]);
// detail undo & date guards
await p.click('#i1');await p.screenshot({path:S+'/one.png'});await p.click('#und');eq('stage undo',await p.locator('.stg .m.y').count(),3);await p.click('#o-go');await p.fill('#sg3',iso(-3)).catch(()=>{});eq('date before previous stage refused',/must be between/.test(await p.textContent('#oerr')),true);await p.click('#sx');
await p.click('#c8');await p.click('#bdt');await p.fill('#sdate',iso(-2));await p.click('#ddone');await p.click('#bm');eq('early date refused',/was sketched on/.test(await p.textContent('#toast')),true);await p.click('#bx');
// back-dated
await p.click('#nav-dashboard');await p.click('#b-add');await p.fill('#aq','5');await p.fill('#an','<b>Fish</b>');await p.click('#ago');await p.click('#b-upd');
await p.fill('#sdate',iso(-40));for(const i of [0,1,2,3])await p.fill('#u'+i,'5');await p.click('#usv');const dd=await dash(p);
eq('backdated not today',[dd.t,dd.n,dd.f],[[10,6,4,3],15,8]);
await p.click('#nav-reports');eq('today cumulative',await day(p),[[10,15],[6,11],[4,9],[3,8]]);
await p.screenshot({path:S+'/rep.png',fullPage:true});await over(p,'reports');
await p.fill('#rd',iso(-40));await p.dispatchEvent('#rd','change');eq('backdated day',await day(p),[[5,5],[5,5],[5,5],[5,5]]);
await p.fill('#rd',iso(-1));await p.dispatchEvent('#rd','change');eq('yesterday carries total',await day(p),[[0,5],[0,5],[0,5],[0,5]]);
await p.fill('#rd',iso(-41));await p.dispatchEvent('#rd','change');eq('before first day',await day(p),[[0,0],[0,0],[0,0],[0,0]]);
const dt=new Date(iso(-40)+'T12:00');const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const mon=new Date(dt);mon.setDate(mon.getDate()-(mon.getDay()+6)%7);
const row=(s)=>p.evaluate(s=>[...document.querySelectorAll('tbody tr')].filter(r=>r.cells[0].textContent.startsWith(s)).map(r=>[...r.querySelectorAll('td b')].slice(1).map(b=>parseInt(b.textContent)))[0],s);
await p.click('#tab-w');eq('backdated week',await row(mon.getDate()+' '+M[mon.getMonth()]),[5,5,5,5,0]);await p.screenshot({path:S+'/week.png',fullPage:true});await over(p,'weekly');
await p.click('#tab-m');eq('backdated month',(await row(M[dt.getMonth()])).slice(0,4),[5,5,5,5]);eq('this month',await row(M[new Date().getMonth()]),[10,6,4,3,7]);
// backup round trip
await p.click('#nav-backup');await over(p,'settings');await p.fill('#t1','12');await p.dispatchEvent('#t1','change');await p.click('#ex');await p.waitForTimeout(200);const bak=db.saved[1];
await p.click('#cs');await p.waitForTimeout(100);console.log(db.saved[1].split('\r\n').slice(0,2).join('\n'));await p.screenshot({path:S+'/set.png',fullPage:true});
await p.click('#rs');await p.screenshot({path:S+'/reset.png'});await p.click('#ayes');await p.click('#nav-dashboard');eq('reset',await p.locator('#e-add').count(),1);await p.waitForTimeout(900);
eq('reset reached other device',await p2.locator('#e-add').count(),1);eq('old docs cleaned',Object.keys(db.d),['meta']);
await p.click('#nav-backup');await p.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(bak)});await p.click('#ayes');await p.waitForTimeout(900);await p.click('#ex');await p.waitForTimeout(200);
const strip=s=>{const j=JSON.parse(s);delete j.exportedAt;return j};eq('import restores exactly',strip(db.saved[1]),strip(bak));
await p.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await p.waitForTimeout(100);eq('bad file refused',/not a backup/.test(await p.textContent('#toast')),true);
await p.waitForTimeout(1200);const w0=db.w;await p.waitForTimeout(1200);eq('no idle write loop',db.w,w0);
// paper stock and price reach the other device
await p.click('#s-stk');await p.fill('#sq','12.5');await p.click('#sgo');await p.click('#s-rate');await p.fill('#rate','1200');await p.click('#ratego');await p.waitForTimeout(1200);await p2.click('#nav-backup');
eq('stock and price sync',[await p2.textContent('#sfed'),await p2.textContent('#srate')],['12.50','₹1,200']);await p2.click('#s-give');await p2.fill('#sq','2');await p2.click('#sgo');await p2.waitForTimeout(1200);eq('paper given syncs',await p.textContent('#sleft'),'10.50');await p2.click('.card:has(#s-give) [data-a=stkDel]');await p2.waitForTimeout(500);await p2.click('.hist [data-a=stkDel] >> nth=0');await p2.waitForTimeout(1200);eq('stock delete syncs back',await p.textContent('#sfed'),'0.00');const w1=db.w;await p.waitForTimeout(900);eq('no stock write loop',db.w,w1);
// a sale, and undoing it, reach the other device
await p2.click('#nav-paintings');await p2.click('#f-4');const sn=(await p2.locator('.sell').first().getAttribute('data-n1'));await p2.click('#g'+sn);
if(await p2.locator('#sellsz').count()){await p2.click('#sellsz');await p2.click('#sz32');await p2.click('#asgo');await p2.click('#g'+sn)}await p2.fill('#sby','Asha');await p2.click('#sellgo');await p2.waitForTimeout(1200);await p.click('#nav-dashboard');eq('sale syncs',await p.textContent('#psold'),'Sold so far: ₹37.50, 1 painting');
await p.click('#nav-paintings');await p.click('#f-sold');await p.click('#c'+sn);await p.click('#bun');await p.waitForTimeout(1200);await p2.click('#nav-dashboard');eq('undo sold syncs back',await p2.locator('#psold').count(),0);
const cloud=Object.values(db.d).map(x=>x.items?.[sn]).find(Boolean);eq('account copy cleared too',[cloud.sd,cloud.sa,cloud.sb],['',0,'']);const w2=db.w;await p.waitForTimeout(900);eq('no sale write loop',db.w,w2);await p.click('#nav-backup');
// demo
const before=JSON.stringify(db.d);await p.click('#do');await p.waitForTimeout(600);await p.screenshot({path:S+'/demo.png',fullPage:true});await p.click('#nav-paintings');await p.waitForTimeout(6000);await p.screenshot({path:S+'/list.png'});await p.click('#nav-reports');await p.screenshot({path:S+'/demorep.png',fullPage:true});await p.reload();await p.waitForTimeout(300);eq('demo survives reload',await p.locator('#cd').count(),1);await p.click('#cd');eq('demo left real alone',JSON.stringify(db.d),before);await p.click('#nav-dashboard');eq('real back',(await dash(p)).n,15);
await p.click('#nav-paintings');eq('name shown as text',await p.locator('#pl em b').count(),0);await p.fill('#q','fish');eq('search',await p.textContent('#f-all'),'All 5');
await p.click('#c12');await p.click('#bd');await p.click('#ayes');await p.waitForTimeout(100);eq('delete',await p.textContent('#f-all'),'All 4');
// device-only fallback
const q=await mkctx({viewport:{width:360,height:700}});await q.goto(URL_);await q.click('#e-add');await q.click('#ago');await q.reload();eq('localStorage fallback',(await dash(q)).n,10);await over(q,'360');
await q.click('#b-upd');eq('sheet fits 360',await q.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth),true);
await q.click('#sx');await q.click('#nav-backup');await q.click('#do');const w=await mkctx({viewport:{width:1280,height:900}});await w.goto(URL_);await w.click('#e-demo');await w.click('#nav-reports');await w.waitForTimeout(500);await w.screenshot({path:S+'/deskrep.png',fullPage:true});
await b.close();console.log('failures',fail);process.exitCode=fail?1:0})();

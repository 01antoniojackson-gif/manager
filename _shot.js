const {chromium}=require('playwright');const path=require('path');const O=process.argv[2];
(async()=>{const b=await chromium.launch();
for(const sch of ['light']){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:sch});const pg=await ctx.newPage();
await pg.goto('file://'+path.resolve('index.html'));await pg.waitForTimeout(500);
await pg.click('.rail [data-go="asp"]');await pg.click('[data-ap="p10"]');await pg.waitForTimeout(100);
await pg.screenshot({path:O+'/cf_card0.png'});
await pg.click('[data-act="confNova"]');await pg.waitForSelector('#wiz .cfi');
await pg.click('#cf-3 [data-c="ok"]');await pg.click('#cf-5 [data-c="dif"]');await pg.selectOption('#cf-5 select','7');
await pg.evaluate(()=>document.querySelector('#wiz .wbody').scrollTop=0);
await pg.screenshot({path:O+'/cf_campo1.png'});
await pg.click('#cf-5 [data-c="fecha"]');await pg.click('#cf-7 [data-c="dif"]');await pg.selectOption('#cf-7 select','sem');await pg.click('#cf-7 [data-c="fecha"]');
await pg.click('[data-c="vaook"]');
for(let i=0;i<6;i++){const p=await pg.$('.acts [data-cv]');if(!p)break;await p.click();await pg.click('[data-c="vaook"]').catch(()=>{});}
await pg.evaluate(()=>{const w=document.querySelector('#wiz .wbody');w.scrollTop=w.scrollHeight;});
await pg.fill('#cfR','João');await pg.screenshot({path:O+'/cf_fim.png'});
await pg.click('[data-c="fim"]');await pg.waitForTimeout(300);
const el=await pg.$('#cardConf');await el.screenshot({path:O+'/cf_res.png'});
await pg.evaluate(()=>window.scrollTo(0,0));await pg.screenshot({path:O+'/cf_topo.png'});
await ctx.close();}
// desktop
const ctx=await b.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});const pg=await ctx.newPage();await pg.goto('file://'+path.resolve('index.html'));await pg.waitForTimeout(500);
await pg.evaluate(()=>{const D=window.__im.D;D.conferencias.c1={pivo:'p09',ini:'2026-11-30',fim:'2026-11-30',status:'finalizada',itens:{},resp:'João',total:161};const d=D.aspersores.p09;d.itens.filter(x=>x.t==='a').forEach(x=>D.conferencias.c1.itens[x.s]={r:'ok',e:x.b});const a=d.itens.filter(x=>x.t==='a');[[a[20],null,true],[a[60],a[60].b+1],[a[61],a[61].b+1],[a[120],a[120].b-0.5]].forEach(([x,b,sem],k)=>{D.conferencias.c1.itens[x.s]={r:'dif',e:x.b,b:sem?null:b,sem:!!sem,corr:k==1?'2026-11-30':undefined};});});
await pg.click('.rail [data-go="asp"]');await pg.click('[data-ap="p09"]');await pg.click('[data-act="confVer"]');await pg.waitForTimeout(150);
await pg.screenshot({path:O+'/cf_desk.png',fullPage:false});const e2=await pg.$('#cardConf');await e2.screenshot({path:O+'/cf_desk_res.png'});
await b.close();})();

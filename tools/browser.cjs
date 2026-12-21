// Optional integration test. Uses a new browser profile, never the user's events.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {messages}=require('../locales.js');
const url=process.argv[2]||'http://127.0.0.1:4417/countdown/';
const sample=[
  [-31,'汽車保養'],[-8,'山上露營'],[-2,'牙醫回診'],[-1,'領取包裹'],
  [1,'媽媽生日',true],[2,'繳電費'],[7,'健康檢查'],[26,'日本旅行',true],[102,'換護照']
];
const date=d=>new Date(Date.UTC(2026,11,21+d)).toISOString().slice(0,10);
const data=sample.map(([d,name,important=false],i)=>({name,important,date:date(d),id:String(i).padStart(32,'0')}));
const backup=events=>JSON.stringify({app:'countdown',format:1,events});
async function load(page,json) {
  await page.locator('#file').setInputFiles({name:'days.json',mimeType:'application/json',buffer:Buffer.from(json)});
  await page.waitForFunction(()=>!document.getElementById('import').disabled && !document.getElementById('result').hidden);
  return page.innerText('#result');
}
async function ready(p) {
  await p.locator('#add:enabled').waitFor();
}
async function centered(p) {
  await p.waitForFunction(()=>{
    const mid=id=>{let b=document.getElementById(id)?.getBoundingClientRect();return b && b.y+b.height/2};
    return Math.abs(mid('today')-mid('paper'))<=1.1;
  },null,{timeout:3000});
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
  const errors=[];
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'countdown-'));
  console.log('Artifacts:',tmp);
  try {
    const ctx=await browser.newContext({locale:'zh-TW',timezoneId:'Asia/Taipei',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const p=await ctx.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
    p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
    await p.clock.setFixedTime(new Date('2026-12-21T08:00:00+08:00'));
    await p.goto(url);await ready(p);
    const tap=s=>p.locator(s).tap();
    const text=s=>p.locator(s).innerText();
    const shot=name=>p.screenshot({path:path.join(tmp,name+'.png')});
    await centered(p);await shot('empty');
    await tap('#help');
    assert.match(await load(p,backup(data)),/新增 9 筆/);
    assert.match(await load(p,backup(data)),/略過 9 筆/);
    assert.match(await load(p,backup([...data,{name:'bad'}])),/格式不符/);
    await tap('#close');await centered(p);await shot('mobile');
    const size=()=>p.evaluate(()=>[document.querySelector('#textSize input:checked').value,
      ...['.name','.days b','.entry time','.dot.on'].map(s=>parseFloat(getComputedStyle(document.querySelector(s))[s==='.dot.on'?'width':'fontSize']))]);
    assert.deepEqual((await size()).slice(0,3),['l',23,29]);
    await tap('#help');await shot('text-size');
    for(const [key,name,number] of [['s',17,21],['m',20,25],['l',23,29],['xl',27,34]]) {
      await tap('#textSize input[value="'+key+'"]');
      const [value,actual,digits,stamp,dot]=await size();
      assert.deepEqual([value,actual,digits],[key,name,number]);
      assert.ok(Math.abs(dot-9*name/17)<0.05 && Math.abs(stamp-14*name/17)<0.05);
      await centered(p);
    }
    await tap('#close');await shot('extra-large');
    const stacked=()=>p.locator('.entry').first().evaluate(e=>e.querySelector('time').getBoundingClientRect().top>=e.querySelector('.name').getBoundingClientRect().bottom);
    assert.ok(await stacked());
    await p.reload();await ready(p);await centered(p);
    assert.deepEqual((await size()).slice(0,3),['xl',27,34]);
    assert.ok(await stacked());
    await p.setViewportSize({width:320,height:568});await tap('#home');await shot('narrow-xl');
    const midOffset=()=>p.evaluate(()=>{
      const rect=document.querySelector('.entry:last-child').getBoundingClientRect();
      const box=document.getElementById('paper').getBoundingClientRect();
      return rect.top+rect.height/2-box.top-box.height/2;
    });
    await p.locator('.entry').last().evaluate(e=>e.scrollIntoView({block:'center'}));
    const beforeSizeChange=await midOffset();
    await tap('#help');await tap('#textSize input[value="l"]');await tap('#close');
    assert.ok(Math.abs(await midOffset()-beforeSizeChange)<2);
    await p.setViewportSize({width:390,height:844});await tap('#home');await centered(p);
    console.log('Four text sizes, default, persistence and scroll position passed');
    assert.equal(await p.locator('.entry').count(),9);
    assert.equal(await p.locator('.dot.on').count(),2);
    assert.match(await text('.entry:has-text("媽媽生日")'),/剩 1 天/);
    await tap('#add');await tap('#save');assert.ok(await p.isVisible('#problem'));
    await p.fill('#event','新年快樂');await p.fill('#date','2027-01-01');await tap('#important');await shot('editor');await tap('#save');
    const event='.entry:has-text("新年快樂")';
    await p.waitForSelector(event);
    assert.match(await text(event),/剩 11 天/);
    await tap(event);await p.fill('#date',date(0));await tap('#save');
    await p.locator(event).getByText('今天').waitFor();
    await tap(event);await tap('#remove');await tap('#undo');
    await p.waitForSelector(event);
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await p.waitForFunction(async()=>!!await caches.match('./version.js'));
    await p.reload();await ready(p);await centered(p);
    assert.equal(await p.locator('.entry').count(),10);
    await tap('#help');
    const download=async action=>{
      const [d]=await Promise.all([p.waitForEvent('download'),action()]);
      const f=path.join(tmp,d.suggestedFilename());await d.saveAs(f);return f;
    };
    const json=JSON.parse(await fs.readFile(await download(()=>tap('#export')),'utf8'));
    assert.equal(json.events.length,10);
    const offline=await download(()=>tap('#offline'));
    await tap('#close');
    const copy=await download(()=>p.keyboard.press('Control+s'));
    assert.equal(await fs.readFile(copy,'utf8'),await fs.readFile(offline,'utf8'));
    assert.ok(!(await fs.readFile(offline,'utf8')).includes('新年快樂'));
    await tap(event);await tap('#remove');await p.locator('#snack').waitFor();
    await tap('#help');assert.match(await load(p,JSON.stringify(json)),/新增 1 筆/);await tap('#close');
    await p.reload();await ready(p);await centered(p);
    assert.equal(await p.locator('.entry').count(),10);
    console.log('CRUD, undo, import validation/merge, backup round trip, reload and downloads passed');
    for(const [w,h] of [[390,844],[844,390],[820,1180],[1180,820],[412,915],[915,412],[800,1280],[1280,800],[320,568],[1440,900],[720,900]]) {
      await p.setViewportSize({width:w,height:h});
      await tap('#home');await centered(p);
      if(w===820)await shot('tablet');
      if(w===1440)await shot('desktop');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.getElementById('paper').scrollHeight>0));
    }
    console.log('11 viewport sizes passed');
    await p.setViewportSize({width:320,height:568});
    await tap('#help');await tap('#textSize input[value="xl"]');await tap('#close');
    for(const [lang,m] of Object.entries(messages)) {
      await p.selectOption('#language',lang);
      await tap('#help');
      assert.equal(await p.innerText('#textSize legend'),m.textSize);
      assert.deepEqual((await size()).slice(0,3),['xl',27,34]);
      assert.ok(await p.evaluate(()=>document.getElementById('info').scrollWidth<=document.getElementById('info').clientWidth+1),lang);
      await tap('#close');
      assert.equal(await p.title(),m.title);
      assert.equal(await text('h1'),m.title);
      assert.equal(await p.getAttribute('#paper','aria-label'),m.title);
      assert.equal(await p.getAttribute('meta[name="apple-mobile-web-app-title"]','content'),m.title);
      assert.equal(await p.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
      assert.equal(await p.getAttribute('link[rel=manifest]','href'),'./manifest-'+lang+'.webmanifest');
      await tap('#add');
      assert.equal(await text('#editTitle'),m.add);
      const overflow=await p.evaluate(()=>[document.body,...document.querySelectorAll('main,header,dialog[open],#paper,.entry,.field')]
        .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.id,e.className,e.scrollWidth,e.clientWidth]));
      if(overflow.length) throw Error('overflow: '+lang+JSON.stringify(overflow));
      await tap('#cancel');
    }
    await p.reload();await ready(p);assert.equal(await p.title(),messages.th.title);
    await p.goto(url+'?lang=de');await ready(p);assert.equal(await p.title(),messages.de.title);
    await p.selectOption('#language','auto');assert.equal(await p.title(),'日子');
    console.log('18 locales and language selection passed');
    const other=await ctx.newPage();
    await other.clock.install({time:new Date('2026-12-21T23:59:00+08:00')});
    await other.goto(url);await ready(other);
    const birthday='.entry:has-text("媽媽生日")';
    await other.clock.fastForward(61000);
    await other.locator(birthday).getByText('今天').waitFor({timeout:3000});
    await centered(other);
    await other.clock.fastForward(86400000);
    await other.locator(birthday).getByText('已過 1 天').waitFor({timeout:3000});
    await tap(birthday);await other.click(birthday);
    await other.fill('#date',date(6));await other.click('#save');
    await p.locator(birthday+' time[datetime="'+date(6)+'"]').waitFor({state:'attached'});
    await p.fill('#date',date(8));await tap('#save');
    await p.locator('#problem').waitFor();
    assert.match(await text('#problem'),/別處/);
    await tap('#cancel');await other.close();
    await p.setViewportSize({width:568,height:280});
    await tap('#add');await p.fill('#event','超長名稱'.repeat(40));
    await p.fill('#date','2030-08-08');await p.focus('#date');
    await p.setViewportSize({width:320,height:260});await tap('#save');
    await p.locator('.entry:has-text("超長名稱")').waitFor();
    await tap('.entry:has-text("超長名稱")');await tap('#remove');
    await p.locator('#snack').waitFor();
    console.log('Midnight, stale edits, long name and short viewport passed');
    const limited=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    await limited.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:undefined}));
    await limited.goto(url);await ready(limited);
    assert.match(await limited.innerText('#warning'),/暫存/);
    await limited.click('#add');await limited.fill('#event','暫時');await limited.click('#save');
    await limited.waitForSelector('.entry');
    await limited.click('#help');
    const [tempFile]=await Promise.all([limited.waitForEvent('download'),limited.click('#export')]);
    assert.match(await fs.readFile(await tempFile.path(),'utf8'),/暫時/);
    await limited.close();
    const quota=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
    await quota.goto(url);await ready(quota);
    await quota.evaluate(()=>{IDBObjectStore.prototype.add=function(){throw new DOMException('full','QuotaExceededError')}});
    await quota.click('#add');await quota.fill('#event','保留內容');await quota.click('#save');
    await quota.locator('#problem').waitFor({timeout:3000});
    assert.equal(await quota.inputValue('#event'),'保留內容');
    assert.equal(await quota.locator('.entry').count(),0);
    await quota.close();
    console.log('Temporary export and failed write protection passed');
    const installed=await ctx.newPage();
    installed.setDefaultTimeout(6000);
    await installed.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
    await installed.goto(url);await ready(installed);
    await installed.click('#help');await installed.click('#update');
    await installed.waitForFunction(()=>!document.getElementById('update').disabled);
    assert.equal(await installed.innerText('#updateStatus'),messages['zh-TW'].latest);
    await installed.click('#close');
    assert.equal(await installed.locator('.entry').count(),10);
    await ctx.setOffline(true);
    await installed.reload();await ready(installed);await centered(installed);
    assert.equal(await installed.locator('.entry').count(),10);
    await installed.close();
    console.log('Simulated installed update and offline reopen passed');
    await p.reload();await ready(p);await centered(p);
    assert.equal(await p.locator('.entry').count(),10);
    const standalone=await browser.newContext({offline:true,locale:'zh-TW'});
    const file=await standalone.newPage();
    file.setDefaultTimeout(4500);
    file.on('pageerror',e=>errors.push(e.message));
    file.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await file.goto(pathToFileURL(offline).href);await ready(file);
    assert.equal(await file.getAttribute('#paper','data-size'),'l');
    await file.click('#help');await file.locator('#textSize input:checked').focus();
    await file.keyboard.press('ArrowRight');await file.click('#close');
    assert.equal(await file.locator('.entry').count(),0);
    await file.click('#add');await file.fill('#event','Offline');await file.click('#save');
    await file.waitForSelector('.entry');await file.selectOption('#language','fr');
    await file.reload();await ready(file);
    assert.equal(await file.title(),messages.fr.title);
    assert.equal(await file.getAttribute('#paper','data-size'),'xl');
    assert.match(await file.innerText('.entry'),/Offline/);
    console.log('Offline cache and fresh disconnected HTML passed');
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

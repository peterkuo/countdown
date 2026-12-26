import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {today,day,arrange,clean,decode,additions}=require('../timeline.js');
const {messages}=require('../locales.js');
const names=require('./directory-names.json');
const read=p=>readFileSync(p,'utf8');
const record={id:'1'.repeat(32),name:'Dinner',date:'2028-02-29',important:true};

test('valid calendar dates and consecutive days across DST and leap years',()=>{
  assert.equal(today(new Date(2026,0,1,0,0,1)),'2026-01-01');
  for (const input of ['2026-02-29','2026-11-31','2026-00-01','2026-12-21T12:00','0000-01-01','2026-1-2',null])
    assert.ok(Number.isNaN(day(input)));
  for (const [a,b,n] of [['2026-03-08','2026-03-09',1],['2026-11-01','2026-11-02',1],
    ['2028-02-28','2028-03-01',2],['2025-12-31','2026-01-01',1],['0099-12-31','0100-01-01',1]]) {
    assert.equal(day(b)-day(a),n);
  }
});
test('one chronological flow, today first on its day, adjacent log gaps, cap',()=>{
  const entries=['2026-02-01','2026-01-02','2025-01-01','2026-01-01','2026-01-02','2026-01-03','2026-01-10','2099-12-31']
    .map((date,i)=>({date,important:i===0}));
  const rows=arrange(entries,'2026-01-02');
  assert.equal(rows[2].marker,true);
  assert.deepEqual(rows.map(r=>r.gap),[0,96,12,0,0,12,36,54,96]);
  assert.deepEqual(rows.slice(1,7).map(r=>r.days),[-1,0,0,0,1,8]);
  assert.equal(rows[7].event,entries[0]);
  assert.equal(arrange([],'2026-01-01')[0].marker,true);
});
test('same-day events sort deterministically: today marker first, then important, then name',()=>{
  const sameDay=[
    {id:'a',name:'Zebra',date:'2026-01-02',important:false},
    {id:'b',name:'Beta',date:'2026-01-02',important:true},
    {id:'c',name:'Alpha',date:'2026-01-02',important:false},
    {id:'d',name:'AlphaStar',date:'2026-01-02',important:true}
  ];
  const rows=arrange(sameDay,'2026-01-02');
  assert.equal(rows[0].marker,true);
  assert.deepEqual(rows.slice(1).map(r=>r.event.name),['AlphaStar','Beta','Alpha','Zebra']);
});
test('malformed backup is rejected as a whole, local edits take precedence',()=>{
  const dump=events=>JSON.stringify({app:'countdown',format:1,events});
  for(const bad of [{...record,id:'bad'}, {...record,name:'  '},{...record,date:'2028-02-30'},{...record,important:1}])
    assert.throws(()=>decode(dump([record,bad])));
  assert.throws(()=>decode('{}'));
  const restored=decode(dump([record,record]));
  assert.deepEqual(additions([],restored),[record]);
  const identical=[record,{...record,id:'0'.repeat(32)}];
  assert.deepEqual(additions([],decode(dump(identical))),identical);
  assert.deepEqual(additions([{...record,date:'2030-03-01'}],restored),[]);
  assert.deepEqual(additions([{...record,id:'0'.repeat(32)}],restored),[]);
  assert.deepEqual(clean({...record,unknown:1}),record);
});
test('all installation labels and manifests match, app identity is constant',()=>{
  const worker=read('sw.js');
  for (const [code,t] of Object.entries(messages)) {
    const file='manifest-'+code+'.webmanifest',manifest=JSON.parse(read(file));
    assert.ok(worker.includes("'./"+file+"'"));
    assert.equal(manifest.short_name,t.title);
    assert.equal(manifest.name,names[code]);
    assert.equal(manifest.lang,code);
    assert.equal(manifest.id,'./');
    assert.equal(manifest.start_url,'./');
    assert.equal(manifest.scope,'./');
    assert.equal(manifest.dir,code==='ar'?'rtl':'ltr');
    assert.ok(t.restored.includes('{n}') && t.restored.includes('{s}'));
  }
});
test('canonical, sitemap and the language alternatives share one public path',()=>{
  const base='https://peterkuo.github.io/countdown/';
  const html=read('index.html');
  const urls=[base,...Object.keys(messages).map(code=>base+'?lang='+code)];
  assert.ok(html.includes('rel="canonical" href="'+base+'"'));
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),urls);
  const alternatives=Array.from(html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g));
  assert.deepEqual(alternatives.map(m=>m[1]),['x-default',...Object.keys(messages)]);
  assert.deepEqual(alternatives.map(m=>m[2]),urls);
});
test('Days and 日子 are consistent across the page, offline copy and installation names',()=>{
  for (const [code,title] of Object.entries({en:'Days','zh-TW':'日子','zh-CN':'日子'})) {
    assert.equal(names[code],title);
    assert.equal(messages[code].title,title);
  }
  assert.deepEqual(JSON.parse(read('manifest.webmanifest')),JSON.parse(read('manifest-en.webmanifest')));
  for (const file of ['index.html','offline.html']) {
    const html=read(file);
    assert.ok(html.includes('<title>Days</title>'));
    assert.ok(html.includes('name="apple-mobile-web-app-title" content="Days"'));
    assert.ok(html.includes('<h1 data-text="title">Days</h1>'));
    assert.ok(html.includes('aria-label="Days"'));
    assert.doesNotMatch(html,/Countdown|倒數日|倒数日/);
  }
});

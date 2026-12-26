'use strict';

const el = id => document.getElementById(id);
const storageKey = 'countdown.language';
const metaKey = 'countdown.meta';
const schemaVersion = 1;
const language = el('language');
const dialog = el('info'), editor = el('editor'), paper = el('paper'), rows = el('rows');
const sizeKey = 'countdown.textSize';
const sizeOptions = Array.from(el('textSize').querySelectorAll('input'));
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch { return null; }
}
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}
function ensureMeta() {
  const raw = readStorage(metaKey);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.schemaVersion === schemaVersion) return parsed;
    } catch { /* Corrupt JSON safely resets metadata without touching user events. */ }
  }
  const fresh = {schemaVersion};
  writeStorage(metaKey, JSON.stringify(fresh));
  return fresh;
}
ensureMeta();
const savedSize = readStorage(sizeKey);
const initialSize=sizeOptions.find(option=>option.value===savedSize) || sizeOptions.find(option=>option.defaultChecked);
initialSize.checked=true;
paper.dataset.size=initialSize.value;
el('textSize').onchange=({target})=>{
  // Keep the event nearest the middle in view even when long titles reflow.
  if (rows.children.length) {
    const middle=paper.scrollTop+paper.clientHeight/2;
    const offset=row=>row.offsetTop+row.offsetHeight/2;
    const anchor=Array.from(rows.children).reduce((best,row)=>
      Math.abs(offset(row)-middle)<Math.abs(offset(best)-middle)?row:best);
    const distance=offset(anchor)-middle;
    paper.dataset.size=target.value;
    paper.scrollTop=offset(anchor)-distance-paper.clientHeight/2;
  } else {
    paper.dataset.size=target.value;
  }
  writeStorage(sizeKey,target.value);
};
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || matchLanguage(readStorage(storageKey));
let code, t, now = Timeline.today(), events = [], db, memory = false, loaded = false;
let original, deleted, undoTimer, toastTimer, writing = false, midnight, channel, lastRestore;
const node = (tag, text, css) => {
  const out=document.createElement(tag);
  if (css) out.className=css;
  if (text!==undefined) out.textContent=text;
  return out;
};
const setFormatted = (target, text) => {
  if (!text || !text.includes('**')) { target.textContent = text || ''; return; }
  const frag = document.createDocumentFragment();
  text.split(/(\*\*[^*]+\*\*)/g).forEach(part => {
    if (!part) return;
    if (part.startsWith('**') && part.endsWith('**')) frag.append(node('strong', part.slice(2, -2)));
    else frag.append(part);
  });
  target.replaceChildren(frag);
};
const show = (id, key) => {
  const out=el(id);
  out.hidden=!key;
  out.textContent=t[key]||'';
  out.dataset.message=key||'';
};
function showToast(text) {
  const toast=el('toast');
  if (!toast || !text) return;
  clearTimeout(toastTimer);
  toast.textContent=text;
  toast.classList.add('show');
  toastTimer=setTimeout(()=>toast.classList.remove('show'),1800);
}
function showFatal(reason) {
  const panel=el('fatal');
  if (!panel) return;
  const text=el('fatalText');
  if (text && !t?.errorNotice && reason) {
    text.textContent='Something went wrong. Reload or reset preferences (your events are kept).';
  }
  panel.hidden=false;
}
window.addEventListener('error',event=>{
  const msg=String(event?.message||'');
  if (/ResizeObserver loop/i.test(msg)) return;
  showFatal(event?.error || msg);
});
window.addEventListener('unhandledrejection',event=>{
  if (event?.reason?.name==='AbortError') return;
  showFatal(event?.reason);
});
el('resetPrefs')?.addEventListener('click',()=>{
  removeStorage(storageKey);
  removeStorage(sizeKey);
  removeStorage(metaKey);
  history.go(0);
});
el('reloadApp')?.addEventListener('click',()=>history.go(0));
function fallbackCopy(text) {
  const box=document.createElement('textarea');
  box.value=text;
  box.setAttribute('readonly','');
  box.style.position='fixed';
  box.style.opacity='0';
  document.body.append(box);
  box.select();
  let ok=false;
  try { ok=document.execCommand('copy'); } catch {}
  box.remove();
  return ok;
}
const report = err => err.message==='conflict' ? 'conflict' : 'storage';
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [lang, text] of Object.entries(messages)) language.add(new Option(text.name,lang));

function translate() {
  code = choice || detectLanguage(navigator.languages,navigator.language);
  t=messages[code];
  document.documentElement.lang=code;
  document.documentElement.dir=code==='ar'?'rtl':'ltr';
  document.title=t.title;
  document.querySelector('meta[name="apple-mobile-web-app-title"]').content=t.title;
  document.querySelector('link[rel="manifest"]')?.setAttribute('href','./manifest-'+code+'.webmanifest');
  language.options[0].textContent=t.auto;
  language.value=choice||'auto';
  for(const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
  el('language').title=el('language').parentElement.title=t.language;
  paper.setAttribute('aria-label',t.title);
  for(const n of document.querySelectorAll('[data-text]')) setFormatted(n,t[n.dataset.text]);
  el('moreApps')?.setAttribute('aria-label',t.moreAppsLabel);
  for(const n of document.querySelectorAll('[data-message]')) {
    const key=n.dataset.message;
    n.textContent=key==='restored' && lastRestore
      ? t.restored.replace('{n}',lastRestore[0]).replace('{s}',lastRestore[1])
      : t[key]||'';
  }
  render(loaded?'keep':'today');
  if (editor.open) updateDatePreview();
}
language.onchange = () => {
  choice=matchLanguage(language.value);
  if (choice) writeStorage(storageKey,choice);
  else removeStorage(storageKey);
  if (location.protocol!=='file:') {
    const url=new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{if(!choice) translate()});
function openHelp() {
  show('result');
  show('shareStatus');
  lastRestore=null;
  dialog.showModal();
  dialog.scrollTop=0;
}
el('help').onclick=openHelp;
document.addEventListener('keydown',event=>{
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key!=='?' || dialog.open || editor.open) return;
  const tag=document.activeElement;
  if (tag && (tag.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tag.tagName))) return;
  event.preventDefault();
  openHelp();
});
el('share').onclick=async()=>{
  const shareUrl='https://peterkuo.github.io/countdown/'+(choice?'?lang='+encodeURIComponent(choice):'');
  if (navigator.share) {
    try {
      await navigator.share({title:t.title,url:shareUrl});
      return;
    } catch (err) {
      if (err?.name==='AbortError') return;
    }
  }
  show('shareStatus');
  let copied=false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      copied=true;
    }
  } catch {}
  if (!copied) copied=fallbackCopy(shareUrl);
  if (copied) {
    showToast(t.shareCopied);
  } else {
    const out=el('shareStatus');
    out.hidden=false;
    out.dataset.message='';
    out.textContent=shareUrl;
  }
};

function center() {
  const line=el('today');
  if (!line) return;
  paper.scrollTop=line.offsetTop+(line.offsetHeight-paper.clientHeight)/2;
}
function dayLabel(days,formatter) {
  const n=Math.abs(days);
  if (!n) return [{value:t.today}];
  if (code.startsWith('zh') || code==='en') {
    const unit=n===1?' day':' days';
    const [first,last]=code==='en' ? ['',unit+(days<0?' ago':' left')] :
      [days<0?(code==='zh-TW'?'已過 ':'已过 '):'剩 ',' 天'];
    return [{value:first},{value:String(n),type:'integer'},{value:last}];
  }
  return formatter.formatToParts(days,'day');
}
function render(target='keep') {
  const anchor = el('today');
  const distance = anchor ? anchor.offsetTop-paper.scrollTop : 0;
  const visible = Array.from(rows.children).find(row=>row.offsetTop+row.offsetHeight>paper.scrollTop);
  const inset = visible ? visible.offsetTop-paper.scrollTop : 0;
  const nearToday = anchor && Math.abs(distance + (anchor.offsetHeight-paper.clientHeight)/2)<2;
  const focus = document.activeElement?.dataset.id;
  const dateFormat = new Intl.DateTimeFormat(code,{month:'short',day:'numeric',timeZone:'UTC',calendar:'gregory'});
  const todayFormat = new Intl.DateTimeFormat(code,{month:'short',day:'numeric',weekday:'short',timeZone:'UTC',calendar:'gregory'});
  const dm=new Intl.DateTimeFormat(code,{month:'numeric',day:'numeric',calendar:'gregory',timeZone:'UTC'});
  const relative = new Intl.RelativeTimeFormat(code);
  const date = dateFormat.format(new Date(now+'T00:00:00Z'));
  const todayDate = todayFormat.format(new Date(now+'T00:00:00Z'));
  el('calendar').textContent=date;
  el('home').title=el('home').ariaLabel=t.today+' · '+todayDate;
  const fragment=document.createDocumentFragment();
  const ordered=Timeline.arrange(events,now);
  let changed;
  for(const {event,marker,gap,days} of ordered) {
    let row;
    if (marker) {
      row=node('div',undefined,'today');
      row.id='today';
      const stamp=node('time',t.today+'  '+todayDate);
      stamp.dateTime=now;
      row.append(stamp);
    } else {
      row=node('button',undefined,'entry'+(days<0?' past':''));
      row.dataset.id=event.id;
      row.setAttribute('aria-haspopup','dialog');
      const dot=node('span',undefined,'dot');
      if (event.important) {
        dot.classList.add('on');
        dot.append(node('span',t.important,'sr'));
      }
      const when=node('time');
      when.dateTime=event.date;
      when.dir='ltr';
      const [year,month,day]=event.date.split('-');
      if (year!==now.slice(0,4)) when.append(node('small',year));
      when.append(code.startsWith('zh')?Number(month)+'/'+Number(day):dm.format(new Date(event.date+'T00:00:00Z')));
      const name=node('bdi',event.name,'name');
      const value=node('span',undefined,'days');
      for(const part of dayLabel(days,relative)) value.append(part.type==='integer'?node('b',part.value):part.value);
      row.append(dot,when,name,value);
      row.onclick=()=>edit(event);
      if(event.id===target) changed=row;
    }
    row.style.marginBlockStart='calc('+gap+'px * var(--scale))';
    fragment.append(row);
  }
  if (loaded && !events.length) fragment.append(node('p',t.empty,'empty'));
  rows.replaceChildren(fragment);
  const kept = visible?.dataset.id && rows.querySelector('[data-id="'+visible.dataset.id+'"]');
  if (target==='today' || !anchor || nearToday) center();
  else paper.scrollTop=kept ? kept.offsetTop-inset : el('today').offsetTop-distance;
  if(changed) changed.scrollIntoView({block:'nearest'});
  if(focus) rows.querySelector('[data-id="'+focus+'"]')?.focus({preventScroll:true});
}
el('home').onclick=center;
let lastHeight=0;
new ResizeObserver(()=>{
  const height=paper.clientHeight;
  const line=el('today');
  const atCenter=!lastHeight || (line && Math.abs(line.offsetTop-paper.scrollTop+(line.offsetHeight-lastHeight)/2)<3);
  const previous=paper.scrollTop;
  rows.style.paddingBlock=Math.ceil(height/2)+'px';
  if(atCenter) center();
  else paper.scrollTop=previous+(height-lastHeight)/2;
  lastHeight=height;
}).observe(paper);

function updateDatePreview() {
  const hint=el('datePreview');
  if (!hint) return;
  const val=el('date').value;
  const n=Timeline.day(val);
  if (!Number.isFinite(n)) { hint.textContent=''; return; }
  const diff=n-Timeline.day(now);
  const relative=new Intl.RelativeTimeFormat(code);
  const label=dayLabel(diff,relative).map(part=>part.value).join('');
  const weekday=new Intl.DateTimeFormat(code,{weekday:'short',timeZone:'UTC',calendar:'gregory'}).format(new Date(val+'T00:00:00Z'));
  hint.textContent=label+' · '+weekday;
}
function edit(event) {
  original=event;
  el('editTitle').textContent=event?t.edit:t.add;
  el('remove').hidden=!event;
  el('important').checked=!!event?.important;
  el('event').value=event?.name||'';
  el('date').value=event?.date||Timeline.today();
  updateDatePreview();
  show('problem');
  editor.showModal();
  editor.scrollTop=0;
  el('event').focus();
}
el('add').onclick=()=>edit();
el('cancel').onclick=()=>editor.close();
el('date').addEventListener('input',updateDatePreview);
el('date').addEventListener('change',updateDatePreview);
el('entry').addEventListener('input',()=>{
  if(el('problem').dataset.message==='invalid') show('problem');
});
editor.oncancel=e=>{if(writing)e.preventDefault()};
function fitEditor() {
  const viewport=window.visualViewport;
  if (!viewport) return;
  editor.style.setProperty('--vh',viewport.height+'px');
  editor.style.setProperty('--top',viewport.offsetTop+'px');
  if (editor.open && document.activeElement?.matches('input')) {
    document.activeElement.scrollIntoView({block:'nearest'});
  }
}
window.visualViewport?.addEventListener('resize',fitEditor);
window.visualViewport?.addEventListener('scroll',fitEditor);
editor.addEventListener('focusin',fitEditor);
fitEditor();

async function refresh(target) {
  if(db) {
    try {
      events=await Timeline.transact(db);
      show('warning');
    } catch {
      show('warning','storage');
      return;
    }
  }
  loaded=true;
  el('add').disabled=false;
  if (deleted && events.some(event=>event.id===deleted.id)) clearUndo();
  render(target);
}
async function write(change,target) {
  let count;
  if (memory) {
    if (change.imported) {
      const fresh=Timeline.additions(events,change.imported);
      events.push(...fresh);
      count=fresh.length;
    } else {
      if (change.before) events=events.filter(e=>e.id!==change.before.id);
      if (change.after) events.push(change.after);
    }
  } else {
    count=await Timeline.transact(db,change);
    if(change.after || count) window.dispatchEvent(new Event('countdown-saved'));
    channel?.postMessage('changed');
  }
  await refresh(target);
  return count;
}
function clearUndo() {
  clearTimeout(undoTimer);
  deleted=null;
  el('snack').hidden=true;
}
async function save(after) {
  if (writing) return;
  writing=true;
  for(const id of ['save','cancel','remove']) el(id).disabled=true;
  try {
    await write({before:original,after},after?.id);
    editor.close();
    if (!after) {
      clearUndo();
      deleted=original;
      el('snack').hidden=false;
      undoTimer=setTimeout(clearUndo,12000);
      el('undo').focus({preventScroll:true});
    } else {
      rows.querySelector('[data-id="'+after.id+'"]')?.focus({preventScroll:true});
    }
  } catch(err) {
    show('problem',report(err));
    el('problem').scrollIntoView({block:'nearest'});
  } finally {
    for(const id of ['save','cancel','remove']) el(id).disabled=false;
    writing=false;
  }
}
el('entry').onsubmit=e=>{
  e.preventDefault();
  const name=el('event').value.trim(),date=el('date').value;
  if (!name || !Number.isFinite(Timeline.day(date))) {
    show('problem','invalid');
    el(!name?'event':'date').focus();
    return;
  }
  save({id:original?.id||Timeline.createId(),name,date,important:el('important').checked});
};
el('remove').onclick=()=>{if(original)save(null)};
el('undo').onclick=async()=>{
  if(!deleted || writing) return;
  writing=true;
  clearTimeout(undoTimer);
  try {
    await write({after:deleted},deleted.id);
    clearUndo();
  } catch {show('warning','storage')}
  finally {writing=false}
};

el('export').onclick=async()=>{
  try {
    const records=db?await Timeline.transact(db):events;
    const data=JSON.stringify({app:'countdown',format:1,events:records},null,2);
    const link=node('a');
    const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    link.setAttribute('href',url);
    link.download='countdown-'+Timeline.today()+'.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  } catch {show('result','storage')}
};
el('import').onclick=()=>el('file').click();
el('file').onchange=async()=>{
  const file=el('file').files[0];
  if(!file) return;
  el('file').value='';
  el('import').disabled=true;
  try {
    let imported;
    try {imported=Timeline.decode(await file.text())}
    catch {show('result','badFile');return}
    const added=await write({imported},'today');
    lastRestore=[added,imported.length-added];
    show('result','restored');
    el('result').textContent=t.restored.replace('{n}',lastRestore[0]).replace('{s}',lastRestore[1]);
    el('result').scrollIntoView({block:'nearest'});
  } catch {show('result','storage')}
  finally {el('import').disabled=false}
};
function clock() {
  clearTimeout(midnight);
  const time=new Date();
  const date=Timeline.today(time);
  if (date!==now) {
    now=date;
    render('today');
  }
  const next=new Date(time);
  next.setHours(24,0,0,50);
  midnight=setTimeout(clock,next-time);
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) {
    clock();
    if(loaded && db) refresh();
  }
});
window.addEventListener('pageshow',e=>{clock();if(e.persisted)refresh('today')});
translate();
clock();
(async()=>{
  try {
    db=await Timeline.open();
    db.onclose=()=>show('warning','storage');
  } catch {
    memory=true;
    show('warning','temporary');
  }
  if(db) {
    try {
      channel=new BroadcastChannel('countdown.events');
      channel.onmessage=()=>refresh();
    } catch {}
  }
  await refresh('today');
})();

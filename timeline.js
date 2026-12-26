'use strict';

// Dates are calendar labels. UTC is only the arithmetic scale, never the user's clock.
const Timeline = (() => {
  const pad = n => String(n).padStart(2,'0');
  function today(now = new Date()) {
    return [String(now.getFullYear()).padStart(4,'0'),pad(now.getMonth()+1),pad(now.getDate())].join('-');
  }
  function day(date) {
    if (typeof date !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
    const stamp = Date.parse(date+'T00:00:00Z');
    return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10)===date ? stamp/86400000 : NaN;
  }
  function arrange(events, now) {
    const anchor = {date:now};
    const ordered = [anchor,...events].sort((a,b)=>
      day(a.date)-day(b.date) ||
      (a===anchor?-1:b===anchor?1:0) ||
      Number(!!b.important)-Number(!!a.important) ||
      (a.name||'').localeCompare(b.name||'')
    );
    let last;
    return ordered.map(event=>{
      const n = day(event.date);
      const gap = last===undefined ? 0 : Math.min(96,Math.round(12*Math.log2(1+n-last)));
      last = n;
      return {event,marker:event===anchor,gap,days:n-day(now)};
    });
  }

  function clean(e) {
    if (!e || !Number.isFinite(day(e.date)) || typeof e.name!=='string' || !e.name.trim() ||
        e.name.length>160 || /[\r\n\0]/.test(e.name) || typeof e.important!=='boolean' ||
        typeof e.id!=='string' || !/^[0-9a-f]{32}$/.test(e.id)) throw Error('invalid');
    return {id:e.id,name:e.name.trim(),date:e.date,important:e.important};
  }
  function createId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function decode(text) {
    const data = JSON.parse(text);
    if (data?.app!=='countdown' || data.format!==1 || !Array.isArray(data.events)) throw Error('invalid');
    return data.events.map(clean);
  }
  // A matching ID can be an older copy of a rescheduled event. Keep the local edit.
  function additions(current, imported) {
    const ids = new Set(current.map(e=>e.id));
    const signature = e=>JSON.stringify([e.name,e.date,e.important]);
    // Keep distinct IDs in a complete backup even if the user made identical entries.
    const seen = new Set(current.map(signature));
    return imported.filter(e=>{
      const value = signature(e);
      if (ids.has(e.id) || seen.has(value)) return false;
      ids.add(e.id);
      return true;
    });
  }
  function open() {
    return new Promise((resolve,reject)=>{
      const request = indexedDB.open('countdown.events', 1);
      request.onupgradeneeded = ()=>request.result.createObjectStore('events',{keyPath:'id'});
      request.onerror = request.onblocked = ()=>reject(Error('storage'));
      request.onsuccess = ()=>{
        const db = request.result;
        db.onversionchange = ()=>db.close();
        resolve(db);
      };
    });
  }
  // Read and compare inside the same transaction as the write. Never replace a stale list.
  function transact(db, change) {
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('events',change?'readwrite':'readonly');
      const store = tx.objectStore('events');
      let result, failure;
      tx.oncomplete = ()=>resolve(result);
      tx.onabort = ()=>reject(failure || Error('storage'));
      const request = store.getAll();
      request.onsuccess = ()=>{
        try {
          const records = request.result.map(clean);
          if (!change) { result=records; return; }
          if (change.imported) {
            const fresh = additions(records,change.imported);
            for (const event of fresh) store.add(event);
            result=fresh.length;
            return;
          }
          const {before,after} = change;
          if (before) {
            const saved = records.find(e=>e.id===before.id);
            if (JSON.stringify(saved)!==JSON.stringify(before)) throw Error('conflict');
            if (after) store.put(clean(after));
            else store.delete(before.id);
          } else store.add(clean(after));
        } catch (error) {
          failure=error;
          tx.abort();
        }
      };
    });
  }
  return {today,day,arrange,clean,createId,decode,additions,open,transact};
})();
if (typeof module!=='undefined') module.exports=Timeline;

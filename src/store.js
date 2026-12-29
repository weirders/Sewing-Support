/* Everything lives in this browser: one IndexedDB store of plain records. */
const Store = (() => {
  let db = null, mem = new Map();
  const S = {ok: true, all: mem};
  const chan = 'BroadcastChannel' in self ? new BroadcastChannel('sewing-bench') : null;
  S.onRemote = () => {};
  const req = r => new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
  const tx = mode => db.transaction('kv', mode).objectStore('kv');
  S.open = async () => {
    try {
      const r = indexedDB.open('sewing-bench', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      db = await req(r);
      const [keys, vals] = await Promise.all([req(tx('readonly').getAllKeys()), req(tx('readonly').getAll())]);
      keys.forEach((k, i) => mem.set(k, vals[i]));
      await replay();
    } catch (e) { S.ok = false; db = null; }
    if (chan) chan.onmessage = async e => {
      if (!db) return;
      const v = await req(tx('readonly').get(e.data));
      v === undefined ? mem.delete(e.data) : mem.set(e.data, v);
      S.onRemote(e.data);
    };
  };
  S.get = k => mem.get(k);
  S.list = p => [...mem].filter(([k]) => k.startsWith(p)).map(([, v]) => v);
  /* Closing the tab can cut off a database write, so small records are first noted in localStorage and replayed on the next start. */
  const note = (k, v) => { if (k.startsWith('img:')) return ''; const s = JSON.stringify({v: v ?? null}); try { localStorage.setItem('sb:' + k, s); } catch {} return s; };
  const clear = (k, s) => { try { if (localStorage.getItem('sb:' + k) === s) localStorage.removeItem('sb:' + k); } catch {} };
  const replay = async () => {
    let ks = []; try { ks = Object.keys(localStorage).filter(k => k.startsWith('sb:')); } catch {}
    for (const n of ks) { const k = n.slice(3); let v; try { v = JSON.parse(localStorage.getItem(n)).v; } catch { continue; } await (v === null ? S.del(k) : S.set(k, v)); }
  };
  const write = (k, fn, v) => {
    if (!db) return Promise.resolve();
    const s = note(k, v);
    return new Promise((y, n) => {
      const t = db.transaction('kv', 'readwrite');
      fn(t.objectStore('kv')); t.oncomplete = () => { clear(k, s); chan?.postMessage(k); y(); }; t.onerror = t.onabort = () => n(t.error);
    }).catch(e => { S.ok = false; S.onError?.(e); });
  };
  S.set = (k, v) => { mem.set(k, v); return write(k, s => s.put(v, k), v); };
  S.del = k => { mem.delete(k); return write(k, s => s.delete(k)); };
  return S;
})();

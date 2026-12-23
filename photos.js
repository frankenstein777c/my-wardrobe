/* Photos add-on for keep.js: one JPEG data URL per item id, in its own IndexedDB database. */
'use strict';
function createPhotos(key) {
  let opened = null;
  const open = () => opened || (opened = new Promise((res, rej) => {
    const r = indexedDB.open(key + '-photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos');
    r.onsuccess = () => res(r.result); r.onerror = () => { opened = null; rej(r.error); };
  }));
  const tx = (mode, fn) => open().then((d) => new Promise((res, rej) => {
    const t = d.transaction('photos', mode), out = fn(t.objectStore('photos'));
    t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error);
  }));
  return {
    all: () => tx('readonly', (s) => {
      const out = {};
      s.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { out[c.key] = c.value; c.continue(); } };
      return out;
    }),
    put: (id, url) => tx('readwrite', (s) => { s.put(url, id); }),
    remove: (id) => tx('readwrite', (s) => { s.delete(id); }),
    /* One transaction: either every photo is replaced or nothing changes. */
    replace: (map) => tx('readwrite', (s) => { s.clear(); for (const id in map) s.put(map[id], id); }),
    /* Long side at most 1000 px. */
    shrink: (file) => new Promise((res, rej) => {
      const img = new Image(), src = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(src); res(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(src); rej(new Error('Not a readable picture')); };
      img.src = src;
    })
  };
}

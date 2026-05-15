/* IndexedDB wrapper for media (images / videos) blobs.
   localStorage stores texts and structured lists. */
window.DB = (function(){
  const DB_NAME = "deviozDB", STORE = "media", VERSION = 1;
  function open(){
    return new Promise((res, rej)=>{
      const r = indexedDB.open(DB_NAME, VERSION);
      r.onupgradeneeded = ()=>{ r.result.createObjectStore(STORE); };
      r.onsuccess = ()=> res(r.result);
      r.onerror = ()=> rej(r.error);
    });
  }
  async function setMedia(key, blob){
    const db = await open();
    return new Promise((res, rej)=>{
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(blob, key);
      tx.oncomplete = ()=>res(true);
      tx.onerror = ()=>rej(tx.error);
    });
  }
  async function getMedia(key){
    const db = await open();
    return new Promise((res, rej)=>{
      const tx = db.transaction(STORE, "readonly");
      const r = tx.objectStore(STORE).get(key);
      r.onsuccess = ()=> res(r.result || null);
      r.onerror = ()=> rej(r.error);
    });
  }
  async function delMedia(key){
    const db = await open();
    return new Promise((res, rej)=>{
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = ()=>res(true);
      tx.onerror = ()=>rej(tx.error);
    });
  }
  async function listKeys(){
    const db = await open();
    return new Promise((res, rej)=>{
      const tx = db.transaction(STORE, "readonly");
      const r = tx.objectStore(STORE).getAllKeys();
      r.onsuccess = ()=> res(r.result || []);
      r.onerror = ()=> rej(r.error);
    });
  }
  return { setMedia, getMedia, delMedia, listKeys };
})();

window.STORE = {
  load(){
    try {
      const raw = localStorage.getItem("devioz.content");
      if (!raw) return JSON.parse(JSON.stringify(window.DEFAULT_DATA));
      const obj = JSON.parse(raw);
      // merge defaults for missing keys
      return Object.assign(JSON.parse(JSON.stringify(window.DEFAULT_DATA)), obj);
    } catch { return JSON.parse(JSON.stringify(window.DEFAULT_DATA)); }
  },
  save(data){ localStorage.setItem("devioz.content", JSON.stringify(data)); },
  reset(){ localStorage.removeItem("devioz.content"); }
};

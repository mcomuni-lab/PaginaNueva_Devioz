(function(){
  let data = STORE.load();

  // ---------- Tabs nav
  document.querySelectorAll(".admin-nav a").forEach(a=>{
    a.addEventListener("click", e=>{
      e.preventDefault();
      const id = a.getAttribute("href").slice(1);
      document.querySelectorAll(".admin-nav a").forEach(x=>x.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
      a.classList.add("active");
      document.getElementById(id).classList.add("active");
    });
  });

  function toast(msg){
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    setTimeout(()=>t.classList.remove("show"), 1500);
  }
  function save(){ STORE.save(data); toast("Guardado ✓"); }

  // ---------- TEXTS
  const tForm = document.getElementById("texts-form");
  function renderTexts(){
    tForm.innerHTML = Object.keys(data.texts).map(k=>`
      <div class="field">
        <label>${k}</label>
        <textarea data-key="${k}">${escapeHtml(data.texts[k])}</textarea>
      </div>`).join("");
    tForm.querySelectorAll("textarea").forEach(ta=>{
      ta.addEventListener("change", ()=>{ data.texts[ta.dataset.key] = ta.value; save(); });
    });
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));}

  // ---------- MEDIA
  const mForm = document.getElementById("media-form");
  async function renderMedia(){
    mForm.innerHTML = "";
    for (const key of data.mediaKeys){
      const wrap = document.createElement("div");
      wrap.className = "media-item";
      const blob = await DB.getMedia(key);
      const isVideo = key.endsWith(".video") || (blob && blob.type && blob.type.startsWith("video"));
      const url = blob ? URL.createObjectURL(blob) : "";
      wrap.innerHTML = `
        <label>${key}</label>
        <div class="preview">${url ? (isVideo
          ? `<video src="${url}" controls muted></video>`
          : `<img src="${url}" />`) : `<span style="color:#9fb2b8;font-size:13px">Sin contenido</span>`}</div>
        <div class="actions">
          <label class="btn small">Subir archivo
            <input type="file" hidden accept="image/*,video/*" data-mkey="${key}" />
          </label>
          <button class="btn small ghost" data-del="${key}">Eliminar</button>
        </div>`;
      mForm.appendChild(wrap);
    }
    mForm.querySelectorAll('input[type="file"]').forEach(inp=>{
      inp.addEventListener("change", async ()=>{
        const f = inp.files[0]; if (!f) return;
        await DB.setMedia(inp.dataset.mkey, f);
        toast("Archivo subido ✓");
        renderMedia();
      });
    });
    mForm.querySelectorAll('[data-del]').forEach(b=>{
      b.addEventListener("click", async ()=>{
        await DB.delMedia(b.dataset.del);
        toast("Eliminado");
        renderMedia();
      });
    });
  }

  // ---------- LISTS (services, features, portCats, portItems, advantages, products)
  const schemas = {
    services: {
      title: "services-list",
      fields: [{k:"icon",ph:"Icono (emoji)"},{k:"num",ph:"Número (ej. 150 +)"},{k:"name",ph:"Nombre"}]
    },
    features: {
      title: "features-list",
      fields: [{k:"tag",ph:"Etiqueta"},{k:"title",ph:"Título"},{k:"img",ph:"URL de imagen", full:true}]
    },
    portCats: {
      title: "portcats-list",
      fields: [{k:"key",ph:"clave (ej. web)"},{k:"label",ph:"Etiqueta visible"}],
      wide:true
    },
    portItems: {
      title: "portitems-list",
      fields: [{k:"cat",ph:"Categoría (key)"},{k:"title",ph:"Título"},{k:"img",ph:"URL imagen", full:true}]
    },
    advantages: {
      title: "advantages-list",
      fields: [{k:"icon",ph:"Icono"},{k:"title",ph:"Título"},{k:"desc",ph:"Descripción", full:true}]
    },
    products: {
      title: "products-list",
      fields: [{k:"cat",ph:"Categoría"},{k:"title",ph:"Título"},{k:"accent",ph:"Texto destacado"},{k:"bg",ph:"CSS background", full:true}]
    }
  };

  function renderList(name){
    const s = schemas[name];
    const list = document.getElementById(s.title);
    list.innerHTML = data[name].map((item, idx)=>{
      const inputs = s.fields.map(f=>`
        <div class="${f.full?"full":""}">
          <label>${f.ph}</label>
          <input value="${escapeHtml(item[f.k]||"")}" data-name="${name}" data-idx="${idx}" data-field="${f.k}" />
        </div>`).join("");
      return `<div class="card-row ${s.wide?"wide":""}">${inputs}<button class="del" data-del-name="${name}" data-del-idx="${idx}">🗑</button></div>`;
    }).join("");
    list.querySelectorAll("input").forEach(i=>{
      i.addEventListener("change", ()=>{
        data[i.dataset.name][+i.dataset.idx][i.dataset.field] = i.value;
        save();
      });
    });
    list.querySelectorAll("[data-del-name]").forEach(b=>{
      b.addEventListener("click", ()=>{
        if(!confirm("¿Eliminar este elemento?")) return;
        data[b.dataset.delName].splice(+b.dataset.delIdx,1);
        save(); renderList(b.dataset.delName);
      });
    });
  }

  document.querySelectorAll("[data-add]").forEach(b=>{
    b.addEventListener("click", ()=>{
      const name = b.dataset.add;
      const empty = {};
      schemas[name].fields.forEach(f=>empty[f.k]="");
      data[name].push(empty); save(); renderList(name);
    });
  });

  // ---------- Header actions
  document.getElementById("btn-export").addEventListener("click", ()=>{
    const blob = new Blob([JSON.stringify(data,null,2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "devioz-content.json"; a.click();
    URL.revokeObjectURL(url);
  });
  document.getElementById("file-import").addEventListener("change", e=>{
    const f = e.target.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = ()=>{
      try { data = JSON.parse(r.result); STORE.save(data); renderAll(); toast("Importado ✓"); }
      catch { alert("JSON inválido"); }
    };
    r.readAsText(f);
  });
  document.getElementById("btn-reset").addEventListener("click", async ()=>{
    if(!confirm("Esto restaurará todos los textos y eliminará las imágenes/videos subidos. ¿Continuar?")) return;
    STORE.reset();
    for (const k of await DB.listKeys()) await DB.delMedia(k);
    data = STORE.load();
    renderAll();
    toast("Restaurado");
  });

  function renderAll(){
    renderTexts(); renderMedia();
    Object.keys(schemas).forEach(renderList);
  }
  renderAll();
})();

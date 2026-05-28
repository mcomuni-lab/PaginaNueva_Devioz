(async function(){
  const data = STORE.load();

  // --- COLORES: aplicar variables CSS al root
  if (data.colors) {
    const root = document.documentElement;
    Object.entries(data.colors).forEach(([k,v])=> root.style.setProperty(k, v));
  }

  // --- TEXTOS
  document.querySelectorAll("[data-edit]").forEach(el=>{
    const k = el.getAttribute("data-edit");
    if (data.texts[k] !== undefined) el.textContent = data.texts[k];
  });

  // --- MEDIA (logo, hero.image, hero.video) desde IndexedDB
  const mediaEls = document.querySelectorAll("[data-media]");
  for (const el of mediaEls){
    const key = el.getAttribute("data-media");
    const blob = await DB.getMedia(key);
    if (blob){
      const url = URL.createObjectURL(blob);
      el.src = url;
      if (el.tagName === "VIDEO"){ el.load(); el.play().catch(()=>{}); }
    } else {
      if (key === "hero.image" && el.tagName === "IMG"){
        el.src = "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=1200";
      }
    }
  }

  // --- FONDOS DE SECCIÓN desde IndexedDB
  // Mapeo clave → selector CSS de la sección
  const BG_SECTIONS = {
    "bg.inicio":          "#inicio",
    "bg.servicios":       "#servicios",
    "bg.caracteristicas": "#caracteristicas",
    "bg.portafolio":      "#portafolio",
    "bg.ventajas":        "#ventajas",
    "bg.productos":       "#productos",
    "bg.footer":          "#contacto"
  };
  for (const [key, selector] of Object.entries(BG_SECTIONS)){
    const blob = await DB.getMedia(key);
    if (blob){
      const url = URL.createObjectURL(blob);
      const el = document.querySelector(selector);
      if (el){
        el.style.backgroundImage = `url('${url}')`;
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center";
        el.style.backgroundRepeat = "no-repeat";
        // overlay oscuro para mantener legibilidad del texto
        el.style.backgroundBlendMode = "overlay";
      }
    }
  }

  // --- SERVICIOS
  const sg = document.getElementById("services-grid");
  sg.innerHTML = data.services.map(s=>{
    const match = (s.num||"").match(/(\d+)/);
    const numVal = match ? parseInt(match[1]) : 0;
    const suffix = (s.num||"").replace(/\d+/,"").trim();
    return `<div class="service-card">
      <div class="icon">${s.icon||"⚙️"}</div>
      <div class="num" data-target="${numVal}" data-suffix="${suffix}">0</div>
      <div class="name">${s.name||""}</div>
    </div>`;
  }).join("");

  const counters = sg.querySelectorAll(".num[data-target]");
  const animateCounter = (el) => {
    const target = +el.dataset.target;
    const suffix = el.dataset.suffix || "";
    const duration = 1500;
    const step = target / (duration / 16);
    let current = 0;
    const timer = setInterval(()=>{
      current += step;
      if(current >= target){
        el.textContent = target + " " + suffix;
        clearInterval(timer);
      } else {
        el.textContent = Math.floor(current) + " " + suffix;
      }
    }, 16);
  };
  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){ animateCounter(entry.target); observer.unobserve(entry.target); }
    });
  }, {threshold: 0.5});
  counters.forEach(c => observer.observe(c));

  // --- CARACTERÍSTICAS
  const fg = document.getElementById("features-grid");
  fg.innerHTML = data.features.map(f=>`
    <div class="feature-card">
      <img src="${f.img||""}" alt="${f.title||""}" loading="lazy" />
      <span class="tag">${f.tag||""}</span>
      <div class="title">${f.title||""}</div>
    </div>`).join("");

  // --- PORTAFOLIO
  const tabs = document.getElementById("port-tabs");
  const grid = document.getElementById("port-grid");
  function renderPort(activeKey){
    tabs.innerHTML = data.portCats.map(c=>{
      const count = c.key==="todos" ? data.portItems.length : data.portItems.filter(i=>i.cat===c.key).length;
      return `<button class="port-tab ${c.key===activeKey?"active":""}" data-k="${c.key}">${c.label} <span class="count">${count}</span></button>`;
    }).join("");
    const items = activeKey==="todos" ? data.portItems : data.portItems.filter(i=>i.cat===activeKey);
    grid.innerHTML = items.map(i=>{
      const cat = data.portCats.find(c=>c.key===i.cat);
      return `<div class="port-card">
        <img src="${i.img||""}" alt="${i.title||""}" loading="lazy" />
        <div class="info"><div class="cat">${cat?cat.label:""}</div><div class="title">${i.title||""}</div></div>
      </div>`;
    }).join("");
    tabs.querySelectorAll(".port-tab").forEach(t=>{ t.onclick = ()=> renderPort(t.dataset.k); });
  }
  renderPort("todos");

  // --- VENTAJAS
  const ag = document.getElementById("advantages-grid");
  ag.innerHTML = data.advantages.map(a=>`
    <div class="adv-card">
      <div class="icon">${a.icon||"⭐"}</div>
      <h4>${a.title||""}</h4>
      <p>${a.desc||""}</p>
    </div>`).join("");

  // --- PRODUCTOS
  const pg = document.getElementById("products-grid");
  pg.innerHTML = data.products.map(p=>`
    <div class="prod-card" style="background:${p.bg||"#1a2e36"}">
      <div>
        <div class="cat">${p.cat||""}</div>
        <h3>${p.title||""} <div class="accent-line">${p.accent||""}</div></h3>
      </div>
      <a href="#" class="btn">Ver paquetes →</a>
    </div>`).join("");

  // --- Smooth nav highlight
  const links = document.querySelectorAll(".nav-link");
  window.addEventListener("scroll", ()=>{
    const y = window.scrollY + 120;
    document.querySelectorAll("section[id]").forEach(s=>{
      if (s.offsetTop <= y && s.offsetTop + s.offsetHeight > y){
        links.forEach(l=>l.classList.toggle("active", l.getAttribute("href")==="#"+s.id));
      }
    });
  });
})();
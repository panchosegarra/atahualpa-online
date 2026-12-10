/* Atahualpa: Memoria hist\u00f3rica. Plataforma v2 (sin dependencias, sin servidor). */
(() => {
"use strict";
const D = window.DATA;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const img = (n, chica) => `img/img-${String(n).padStart(2, "0")}${chica ? "-s" : ""}.webp`;
const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const pocoMov = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tactil = matchMedia("(hover: none)").matches;
const guardar = (k, v) => { try { localStorage.setItem("atahualpa_" + k, JSON.stringify(v)); } catch (e) {} };
const leer = (k, d) => { try { const v = localStorage.getItem("atahualpa_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const CAP = n => n === 0 ? "Introducci\u00f3n" : "Cap\u00edtulo " + n;
const dos = n => String(n).padStart(2, "0");
const sinTilde = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function aviso(t) { const a = $("#aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("on"), 2600); }
function confeti() {
  if (pocoMov) return;
  const col = ["#c2512a", "#e8a83a", "#17807a", "#4f7a3a", "#f4ead8"];
  for (let i = 0; i < 50; i++) { const c = document.createElement("i"); c.className = "confeti";
    c.style.cssText = `left:${Math.random() * 100}vw;background:${col[i % 5]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * .5}s`;
    document.body.appendChild(c); setTimeout(() => c.remove(), 5200); }
}

/* ---------- \u00edconos propios (SVG) ---------- */
const T = "#3b2416";
const ICO = {
  camino: `<svg viewBox="0 0 48 48"><path d="M8 40c6-10 14-4 18-12s14-6 14-20" fill="none" stroke="${T}" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round"/><circle cx="8" cy="40" r="5" fill="#c2512a" stroke="${T}" stroke-width="2.5"/><path d="M40 4l6 8h-12z" fill="#e8a83a" stroke="${T}" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
  mapa: `<svg viewBox="0 0 48 48"><path d="M6 10l12-4 12 4 12-4v32l-12 4-12-4-12 4z" fill="#f4ead8" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><path d="M18 6v32M30 10v32" stroke="${T}" stroke-width="2.5"/><path d="M24 14c-4 0-6 3-6 6 0 4 6 10 6 10s6-6 6-10c0-3-2-6-6-6z" fill="#c2512a" stroke="${T}" stroke-width="2.5"/></svg>`,
  testigo: `<svg viewBox="0 0 48 48"><rect x="6" y="22" width="36" height="20" fill="#e8a83a" stroke="${T}" stroke-width="3"/><path d="M4 22L24 8l20 14z" fill="#c2512a" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="14" fill="${T}"/></svg>`,
  lector: `<svg viewBox="0 0 48 48"><path d="M24 12C18 8 10 8 5 10v28c5-2 13-2 19 2 6-4 14-4 19-2V10c-5-2-13-2-19 2z" fill="#f4ead8" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v28" stroke="${T}" stroke-width="3"/><path d="M10 18h9M10 24h9M29 18h9M29 24h9" stroke="#c2512a" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  chasqui: `<svg viewBox="0 0 48 48"><circle cx="28" cy="9" r="5" fill="#c2512a" stroke="${T}" stroke-width="2.5"/><path d="M26 16l-6 12 8 4-4 12M22 26l-10 4M26 18l10 6 6-4M20 28l-8 10" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16h8M2 22h8" stroke="#17807a" stroke-width="3" stroke-linecap="round"/></svg>`,
  amauta: `<svg viewBox="0 0 48 48"><path d="M14 6h20v8a10 10 0 0 1-20 0z" fill="#e8a83a" stroke="${T}" stroke-width="3"/><path d="M14 9H7a6 6 0 0 0 7 8M34 9h7a6 6 0 0 1-7 8" fill="none" stroke="${T}" stroke-width="3"/><path d="M24 24v8M16 42h16l-2-10H18z" fill="#c2512a" stroke="${T}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  quipu: `<svg viewBox="0 0 48 48"><path d="M4 8h40" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M10 8v30M20 8v22M30 8v34M40 8v18" stroke="#c2512a" stroke-width="3"/><circle cx="10" cy="22" r="3.5" fill="${T}"/><circle cx="20" cy="18" r="3.5" fill="#17807a"/><circle cx="30" cy="30" r="3.5" fill="${T}"/><circle cx="40" cy="16" r="3.5" fill="#e8a83a" stroke="${T}" stroke-width="1.5"/></svg>`,
  habla: `<svg viewBox="0 0 48 48"><path d="M6 8h36v24H20l-10 8v-8H6z" fill="#17807a" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><path d="M14 17h20M14 24h12" stroke="#f4ead8" stroke-width="3" stroke-linecap="round"/></svg>`,
  memoria: `<svg viewBox="0 0 48 48"><rect x="4" y="8" width="18" height="24" rx="3" fill="#c2512a" stroke="${T}" stroke-width="3" transform="rotate(-8 13 20)"/><rect x="24" y="14" width="18" height="24" rx="3" fill="#e8a83a" stroke="${T}" stroke-width="3" transform="rotate(8 33 26)"/><path d="M33 20l4 6-4 6-4-6z" fill="${T}" transform="rotate(8 33 26)"/></svg>`,
  aprende: `<svg viewBox="0 0 48 48"><path d="M4 18L24 8l20 10-20 10z" fill="#4f7a3a" stroke="${T}" stroke-width="3" stroke-linejoin="round"/><path d="M12 22v10c6 5 18 5 24 0V22" fill="none" stroke="${T}" stroke-width="3"/><path d="M44 18v12" stroke="${T}" stroke-width="3" stroke-linecap="round"/></svg>`,
  juega: `<svg viewBox="0 0 48 48"><rect x="4" y="14" width="40" height="22" rx="11" fill="#c2512a" stroke="${T}" stroke-width="3"/><path d="M14 20v10M9 25h10" stroke="#f4ead8" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="22" r="2.8" fill="#f4ead8"/><circle cx="37" cy="28" r="2.8" fill="#f4ead8"/></svg>`,
  lee: `<svg viewBox="0 0 48 48"><rect x="8" y="5" width="28" height="38" rx="3" fill="#e8a83a" stroke="${T}" stroke-width="3"/><path d="M14 5v38" stroke="${T}" stroke-width="3"/><path d="M20 14h10M20 20h10" stroke="${T}" stroke-width="2.5" stroke-linecap="round"/><path d="M36 30l6 6-6 6" fill="none" stroke="${T}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
const ICO_RUTAS = ["aprende", "juega", "lee"];
$$(".ruta-ico").forEach((e, i) => e.innerHTML = ICO[ICO_RUTAS[i]]);
const ICO_JUEGOS = { chasqui: "chasqui", quiz: "amauta", ordena: "quipu", glosario: "habla", memoria: "memoria" };
$$(".cartucho").forEach(b => $(".c-ico", b).innerHTML = ICO[ICO_JUEGOS[b.dataset.juego]]);

/* ---------- insignias ---------- */
const INSIGNIAS = [
  { id: "caminante", nombre: "Caminante", ico: "camino", color: "#cfe0c3", reto: "Abre 8 paradas del camino de Atahualpa.", ir: "#camino" },
  { id: "explorador", nombre: "Explorador", ico: "mapa", color: "#f5d697", reto: "Visita los 6 lugares del mapa y los 4 suyos.", ir: "#mapa" },
  { id: "testigo", nombre: "Testigo de Cajamarca", ico: "testigo", color: "#f2c2ac", reto: "Recorre las 8 escenas de Cajamarca, 1532.", ir: "#cajamarca" },
  { id: "lector", nombre: "Lector amauta", ico: "lector", color: "#f4ead8", reto: "Abre 3 cap\u00edtulos del librero.", ir: "#libreria" },
  { id: "chasqui", nombre: "Chasqui", ico: "chasqui", color: "#bfdcd6", reto: "Termina una carrera de El Chasqui con medalla.", ir: "#arcade", juego: "chasqui" },
  { id: "amauta", nombre: "Amauta", ico: "amauta", color: "#f5d697", reto: "Saca 70 % o m\u00e1s en el Desaf\u00edo Amauta.", ir: "#arcade", juego: "quiz" },
  { id: "quipucamayoc", nombre: "Quipucamayoc", ico: "quipu", color: "#f2c2ac", reto: "Ordena el Quipu del tiempo sin errores.", ir: "#arcade", juego: "ordena" },
  { id: "habla", nombre: "Habla andino", ico: "habla", color: "#cfe0c3", reto: "Descubre las 24 palabras o acierta 8 de 10 en el reto.", ir: "#arcade", juego: "glosario" },
  { id: "memoria", nombre: "Memoria viva", ico: "memoria", color: "#bfdcd6", reto: "Completa el juego de memoria.", ir: "#arcade", juego: "memoria" },
];
let ganadas = new Set(leer("insignias", []));
const icoIns = x => `<span class="ins-ico" style="background:${x.color}">${ICO[x.ico]}</span>`;
function pintarInsignias() {
  $("#insigniasGrid").innerHTML = INSIGNIAS.map(x => `<button class="insignia${ganadas.has(x.id) ? " ganada" : ""}" data-ir="${x.id}" title="${esc(x.reto)}">${icoIns(x)}<span>${esc(x.nombre)}</span></button>`).join("");
  $$("#insigniasGrid .insignia").forEach(b => b.addEventListener("click", () => irA(INSIGNIAS.find(x => x.id === b.dataset.ir))));
  $("#mpNum").textContent = ganadas.size; $("#mpTotal").textContent = INSIGNIAS.length;
  $("#mpBarra").style.width = ganadas.size / INSIGNIAS.length * 100 + "%";
}
function irA(x) {
  cerrarModales();
  if (x.juego) elegirJuego(x.juego);
  const s = $(x.ir); if (s) s.scrollIntoView({ behavior: pocoMov ? "auto" : "smooth" });
}
function ganar(id) {
  if (ganadas.has(id)) return;
  const x = INSIGNIAS.find(i => i.id === id); if (!x) return;
  ganadas.add(id); guardar("insignias", [...ganadas]); pintarInsignias();
  const l = $("#logro");
  l.innerHTML = `${icoIns(x)}<div><small>INSIGNIA GANADA \u00b7 ${ganadas.size}/${INSIGNIAS.length}</small><b>${esc(x.nombre)}</b><span>${esc(x.reto)}</span></div>`;
  l.classList.add("on"); clearTimeout(ganar.t); ganar.t = setTimeout(() => l.classList.remove("on"), 4200);
  const mp = $("#btnInsignias"); mp.classList.remove("pulso"); void mp.offsetWidth; mp.classList.add("pulso");
  confeti();
  if (ganadas.size === INSIGNIAS.length) setTimeout(() => aviso("\u00a1Completaste las 9 insignias!"), 4400);
}
function abrirPanelInsignias() {
  $("#panelInsCuerpo").innerHTML = `<h2>Mis insignias</h2><p class="sub">${ganadas.size} de ${INSIGNIAS.length} ganadas. Se guardan en este dispositivo.</p>
    <div class="ins-lista">${INSIGNIAS.map(x => `<div class="ins-fila${ganadas.has(x.id) ? " ganada" : ""}">${icoIns(x)}<div><b>${esc(x.nombre)}</b><span>${esc(x.reto)}</span></div><a href="${x.ir}" data-ins="${x.id}">${ganadas.has(x.id) ? "Ganada \u2713" : "Ir al reto"}</a></div>`).join("")}</div>`;
  $$("[data-ins]", $("#panelInsCuerpo")).forEach(a => a.addEventListener("click", e => { e.preventDefault(); irA(INSIGNIAS.find(x => x.id === a.dataset.ins)); }));
  abrirModal($("#panelInsignias"));
}
$("#btnInsignias").addEventListener("click", abrirPanelInsignias);
pintarInsignias();

/* ---------- modales ---------- */
function abrirModal(m) { m.classList.add("abierto"); m.setAttribute("aria-hidden", "false"); document.body.classList.add("bloqueado"); const h = $(".lector-hoja", m); if (h) h.scrollTop = 0; setTimeout(() => { const c = $(".cerrar", m); c && c.focus({ preventScroll: true }); }, 350); }
function cerrarModales() { $$(".lector,.visor").forEach(m => { m.classList.remove("abierto"); m.setAttribute("aria-hidden", "true"); }); document.body.classList.remove("bloqueado"); }
document.addEventListener("click", e => { if (e.target.closest("[data-cerrar]")) cerrarModales(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarModales(); });

/* ---------- precarga ---------- */
(function precarga() {
  let p = 0; const pct = $("#precargaPct");
  const t = setInterval(() => { p = Math.min(p + Math.random() * 16, 96); pct.textContent = Math.round(p) + "%"; }, 100);
  let hecho = false;
  const fin = () => { if (hecho) return; hecho = true; clearInterval(t); pct.textContent = "100%"; setTimeout(() => $("#precarga").classList.add("fuera"), 250); };
  if (document.readyState === "complete") setTimeout(fin, 400); else addEventListener("load", () => setTimeout(fin, 250));
  setTimeout(fin, 4000);
})();

/* ---------- navegaci\u00f3n ---------- */
(function nav() {
  const n = $("#nav"); let ult = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (y > ult + 4 && y > 700 && !document.body.classList.contains("menu-abierto")) n.classList.add("oculto");
    else if (y < ult - 4) n.classList.remove("oculto");
    ult = y;
  }, { passive: true });
  $("#hamburguesa").addEventListener("click", () => document.body.classList.toggle("menu-abierto"));
  $$("#menu a").forEach(a => a.addEventListener("click", () => document.body.classList.remove("menu-abierto")));
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$("#menu a").forEach(a => a.classList.toggle("actual", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("#menu a").forEach(a => { const s = $(a.getAttribute("href")); s && obs.observe(s); });
})();

/* ---------- aparici\u00f3n y contadores ---------- */
const obsRevelar = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visto"); obsRevelar.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
const revelar = (els, paso = 60) => els.forEach((e, i) => { e.classList.add("revelar"); e.style.transitionDelay = (i % 6) * paso + "ms"; obsRevelar.observe(e); });
function contar(el, fin, dur = 1500, suf = "") {
  const dec = (String(fin).split(".")[1] || "").length, ini = performance.now();
  (function t(a) { const p = Math.min((a - ini) / dur, 1), v = fin * (1 - Math.pow(1 - p, 3));
    el.textContent = v.toFixed(dec).replace(".", ",") + suf; if (p < 1) requestAnimationFrame(t); })(ini);
}
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { $$("[data-contar]", e.target).forEach(b => contar(b, +b.dataset.contar)); o.unobserve(e.target); } }), { threshold: .3 }).observe($("#cifras"));
revelar([...$$(".ruta"), ...$$(".cifra")]);

/* ---------- portada: collage que sigue al cursor ---------- */
(function collage() {
  const c = $("#heroCollage"); if (tactil || pocoMov || !c) return;
  const fotos = $$(".foto", c);
  $("#inicio").addEventListener("pointermove", e => {
    const px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
    fotos.forEach(f => { const k = +f.dataset.p || 10; f.style.setProperty("--mx", (px * k) + "px"); f.style.setProperty("--my", (py * k) + "px"); });
  });
})();

/* ---------- 01 camino desplegable ---------- */
(function camino() {
  const H = D.historia.linea_tiempo, cont = $("#rutaTiempo");
  const abiertas = new Set(leer("paradas", []));
  cont.innerHTML = H.map((h, i) => `
    <article class="parada${abiertas.has(i) ? " vista" : ""}" data-n="${dos(i + 1)}" data-i="${i}">
      <button class="p-cab" aria-expanded="false" aria-controls="parada${i}">
        <img class="p-mini" src="${img(h.img, 1)}" alt="" loading="lazy">
        <span><span class="p-fecha">${esc(h.fecha)}</span><h3>${esc(h.titulo)}</h3></span>
        <span class="p-mas" aria-hidden="true">+</span>
      </button>
      <div class="p-cuerpo" id="parada${i}"><div><div class="p-in">
        <img src="${img(h.img)}" alt="" loading="lazy">
        <p>${esc(h.texto)}</p>
        ${h.cita ? `<blockquote>\u00ab${esc(h.cita)}\u00bb</blockquote>` : ""}
        ${h.capitulo != null ? `<button class="p-cap chip" data-cap="${h.capitulo}">Leer m\u00e1s en ${CAP(h.capitulo)} \u2192</button>` : ""}
      </div></div></div>
    </article>`).join("");
  $$(".parada", cont).forEach(p => {
    const b = $(".p-cab", p);
    b.addEventListener("click", () => {
      const abre = !p.classList.contains("abierta");
      p.classList.toggle("abierta", abre); b.setAttribute("aria-expanded", abre);
      if (abre) { p.classList.add("vista"); abiertas.add(+p.dataset.i); guardar("paradas", [...abiertas]); if (abiertas.size >= 8) ganar("caminante"); }
    });
  });
  $$("[data-cap]", cont).forEach(b => b.addEventListener("click", () => abrirLector(+b.dataset.cap)));
  revelar($$(".parada", cont), 40);
})();

/* ---------- 02 mapa y chakana ---------- */
const exploracion = { lugares: new Set(leer("lugares", [])), suyos: new Set(leer("suyos", [])) };
const revisarExplorador = () => { if (exploracion.lugares.size >= D.historia.lugares.length && exploracion.suyos.size >= 4) ganar("explorador"); };
(function mapa() {
  const M = D.mapa, svg = $("#mapaSvg");
  // lugares en el orden del camino, de norte a sur
  const ORDEN = ["Caranqui", "Quito", "Ingapirca", "Tumibamba (Tomebamba)", "Cajamarca", "Cusco"];
  const L = [...D.historia.lugares].sort((a, b) => (ORDEN.indexOf(a.nombre) + 99) % 99 - (ORDEN.indexOf(b.nombre) + 99) % 99);
  if (!M) return;
  svg.setAttribute("viewBox", `0 0 ${M.W} ${M.H}`);
  // pines: ajuste m\u00ednimo para que los cercanos no se pisen; etiqueta a un lado
  const AJUSTE = { "Ingapirca": [0, -4], "Tumibamba (Tomebamba)": [0, 5] };
  const LADO = { "Caranqui": [14, -6, "start"], "Quito": [-14, 8, "end"], "Ingapirca": [-14, -2, "end"], "Tumibamba (Tomebamba)": [14, 10, "start"], "Cajamarca": [14, 5, "start"], "Cusco": [14, 5, "start"] };
  const pos = n => { const p = M.pins[n] || [0, 0], a = AJUSTE[n] || [0, 0]; return [p[0] + a[0], p[1] + a[1]]; };
  const corto = n => n.replace(/\s*\(.*\)/, "");
  const ruta = ORDEN.map(pos);
  let d = `M${ruta[0][0]} ${ruta[0][1]}`;
  for (let i = 1; i < ruta.length; i++) { const [x0, y0] = ruta[i - 1], [x1, y1] = ruta[i]; d += ` Q${(x0 + x1) / 2 + (y1 - y0) * .12} ${(y0 + y1) / 2 - (x1 - x0) * .12} ${x1} ${y1}`; }
  const foco = ["Ecuador", "Peru"];
  svg.innerHTML = `<rect width="${M.W}" height="${M.H}" fill="#bfdcd6"/>
    ${Object.entries(M.paises).map(([k, p]) => `<path class="pais${foco.includes(k) ? " foco" : ""}" d="${p}"/>`).join("")}
    <text class="pais-nom" x="176" y="126" style="font-size:12px">ECUADOR</text><text class="pais-nom" x="250" y="430">PER\u00da</text>
    <text class="mar-nom" x="30" y="470">Oc\u00e9ano Pac\u00edfico</text>
    <path class="camino-inca" d="${d}"/>
    ${L.map((l, i) => { const [x, y] = pos(l.nombre), s = LADO[l.nombre] || [14, 5, "start"];
      return `<g class="pin" data-i="${i}" tabindex="0" role="button" aria-label="${esc(l.nombre)}"><circle class="halo" cx="${x}" cy="${y}" r="9"/><circle class="cuerpo" cx="${x}" cy="${y}" r="9"/><text class="num" x="${x}" y="${y + 4}">${i + 1}</text><text class="etq" x="${x + s[0]}" y="${y + s[1]}" text-anchor="${s[2]}">${esc(corto(l.nombre))}</text></g>`; }).join("")}`;
  const pins = $$(".pin", svg);
  exploracion.lugares.forEach(i => pins[i] && pins[i].classList.add("visto"));
  const elegir = (i, marcar = true) => {
    i = (i + L.length) % L.length; const l = L[i];
    pins.forEach((p, k) => p.classList.toggle("activo", k === i));
    if (marcar) { pins[i].classList.add("visto"); exploracion.lugares.add(i); guardar("lugares", [...exploracion.lugares]); revisarExplorador(); }
    $("#lugarPanel").innerHTML = `<article class="lugar-card"><div class="tocapu-banda" aria-hidden="true"></div><div>
      <p class="p-fecha">Lugar ${i + 1} de ${L.length}</p><h3>${esc(l.nombre)}</h3><span class="rol">${esc(l.rol)}</span><p>${esc(l.texto)}</p>
      <div class="lugar-pasos"><button class="btn btn-chico btn-borde" data-l="${i - 1}">\u2190 Anterior</button><span>${exploracion.lugares.size}/${L.length} visitados</span><button class="btn btn-chico btn-terra" data-l="${i + 1}">Siguiente \u2192</button></div></div></article>`;
    $$("[data-l]", $("#lugarPanel")).forEach(b => b.addEventListener("click", () => elegir(+b.dataset.l)));
  };
  pins.forEach(p => { p.addEventListener("click", () => elegir(+p.dataset.i)); p.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), elegir(+p.dataset.i))); });
  elegir(0, false);
})();
(function chakana() {
  const svg = $("#chakana");
  const orden = ["Chinchaysuyo", "Antisuyo", "Collasuyo", "Cuntisuyo"];
  const S = orden.map(n => D.historia.suyos.find(s => s.nombre === n) || { nombre: n, texto: "" });
  const COLOR = ["#c2512a", "#17807a", "#e8a83a", "#4f7a3a"];
  // cuarto de chakana escalonada (arriba a la izquierda); los otros tres son el mismo girado 90\u00b0
  const Q = "200,24 154,24 154,70 108,70 108,108 70,108 70,154 24,154 24,200 200,200";
  const ETQ = [[132, 142], [268, 142], [268, 274], [132, 274]], INI = ["CH", "AN", "CO", "CU"];
  svg.innerHTML = S.map((s, i) => `<g class="q q-${i}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(s.nombre)}"><polygon points="${Q}" transform="rotate(${i * 90} 200 200)"/></g>`).join("") +
    S.map((s, i) => `<text class="chak-txt" x="${ETQ[i][0]}" y="${ETQ[i][1]}" style="pointer-events:none">${INI[i]}</text>`).join("") +
    `<circle class="chak-centro" cx="200" cy="200" r="44"/><text class="chak-txt" x="200" y="207" style="font-size:20px;pointer-events:none">Cusco</text>`;
  $("#suyoTabs").innerHTML = S.map((s, i) => `<button class="suyo-tab" role="tab" data-i="${i}"><span class="bola" style="background:${COLOR[i]}"></span>${esc(s.nombre)}</button>`).join("");
  const elegir = (i, marcar = true) => {
    $$(".q", svg).forEach(q => q.classList.toggle("activo", +q.dataset.i === i));
    $$(".suyo-tab").forEach(t => { const on = +t.dataset.i === i; t.classList.toggle("activo", on); t.setAttribute("aria-selected", on); });
    $("#suyoTxt").innerHTML = `<h4>${esc(S[i].nombre)}</h4><p>${esc(S[i].texto || "El libro no detalla esta regi\u00f3n.")}</p>`;
    if (marcar) { exploracion.suyos.add(i); guardar("suyos", [...exploracion.suyos]); revisarExplorador(); }
  };
  $$(".q", svg).forEach(q => { q.addEventListener("click", () => elegir(+q.dataset.i)); q.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), elegir(+q.dataset.i))); });
  $$(".suyo-tab").forEach(t => t.addEventListener("click", () => elegir(+t.dataset.i)));
  elegir(0, false);
})();

/* ---------- 03 Cajamarca ---------- */
/* ---------- 03 desde el Ecuador ---------- */
(function ecuador() {
  const E = D.historia.ecuador; if (!E) return;
  const leerMas = n => `<button class="chip ec-cap" data-cap="${n}">Leer m\u00e1s en ${CAP(n)} \u2192</button>`;
  $("#ecIntro").innerHTML = `
    <figure class="ec-intro-img"><img src="${img(E.intro.img)}" alt="Territorio del norte andino" loading="lazy"></figure>
    <div class="ec-intro-txt"><p>${esc(E.intro.texto)}</p><blockquote>\u00ab${esc(E.intro.cita)}\u00bb</blockquote>${leerMas(E.intro.capitulo)}</div>`;
  const O = E.origen, ficha = (x, cls) => `<article class="ec-ficha ${cls}"><span class="ec-linaje">${esc(x.linaje)}</span><h4>${esc(x.nombre)}</h4><p>${esc(x.texto)}</p></article>`;
  $("#ecOrigen").innerHTML = `${ficha(O.padre, "sol")}<span class="ec-signo" aria-hidden="true">+</span>${ficha(O.madre, "tierra")}<span class="ec-signo" aria-hidden="true">=</span>${ficha(O.hijo, "hijo")}
    <div class="ec-origen-pie"><blockquote>\u00ab${esc(O.cita)}\u00bb</blockquote>${leerMas(O.capitulo)}</div>`;
  $("#ecPueblos").innerHTML = E.pueblos.map((p, i) => `
    <button class="ec-pueblo${i === 0 ? " abierto" : ""}" aria-expanded="${i === 0}">
      <span class="ec-p-img"><img src="${img(p.img, 1)}" alt="" loading="lazy"></span>
      <span class="ec-zona">${esc(p.zona)}</span>
      <b>${esc(p.nombre)}</b>
      <span class="ec-p-txt"><span>${esc(p.texto)}</span><q>${esc(p.cita)}</q></span>
    </button>`).join("");
  $$(".ec-pueblo").forEach(b => b.addEventListener("click", () => {
    $$(".ec-pueblo").forEach(o => { const s = o === b; o.classList.toggle("abierto", s); o.setAttribute("aria-expanded", s); });
  }));
  const Q = E.quito;
  $("#ecQuito").innerHTML = `<div><span class="ec-linaje">Cap\u00edtulo ${Q.capitulo}</span><h3>${esc(Q.titulo)}</h3><p>${esc(Q.texto)}</p></div>
    <div class="ec-quito-der"><blockquote>\u00ab${esc(Q.cita)}\u00bb</blockquote><a class="chip" href="#mapa">Ver Quito y el norte en el mapa \u2191</a></div>`;
  $("#ecMemoria").innerHTML = E.memoria.map(m => `<article class="ec-mem"><img src="${img(m.img, 1)}" alt="" loading="lazy"><h4>${esc(m.titulo)}</h4><p>${esc(m.texto)}</p></article>`).join("");
  $("#ecCierre").innerHTML = `\u00ab${esc(E.cierre.cita)}\u00bb <cite>${CAP(E.cierre.capitulo)}</cite>`;
  $$(".ec-cap").forEach(b => b.addEventListener("click", () => abrirLector(+b.dataset.cap)));
  revelar([$("#ecIntro"), ...$$(".ec-ficha"), ...$$(".ec-pueblo"), $("#ecQuito"), ...$$(".ec-mem")], 70);
})();

(function cajamarca() {
  const E = D.historia.cajamarca_escenas;
  $("#cajaImgs").innerHTML = E.map((e, i) => `<img src="${img(e.img)}" alt="" ${i ? 'loading="lazy"' : ""} data-i="${i}">`).join("");
  $("#cajaPuntos").innerHTML = E.map(() => "<i></i>").join("");
  $("#cajaEscenas").innerHTML = E.map((e, i) => `<div class="escena" data-i="${i}"><div class="escena-tarjeta"><p class="n">ESCENA ${dos(i + 1)} DE ${dos(E.length)}</p><h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p>${e.cita ? `<blockquote>\u00ab${esc(e.cita)}\u00bb</blockquote>` : ""}</div></div>`).join("");
  const imgs = $$("#cajaImgs img"), puntos = $$("#cajaPuntos i"), vistas = new Set();
  const activar = (i, marcar = true) => {
    imgs.forEach(m => m.classList.toggle("on", +m.dataset.i === i));
    puntos.forEach((p, k) => p.classList.toggle("on", k === i));
    $$(".escena").forEach(s => s.classList.toggle("on", +s.dataset.i === i));
    document.dispatchEvent(new CustomEvent("caja-escena", { detail: i }));
    if (marcar) { vistas.add(i); if (vistas.size === E.length) ganar("testigo"); }
  };
  activar(0, false);
  const o = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && activar(+e.target.dataset.i)), { rootMargin: "-45% 0px -45% 0px" });
  $$(".escena").forEach(s => o.observe(s));
})();

/* ---------- frases ---------- */
(function frases() {
  const h = D.historia.frases.map(f => `<p class="frase">${esc(f.texto)}</p>`).join("");
  $("#frasesCinta").innerHTML = h + h;
})();

/* ---------- 04 librero y lector ---------- */
let leidos = new Set(leer("leidos", []));
(function librero() {
  $("#estante").innerHTML = D.capitulos.map((c, i) => `<button class="tomo c${i % 6}${leidos.has(c.num) ? " ya" : ""}" data-n="${c.num}" aria-label="${esc(CAP(c.num) + ": " + c.titulo)}">
    <span class="t-num">${c.num ? c.num : "In"}</span><span class="t-tit">${esc(c.titulo.split(":")[0])}</span><span class="t-banda"></span><span class="t-leido">Le\u00eddo</span></button>`).join("");
  $$(".tomo").forEach(t => t.addEventListener("click", () => abrirLector(+t.dataset.n)));
})();
function abrirLector(n) {
  const c = D.capitulos.find(x => x.num === n); if (!c) return;
  const aut = D.autores.filter(a => (a.capitulos || []).includes(n));
  const sig = D.capitulos.find(x => x.num === n + 1);
  $("#lectorCuerpo").innerHTML = `
    <header class="lector-cabeza"><img src="${img(c.img)}" alt=""><div><span class="tag">${CAP(n)}${c.pagina ? " \u00b7 p\u00e1gina " + c.pagina : ""}</span><h2 id="lectorTitulo">${esc(c.titulo)}</h2>${c.gancho ? `<p>${esc(c.gancho)}</p>` : ""}</div></header>
    <div class="lector-cuerpo">
      <h4>Resumen</h4><p class="resumen">${esc(c.resumen)}</p>
      <h4>Tres ideas clave</h4><ul class="ideas">${c.ideas.map((t, i) => `<li><b>${i + 1}</b><span>${esc(t)}</span></li>`).join("")}</ul>
      ${c.frase ? `<h4>Del libro</h4><blockquote class="cita-grande">\u00ab${esc(c.frase)}\u00bb</blockquote>` : ""}
      ${c.apartados && c.apartados.length ? `<h4>\u00cdndice: toca y abre esa p\u00e1gina del PDF</h4><ul class="indice">${c.apartados.map(a => `<li><a class="${a.sub ? "sub" : ""}" href="${D.meta.pdf}#page=${a.p}" target="_blank" rel="noopener"><span>${esc(a.t)}</span><span>p\u00e1g. ${a.p}</span></a></li>`).join("")}</ul>` : ""}
      ${aut.length ? `<h4>Autores del cap\u00edtulo</h4><div class="mini-autores">${aut.map(a => `<span class="mini-autor"><img src="${a.foto}" alt="">${esc(a.nombre)}</span>`).join("")}</div>` : ""}
      <div class="lector-pie">${c.pagina ? `<a class="btn btn-terra" href="${D.meta.pdf}#page=${c.pagina}" target="_blank" rel="noopener">Leer el cap\u00edtulo en el PDF</a>` : ""}
        ${sig ? `<button class="btn btn-borde" data-sig="${sig.num}">Siguiente: ${CAP(sig.num)} \u2192</button>` : ""}</div>
    </div>`;
  abrirModal($("#lector"));
  const b = $("[data-sig]", $("#lector")); if (b) b.addEventListener("click", () => abrirLector(+b.dataset.sig));
  leidos.add(n); guardar("leidos", [...leidos]);
  $$(".tomo").forEach(x => x.classList.toggle("ya", leidos.has(+x.dataset.n)));
  if (leidos.size >= 3) ganar("lector");
}

/* ---------- galer\u00eda polaroid y visor ---------- */
(function galeria() {
  const I = D.imagenes;
  $("#galPista").innerHTML = I.map((m, i) => `<button class="polaroid" data-i="${i}" style="--r:${[-2.5, 1.5, -1, 2.5, -1.5, 1][i % 6]}deg"><img src="${m.archivo.replace(".webp", "-s.webp")}" alt="${esc(m.epigrafe)}" loading="lazy"><figcaption>${esc(m.epigrafe)}<small>${CAP(m.capitulo)}</small></figcaption></button>`).join("");
  let act = 0;
  const ver = i => { act = (i + I.length) % I.length; const m = I[act]; $("#visorImg").src = m.archivo; $("#visorImg").alt = m.epigrafe; $("#visorTxt").textContent = `${m.epigrafe} (${CAP(m.capitulo)}) \u00b7 ${act + 1}/${I.length}`; };
  $$(".polaroid").forEach(b => b.addEventListener("click", () => { ver(+b.dataset.i); abrirModal($("#visor")); }));
  $("#visorAnt").addEventListener("click", () => ver(act - 1)); $("#visorSig").addEventListener("click", () => ver(act + 1));
  document.addEventListener("keydown", e => { if (!$("#visor").classList.contains("abierto")) return; if (e.key === "ArrowLeft") ver(act - 1); if (e.key === "ArrowRight") ver(act + 1); });
  let x0 = null; const v = $("#visor");
  v.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
  v.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) ver(act + (dx < 0 ? 1 : -1)); x0 = null; });
  v.addEventListener("click", e => { if (e.target === v) cerrarModales(); });
})();

/* ---------- 05 en el aula ---------- */
(function aula() {
  const R = D.resultados;
  $("#aulaTop").innerHTML = R.cifras_clave.slice(0, 7).map((c, i) => {
    const num = parseFloat(c.valor.replace(",", ".")), suf = c.valor.replace(/^[\d.,\s]+/, "").trim();
    return `<article class="dato-aula${i ? "" : " grande"}"><b data-num="${num}" data-suf="${esc(suf ? " " + suf : "")}">${esc(c.valor)}</b><h3>${esc(c.etiqueta)}</h3>${i ? "" : `<p>${esc(c.detalle)}</p>`}</article>`;
  }).join("");
  new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; $$("b[data-num]", e.target).forEach(b => contar(b, +b.dataset.num, 1700, b.dataset.suf)); o.unobserve(e.target); }), { threshold: .25 }).observe($("#aulaTop"));
  $("#aulaFases").innerHTML = (R.metodo.fases || []).map((f, i) => `<div class="fase"><p class="n">${i + 1}</p><h3>${esc(f.nombre.replace(/^Fase \d+:\s*/i, ""))}</h3><p>${esc(f.texto)}</p></div>`).join("");
  $("#aulaGraficos").innerHTML = R.tablas.map(t => `<article class="grafico"><h3>${esc(t.titulo.replace(/\s*\(.*\)$/, ""))}</h3><p class="lectura">${esc(t.lectura)}</p>
    ${t.filas.map(f => `<div class="barra" title="${esc(f[1])} respuestas favorables"><span class="barra-et">${esc(f[0])}</span><span class="barra-riel"><span class="barra-lleno" data-p="${parseFloat(f[2].replace(",", "."))}"></span></span><span class="barra-val">${esc(f[2])}</span></div>`).join("")}
    <p class="grafico-nota">Respuestas favorables sobre ${+t.filas[0][1] + +t.filas[0][3]} estudiantes. Fuente: cap\u00edtulo ${t.capitulo} del libro.</p></article>`).join("");
  const og = new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { $$(".barra-lleno", e.target).forEach(b => b.style.transform = `scaleX(${b.dataset.p / 100})`); o.unobserve(e.target); } }), { threshold: .3 });
  $$(".grafico").forEach(g => og.observe(g));
  $("#voces").innerHTML = R.testimonios.map(t => `<figure class="voz"><p>\u00ab${esc(t.texto)}\u00bb</p><cite>${esc(t.quien)}</cite></figure>`).join("");
  $("#componentes").innerHTML = R.componentes_recurso.map((c, i) => { const [a, b] = c.nombre.split(/:\s*/);
    return `<div class="comp"><button class="comp-cab" aria-expanded="false"><span class="comp-n">${["I", "II", "III", "IV", "V"][i] || i + 1}</span><b>${esc(b || a)}</b><small>Ver c\u00f3mo funciona +</small></button><div class="comp-cuerpo"><div><p>${esc(c.texto)}</p></div></div></div>`; }).join("");
  $$(".comp").forEach(c => $(".comp-cab", c).addEventListener("click", () => { const on = c.classList.toggle("abierta"); $(".comp-cab", c).setAttribute("aria-expanded", on); $("small", c).textContent = on ? "Cerrar \u2212" : "Ver c\u00f3mo funciona +"; }));
  revelar([...$$(".dato-aula"), ...$$(".grafico"), ...$$(".voz"), ...$$(".comp")]);
})();

/* ---------- 06 autores ---------- */
(function autores() {
  const A = D.autores;
  $("#caras").innerHTML = A.map((a, i) => `<button class="cara${i ? "" : " activa"}" data-i="${i}" role="tab" aria-label="${esc(a.nombre)}"><img src="${a.foto}" alt="" loading="lazy"></button>`).join("");
  $("#autorPanel").innerHTML = A.map((a, i) => `<div class="autor-ficha${i ? "" : " on"}"><img src="${a.foto}" alt="${esc(a.nombre)}" loading="lazy"><div><h3>${esc(a.nombre)}</h3><p class="tit">${esc((a.titulos || []).join(" \u00b7 "))} \u00b7 ${esc(a.institucion)}</p><p>${esc(a.texto)}</p>
    <div class="autor-meta">${(a.capitulos || []).map(n => `<button class="chip" data-cap="${n}">${CAP(n)}</button>`).join("")}${a.orcid ? `<a class="chip" href="https://orcid.org/${esc(a.orcid)}" target="_blank" rel="noopener">ORCID</a>` : ""}</div></div></div>`).join("");
  const elegir = i => { $$(".cara").forEach((c, k) => { c.classList.toggle("activa", k === i); c.setAttribute("aria-selected", k === i); }); $$(".autor-ficha").forEach((f, k) => f.classList.toggle("on", k === i)); };
  $$(".cara").forEach(c => c.addEventListener("click", () => elegir(+c.dataset.i)));
  $$("[data-cap]", $("#autorPanel")).forEach(b => b.addEventListener("click", () => abrirLector(+b.dataset.cap)));
})();

/* ---------- 08 recomendaciones y descarga ---------- */
(function cierre() {
  $("#recoGrid").innerHTML = D.resultados.recomendaciones.map((r, i) => `<article class="reco"><button class="reco-cab" aria-expanded="false"><span class="n">${dos(i + 1)}</span><h3>${esc(r.titulo)}</h3><span class="mas" aria-hidden="true">+</span></button><div class="reco-cuerpo"><div><p>${esc(r.texto)}</p></div></div></article>`).join("");
  $$(".reco").forEach(r => $(".reco-cab", r).addEventListener("click", () => { const on = r.classList.toggle("abierta"); $(".reco-cab", r).setAttribute("aria-expanded", on); }));
  revelar($$(".reco"));
  const M = D.meta;
  $("#doiLink").href = "https://doi.org/" + M.doi;
  $("#ficha").innerHTML = [["Compilador", M.compilador], ["Editorial", M.editorial], ["Edici\u00f3n", M.edicion], ["ISBN", M.isbn], ["DOI", M.doi], ["Licencia", M.licencia]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  const cita = `Proa\u00f1o Cobos, M. (Comp.). (${M.anio}). Atahualpa: Memoria hist\u00f3rica a trav\u00e9s de recursos did\u00e1cticos digitales. ${M.editorial}. https://doi.org/${M.doi}`;
  $("#citaApa").innerHTML = esc(cita).replace("Atahualpa: Memoria hist\u00f3rica a trav\u00e9s de recursos did\u00e1cticos digitales", "<em>$&</em>");
  $("#copiarCita").addEventListener("click", () => { (navigator.clipboard ? navigator.clipboard.writeText(cita) : Promise.reject()).then(() => aviso("Cita copiada"), () => aviso("Selecciona y copia la cita")); });
})();

/* ================= 07 ARCADE ================= */
let chasqui = null;
function montarChasqui() {
  if (chasqui || !window.JuegoChasqui) return;
  const caja = $("#juego-chasqui");
  caja.innerHTML = `<div class="chasqui-caja"></div>`;
  chasqui = window.JuegoChasqui.montar($(".chasqui-caja", caja), {
    preguntas: D.quiz,
    alTerminar: r => { if (r && r.medalla && r.medalla !== "ninguna") ganar("chasqui"); }
  });
}
function elegirJuego(id) {
  $$(".cartucho").forEach(c => { const on = c.dataset.juego === id; c.classList.toggle("activo", on); c.setAttribute("aria-selected", on); });
  $$(".juego").forEach(j => j.classList.toggle("activo", j.id === "juego-" + id));
  if (id === "chasqui") montarChasqui();
  else if (chasqui) { chasqui.destruir(); chasqui = null; $("#juego-chasqui").innerHTML = ""; }
}
$$(".cartucho").forEach(c => c.addEventListener("click", () => elegirJuego(c.dataset.juego)));
if (!window.JuegoChasqui) $("#juego-chasqui").innerHTML = `<div class="tablero"><h3>El Chasqui</h3><p class="sub">El juego no carg\u00f3. Recarga la p\u00e1gina.</p></div>`;
new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { if ($("#juego-chasqui").classList.contains("activo")) montarChasqui(); o.disconnect(); } }), { rootMargin: "300px 0px" }).observe($("#arcade"));

/* ---------- Desaf\u00edo Amauta (quiz contra el reloj) ---------- */
(function quiz() {
  const caja = $("#juego-quiz"), Q = D.quiz, SEG = 20, CIRC = 2 * Math.PI * 28;
  let e = null, reloj = null;
  const parar = () => clearInterval(reloj);
  function inicio() {
    parar();
    const mejor = leer("mejor", null);
    caja.innerHTML = `<div class="tablero"><h3>Desaf\u00edo Amauta</h3><p class="sub">Preguntas sacadas del libro, contra el reloj. Cada respuesta trae su explicaci\u00f3n y la cita exacta. Con 70 % o m\u00e1s ganas la insignia y descargas tu constancia.</p>
      <div class="reglas"><div class="regla"><b>20 segundos</b>Responde r\u00e1pido: el tiempo que te sobra suma puntos.</div><div class="regla"><b>Rachas</b>Aciertos seguidos multiplican tu puntaje.</div><div class="regla"><b>2 comodines</b>50/50 y la pista del amauta, una vez por partida.</div></div>
      <div class="campo"><label for="qNombre">Tu nombre (sale en la constancia)</label><input id="qNombre" maxlength="60" placeholder="Escribe tu nombre completo" value="${esc(leer("nombre", ""))}"></div>
      <div class="niveles"><button class="btn btn-terra" data-n="10">R\u00e1pido \u00b7 10</button><button class="btn btn-borde" data-n="20">Completo \u00b7 20</button><button class="btn btn-borde" data-n="${Q.length}">Experto \u00b7 ${Q.length}</button></div>
      ${mejor ? `<p class="historial">Tu mejor resultado: <b>${mejor.ok} de ${mejor.total}</b> (${mejor.pct} %)${mejor.pts ? ` \u00b7 ${mejor.pts} puntos` : ""}</p>` : ""}</div>`;
    $$("[data-n]", caja).forEach(b => b.addEventListener("click", () => empezar(+b.dataset.n)));
  }
  function empezar(n) {
    const nombre = $("#qNombre").value.trim(); guardar("nombre", nombre);
    e = { nombre, preguntas: mezclar(Q).slice(0, n).map(q => ({ ...q, o: mezclar(q.opciones.map((t, i) => ({ t, ok: i === q.correcta }))) })), i: 0, ok: 0, pts: 0, racha: 0, maxRacha: 0, marcas: [], c50: true, cPista: true };
    pregunta();
  }
  function pregunta() {
    const q = e.preguntas[e.i]; let t = SEG;
    caja.innerHTML = `<div class="tablero">
      <div class="qz-top"><div class="qz-reloj" id="qReloj"><svg viewBox="0 0 64 64"><circle class="b" cx="32" cy="32" r="28"/><circle class="f" cx="32" cy="32" r="28" stroke-dasharray="${CIRC}" stroke-dashoffset="0"/></svg><span id="qSeg">${SEG}</span></div>
        <div class="qz-prog"><small>Pregunta ${e.i + 1} de ${e.preguntas.length}</small><div class="qz-pasos">${e.preguntas.map((_, k) => `<i class="${e.marcas[k] || (k === e.i ? "ya" : "")}"></i>`).join("")}</div></div>
        ${e.racha > 1 ? `<span class="qz-racha">Racha x${e.racha}</span>` : ""}<span class="qz-pts">${e.pts} pts</span></div>
      <p class="qz-cap">${CAP(q.capitulo)} \u00b7 nivel ${esc(q.nivel || "medio")}</p><p class="pregunta">${esc(q.pregunta)}</p>
      <div class="opciones">${q.o.map((o, k) => `<button class="opcion" data-k="${k}"><b>${"ABCD"[k]}</b><span>${esc(o.t)}</span></button>`).join("")}</div>
      <div class="comodines"><button class="btn btn-chico btn-mostaza" id="q50" ${e.c50 ? "" : "disabled"}>50/50</button><button class="btn btn-chico btn-turq" id="qPista" ${e.cPista && q.cita ? "" : "disabled"}>Pista del amauta</button></div><div id="qExtra"></div></div>`;
    $$(".opcion", caja).forEach(b => b.addEventListener("click", () => responder(+b.dataset.k, t)));
    $("#q50").addEventListener("click", () => { e.c50 = false; $("#q50").disabled = true; mezclar(q.o.map((o, k) => o.ok ? -1 : k).filter(k => k >= 0)).slice(0, 2).forEach(k => $$(".opcion", caja)[k].classList.add("fuera")); });
    $("#qPista").addEventListener("click", () => { e.cPista = false; $("#qPista").disabled = true; $("#qExtra").innerHTML = `<div class="explica"><b>Pista del amauta</b>El libro dice: <i>\u00ab${esc(q.cita)}\u00bb</i></div>`; });
    const f = $("#qReloj .f"), s = $("#qSeg"), rj = $("#qReloj");
    parar();
    reloj = setInterval(() => {
      if (!caja.classList.contains("activo")) return; // en pausa si se cambia de juego
      t = Math.max(0, t - .25); f.style.strokeDashoffset = CIRC * (1 - t / SEG); s.textContent = Math.ceil(t); rj.classList.toggle("urge", t <= 5);
      if (t <= 0) responder(-1, 0);
    }, 250);
    const r = caja.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .4) scrollTo({ top: scrollY + r.top - 90, behavior: pocoMov ? "auto" : "smooth" });
  }
  function responder(k, t) {
    parar();
    const q = e.preguntas[e.i], bien = k >= 0 && q.o[k].ok;
    $$(".opcion", caja).forEach((b, j) => { b.disabled = true; if (q.o[j].ok) b.classList.add("bien"); else if (j === k) b.classList.add("mal"); });
    $$(".comodines button", caja).forEach(b => b.disabled = true);
    let gan = 0;
    if (bien) { e.ok++; e.racha++; e.maxRacha = Math.max(e.maxRacha, e.racha); gan = Math.round((100 + Math.ceil(t) * 5) * (1 + Math.min(e.racha - 1, 4) * .25)); e.pts += gan; } else e.racha = 0;
    e.marcas[e.i] = bien ? "ok" : "no";
    $("#qExtra").innerHTML = `<div class="explica"><b>${bien ? `\u00a1Correcto! +${gan} pts` : k < 0 ? "\u00a1Se acab\u00f3 el tiempo!" : "No exactamente"}</b>${esc(q.explicacion)}${q.cita ? `<i>\u00ab${esc(q.cita)}\u00bb</i>` : ""}</div>
      <button class="btn btn-terra quiz-sig">${e.i + 1 < e.preguntas.length ? "Siguiente pregunta \u2192" : "Ver mi resultado"}</button>`;
    $(".quiz-sig", caja).addEventListener("click", () => { e.i++; e.i < e.preguntas.length ? pregunta() : final(); });
    $(".quiz-sig", caja).focus({ preventScroll: true });
  }
  function final() {
    const total = e.preguntas.length, pct = Math.round(e.ok / total * 100), pasa = pct >= 70;
    const mejor = leer("mejor", null); if (!mejor || pct > mejor.pct || (pct === mejor.pct && e.pts > (mejor.pts || 0))) guardar("mejor", { ok: e.ok, total, pct, pts: e.pts });
    const msj = pct === 100 ? "Memoria perfecta: eres un amauta." : pct >= 85 ? "\u00a1Excelente! Conoces muy bien el libro." : pasa ? "\u00a1Superaste el desaf\u00edo!" : "Buen intento. Repasa y vuelve a jugar.";
    const txt = `Hice el Desaf\u00edo Amauta sobre Atahualpa: ${e.ok} de ${total} (${pct} %) y ${e.pts} puntos. \u00bfCu\u00e1nto sabes t\u00fa? ${location.href.split("#")[0]}`;
    caja.innerHTML = `<div class="tablero"><div class="resultado"><div class="medalla" style="--p:${pct}"><div>${pct}%<small>${e.ok} de ${total}</small></div></div>
      <div><h3>${msj}</h3><p class="sub">${e.pts} puntos \u00b7 racha m\u00e1s larga: ${e.maxRacha}.${pasa ? " Ya puedes descargar tu constancia." : " Necesitas 70 % para la constancia."}</p>
      ${pasa && !e.nombre ? `<div class="campo"><label for="qNombre2">Escribe tu nombre para la constancia</label><input id="qNombre2" maxlength="60"></div>` : ""}
      <div class="acciones">${pasa ? `<button class="btn btn-terra" id="qCert">Descargar constancia</button>` : ""}<a class="btn btn-borde" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Compartir por WhatsApp</a><button class="btn btn-borde" id="qOtra">Jugar otra vez</button></div></div></div></div>`;
    if (pasa) { ganar("amauta");
      $("#qCert").addEventListener("click", () => { const n2 = $("#qNombre2"); if (n2) e.nombre = n2.value.trim(); if (!e.nombre) { aviso("Escribe tu nombre primero"); n2 && n2.focus(); return; } guardar("nombre", e.nombre); constancia(e.nombre, e.ok, total, pct, e.pts); }); }
    $("#qOtra").addEventListener("click", inicio);
  }
  function constancia(nombre, ok, total, pct, pts) {
    const W = 2000, H = 1414, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    const fondo = new Image(); fondo.src = "img/portada.webp";
    const dibujar = () => {
      x.fillStyle = "#f4ead8"; x.fillRect(0, 0, W, H);
      if (fondo.complete && fondo.naturalWidth) {
        const fw = fondo.naturalWidth, fy = fondo.naturalHeight * .14, fh = fondo.naturalHeight * .38, dh = H - 180, dw = dh * fw / fh, dx = W - dw - 76;
        x.drawImage(fondo, 0, fy, fw, fh, dx, 90, dw, dh);
        const v = x.createLinearGradient(dx, 0, dx + 380, 0); v.addColorStop(0, "#f4ead8"); v.addColorStop(1, "rgba(244,234,216,0)"); x.fillStyle = v; x.fillRect(dx, 90, 380, dh);
      }
      const cols = ["#c2512a", "#e8a83a", "#17807a", "#4f7a3a"];
      for (let i = 0; i * 50 < W; i++) { x.fillStyle = cols[i % 4]; x.fillRect(i * 50, 0, 50, 46); x.fillRect(i * 50, H - 46, 50, 46); x.fillStyle = "#3b2416"; x.fillRect(i * 50 + 17, 15, 16, 16); x.fillRect(i * 50 + 17, H - 31, 16, 16); }
      x.strokeStyle = "#3b2416"; x.lineWidth = 6; x.strokeRect(70, 90, W - 140, H - 180);
      x.textAlign = "left"; x.fillStyle = "#c2512a"; x.font = "800 34px Bricolage";
      x.fillText("CONSTANCIA DE PARTICIPACI\u00d3N", 170, 270);
      x.fillStyle = "#6b5544"; x.font = "italic 42px Lora"; x.fillText("Se otorga a", 170, 380);
      x.fillStyle = "#3b2416"; let fs = 120; x.font = `800 ${fs}px Bricolage`; while (x.measureText(nombre).width > 1100 && fs > 50) { fs -= 4; x.font = `800 ${fs}px Bricolage`; } x.fillText(nombre, 170, 510);
      x.fillStyle = "#e8a83a"; x.fillRect(170, 545, Math.min(x.measureText(nombre).width, 1100), 16);
      x.fillStyle = "#2a1a10"; x.font = "40px Lora";
      ["por completar el Desaf\u00edo Amauta con " + ok + " de " + total + " respuestas", "correctas (" + pct + " %) y " + pts + " puntos, sobre el libro \u00abAtahualpa:", "Memoria hist\u00f3rica a trav\u00e9s de recursos did\u00e1cticos digitales\u00bb."].forEach((l, i) => x.fillText(l, 170, 660 + i * 62));
      x.fillStyle = "#c2512a"; x.font = "800 80px Bricolage"; x.fillText("Atahualpa", 170, 1030);
      x.fillStyle = "#6b5544"; x.font = "30px Lora";
      x.fillText(new Date().toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" }) + " \u00b7 Plataforma educativa del libro", 170, 1120);
      x.fillText("ISBN " + D.meta.isbn + " \u00b7 DOI " + D.meta.doi, 170, 1170);
      const a = document.createElement("a"); a.download = "Constancia Desafio Atahualpa - " + nombre.replace(/[^\w\s\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00c1\u00c9\u00cd\u00d3\u00da\u00d1-]/g, "") + ".png"; a.href = c.toDataURL("image/png"); a.click();
      aviso("Constancia descargada");
    };
    document.fonts.ready.then(() => fondo.complete ? dibujar() : (fondo.onload = dibujar, fondo.onerror = dibujar));
  }
  inicio();
})();

/* ---------- Quipu del tiempo (ordenar) ---------- */
(function ordena() {
  const caja = $("#juego-ordena"), H = D.historia.linea_tiempo;
  function ronda() {
    const idx = mezclar(H.map((_, i) => i)).slice(0, 6).sort((a, b) => a - b);
    let orden = mezclar(idx); while (orden.every((v, i) => v === idx[i])) orden = mezclar(idx);
    caja.innerHTML = `<div class="tablero"><h3>Quipu del tiempo</h3><p class="sub">Los quipucamayoc guardaban la memoria en nudos. Cuelga los hechos en orden, del m\u00e1s antiguo al m\u00e1s reciente: arr\u00e1stralos o usa las flechas.</p>
      <div class="quipu"><div class="fichas" id="fichas"></div></div>
      <div class="acciones"><button class="btn btn-terra" id="oRev">Revisar mi quipu</button><button class="btn btn-borde" id="oNueva">Nueva ronda</button></div><p class="historial" id="oRes"></p></div>`;
    const cont = $("#fichas");
    const pintar = () => { cont.innerHTML = orden.map((k, p) => `<div class="ficha-h" data-k="${k}"><span class="pos">${p + 1}</span><span class="t">${esc(H[k].titulo)}<span class="fecha-oculta">${esc(H[k].fecha)}</span></span><span class="mover"><button data-m="-1" aria-label="Subir">\u25b2</button><button data-m="1" aria-label="Bajar">\u25bc</button></span></div>`).join(""); enlazar(); };
    function enlazar() {
      $$(".ficha-h", cont).forEach((f, p) => {
        $$("[data-m]", f).forEach(b => b.addEventListener("click", ev => { ev.stopPropagation(); const q = p + +b.dataset.m; if (q < 0 || q >= orden.length) return; [orden[p], orden[q]] = [orden[q], orden[p]]; pintar(); }));
        f.addEventListener("pointerdown", ev => {
          if (ev.target.closest("button")) return; ev.preventDefault();
          f.classList.add("arrastrando"); let dest = p;
          const mov = e2 => { const y = e2.clientY; $$(".ficha-h", cont).forEach((o, i) => { const r = o.getBoundingClientRect(); const dentro = y > r.top && y < r.bottom; o.classList.toggle("sobre", dentro && o !== f); if (dentro) dest = i; }); };
          const fin = () => { removeEventListener("pointermove", mov); removeEventListener("pointerup", fin); removeEventListener("pointercancel", fin); if (dest !== p) { const [k] = orden.splice(p, 1); orden.splice(dest, 0, k); } pintar(); };
          addEventListener("pointermove", mov); addEventListener("pointerup", fin); addEventListener("pointercancel", fin);
        });
      });
    }
    pintar();
    $("#oRev").addEventListener("click", () => {
      let ok = 0; $$(".ficha-h", cont).forEach((f, p) => { const b = +f.dataset.k === idx[p]; ok += b; f.classList.remove("bien", "mal"); f.classList.add(b ? "bien" : "mal"); });
      cont.classList.add("revisado"); $("#oRes").innerHTML = ok === idx.length ? "<b>\u00a1Quipu perfecto!</b> Dominas la cronolog\u00eda de Atahualpa." : `Acertaste <b>${ok} de ${idx.length}</b> nudos. Mira las fechas que aparecieron y vuelve a intentarlo.`;
      if (ok === idx.length) ganar("quipucamayoc");
    });
    $("#oNueva").addEventListener("click", ronda);
  }
  ronda();
})();

/* ---------- Habla andino (glosario: cartas y reto) ---------- */
(function glosario() {
  const caja = $("#juego-glosario"), G = D.historia.glosario;
  const vistas = new Set(leer("palabras", []));
  function cartas() {
    caja.innerHTML = `<div class="tablero"><h3>Habla andino</h3><p class="sub">Las palabras clave del libro. Voltea cada carta o ponte a prueba en el reto.</p>
      <div class="glos-modos"><button class="btn btn-chico btn-terra" disabled>Cartas</button><button class="btn btn-chico btn-borde" id="gReto">Modo reto (10 rondas)</button></div>
      <div class="campo"><input id="gBusca" placeholder="Buscar una palabra..." aria-label="Buscar en el glosario"></div><p class="glos-cuenta" id="gCuenta"></p>
      <div class="glos-grid">${G.map((g, i) => `<div class="carta" data-i="${i}" tabindex="0" role="button" aria-label="${esc(g.termino)}"><div class="carta-in"><div class="carta-cara carta-frente"><b>${esc(g.termino)}</b><small>${CAP(g.capitulo)}</small></div><div class="carta-cara carta-dorso">${esc(g.definicion)}</div></div></div>`).join("")}</div></div>`;
    const cuenta = () => $("#gCuenta").textContent = `Has descubierto ${vistas.size} de ${G.length} palabras`;
    $$(".carta", caja).forEach(c => { const t = () => { c.classList.toggle("girada"); vistas.add(+c.dataset.i); guardar("palabras", [...vistas]); cuenta(); if (vistas.size === G.length) ganar("habla"); }; c.addEventListener("click", t); c.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), t())); });
    $("#gBusca").addEventListener("input", e => { const q = sinTilde(e.target.value); $$(".carta", caja).forEach(c => { const g = G[c.dataset.i]; c.style.display = sinTilde(g.termino + " " + g.definicion).includes(q) ? "" : "none"; }); });
    $("#gReto").addEventListener("click", reto);
    cuenta();
  }
  function reto() {
    const rondas = mezclar(G.map((_, i) => i)).slice(0, 10); let r = 0, ok = 0;
    const paso = () => {
      const g = G[rondas[r]], ops = mezclar([rondas[r], ...mezclar(G.map((_, i) => i).filter(i => i !== rondas[r])).slice(0, 3)]);
      caja.innerHTML = `<div class="tablero"><h3>Reto: \u00bfqu\u00e9 palabra es?</h3>
        <div class="mem-info"><button class="btn btn-chico btn-borde" id="gCartas">\u2190 Volver a las cartas</button><span>Ronda <b>${r + 1}/10</b></span><span>Aciertos <b>${ok}</b></span></div>
        <p class="reto-def">${esc(g.definicion)}</p>
        <div class="opciones">${ops.map((i, k) => `<button class="opcion" data-i="${i}"><b>${"ABCD"[k]}</b><span>${esc(G[i].termino)}</span></button>`).join("")}</div><div id="gExtra"></div></div>`;
      $("#gCartas").addEventListener("click", cartas);
      $$(".opcion", caja).forEach(b => b.addEventListener("click", () => {
        const bien = +b.dataset.i === rondas[r]; if (bien) ok++;
        $$(".opcion", caja).forEach(x => { x.disabled = true; if (+x.dataset.i === rondas[r]) x.classList.add("bien"); else if (x === b) x.classList.add("mal"); });
        vistas.add(rondas[r]); guardar("palabras", [...vistas]);
        $("#gExtra").innerHTML = `<button class="btn btn-terra quiz-sig">${r < 9 ? "Siguiente \u2192" : "Ver resultado"}</button>`;
        $(".quiz-sig", caja).addEventListener("click", () => { r++; r < 10 ? paso() : fin(); });
      }));
    };
    const fin = () => {
      caja.innerHTML = `<div class="tablero"><div class="resultado"><div class="medalla" style="--p:${ok * 10}"><div>${ok}/10<small>palabras</small></div></div><div><h3>${ok >= 8 ? "\u00a1Hablas andino!" : ok >= 5 ? "Vas muy bien" : "Sigue practicando"}</h3><p class="sub">${ok >= 8 ? "Ganaste la insignia Habla andino." : "Con 8 aciertos ganas la insignia."}</p><div class="acciones"><button class="btn btn-terra" id="gOtra">Otro reto</button><button class="btn btn-borde" id="gCartas2">Ver las cartas</button></div></div></div></div>`;
      if (ok >= 8) ganar("habla");
      $("#gOtra").addEventListener("click", reto); $("#gCartas2").addEventListener("click", cartas);
    };
    paso();
  }
  cartas();
})();

/* ---------- Memoria ---------- */
(function memoria() {
  const caja = $("#juego-memoria");
  const PARES = [[18, "Qhapaq \u00d1an"], [20, "Orfebrer\u00eda del rescate"], [6, "Atahualpa"], [19, "Ofrenda ritual"], [4, "Guerra civil"], [11, "Mito del retorno"]];
  function partida() {
    const cartas = mezclar(PARES.flatMap(([n, t], i) => [{ par: i, img: n }, { par: i, txt: t }]));
    let abiertas = [], pares = 0, mov = 0, t0 = null, reloj = null, bloqueo = false;
    const mejor = leer("memoria", null);
    caja.innerHTML = `<div class="tablero"><h3>Memoria</h3><p class="sub">Une cada ilustraci\u00f3n del libro con su nombre, en la menor cantidad de movimientos.</p>
      <div class="mem-info"><span>Movimientos: <b id="mMov">0</b></span><span>Tiempo: <b id="mT">0 s</b></span><span>Pares: <b id="mP">0 / ${PARES.length}</b></span>${mejor ? `<span>R\u00e9cord: <b>${mejor}</b></span>` : ""}<button class="btn btn-chico btn-borde" id="mNueva">Reiniciar</button></div>
      <div class="mem-grid">${cartas.map((c, i) => `<div class="mem-carta" data-i="${i}" role="button" tabindex="0" aria-label="Carta ${i + 1}"><div class="mem-in"><div class="mem-cara mem-tapa"></div><div class="mem-cara mem-dorso">${c.img ? `<img src="${img(c.img, 1)}" alt="">` : `<span>${esc(c.txt)}</span>`}</div></div></div>`).join("")}</div></div>`;
    $("#mNueva").addEventListener("click", () => { clearInterval(reloj); partida(); });
    const tocar = el => {
      if (bloqueo || el.classList.contains("vista") || el.classList.contains("par")) return;
      if (!t0) { t0 = Date.now(); reloj = setInterval(() => { const m = $("#mT"); if (!m) return clearInterval(reloj); m.textContent = Math.round((Date.now() - t0) / 1000) + " s"; }, 500); }
      el.classList.add("vista"); abiertas.push(el);
      if (abiertas.length === 2) {
        mov++; $("#mMov").textContent = mov; const [a, b] = abiertas;
        if (cartas[a.dataset.i].par === cartas[b.dataset.i].par) { a.classList.add("par"); b.classList.add("par"); abiertas = []; pares++; $("#mP").textContent = `${pares} / ${PARES.length}`;
          if (pares === PARES.length) { clearInterval(reloj); const r = leer("memoria", null); if (!r || mov < r) guardar("memoria", mov); aviso(`\u00a1Lo lograste en ${mov} movimientos!`); ganar("memoria"); } }
        else { bloqueo = true; setTimeout(() => { a.classList.remove("vista"); b.classList.remove("vista"); abiertas = []; bloqueo = false; }, 900); }
      }
    };
    $$(".mem-carta", caja).forEach(el => { el.addEventListener("click", () => tocar(el)); el.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tocar(el))); });
  }
  partida();
})();

/* gancho para las pruebas autom\u00e1ticas */
window.Atahualpa = { ganar, elegirJuego, abrirLector, insignias: () => [...ganadas] };
})();

/* Sol de oro andino en 3D para la secci\u00f3n Cajamarca (10-dic-2026).
   Hecho por c\u00f3digo con Three.js y textura real de oro (ambientCG Metal048C, CC0).
   Cambia con cada escena: brilla, tiembla, se llena de piezas de oro, pierde rayos y se eclipsa.
   Si el navegador no tiene WebGL o se abre como archivo suelto, no aparece y la web sigue igual. */
const caja = document.getElementById("cajamarca");
const fijo = caja && caja.querySelector(".caja-fijo");

function hayWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
}

if (fijo && hayWebGL() && location.protocol !== "file:") {
  const cerca = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    cerca.disconnect();
    import("./lib/three.module.min.js").then(arrancar).catch(() => {});
  }, { rootMargin: "800px 0px" });
  cerca.observe(caja);
}

function arrancar(THREE) {
  const pocoMov = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celu = () => innerWidth < 960;

  /* ---------- lienzo ---------- */
  const lienzo = document.createElement("canvas");
  lienzo.className = "sol3d";
  lienzo.setAttribute("aria-hidden", "true");
  fijo.appendChild(lienzo);
  caja.classList.add("con-sol");

  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" });
  render.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  render.outputColorSpace = THREE.SRGBColorSpace;
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = .95;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camara.position.set(0, 0, 10);

  /* ---------- entorno para los reflejos del oro (estudio c\u00e1lido hecho por c\u00f3digo) ---------- */
  const pmrem = new THREE.PMREMGenerator(render);
  const estudio = new THREE.Scene();
  estudio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x140c07, side: THREE.BackSide })));
  const panel = (w, h, color, fuerza, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m);
  };
  panel(9, 4, 0xfff1d6, 2.0, 0, 7, 3);      // luz cenital
  panel(4, 6, 0xffd29a, 2.4, -7, 1, 4);     // ventana izquierda
  panel(3, 5, 0xff9a52, 1.8, 7, -1, 2);     // fuego a la derecha
  panel(10, 2, 0x5a3318, 1.0, 0, -7, 0);    // suelo de tierra
  panel(6, 6, 0xfff6e8, 1.2, 0, 0, 9);      // frente suave
  escena.environment = pmrem.fromScene(estudio, 0.04).texture;

  /* ---------- material de oro con textura real ---------- */
  const carga = new THREE.TextureLoader();
  const tex = (n, srgb) => {
    const t = carga.load("3d/" + n + ".webp");
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const oro = new THREE.MeshPhysicalMaterial({
    color: 0xf5b54a, map: tex("oro_color", true), normalMap: tex("oro_normal"), roughnessMap: tex("oro_rugosidad"),
    metalness: 1, roughness: 0.85, envMapIntensity: 1.2, clearcoat: 0.12, clearcoatRoughness: 0.4,
  });
  oro.normalScale.set(0.9, 0.9);
  const oroOscuro = oro.clone(); oroOscuro.color = new THREE.Color(0xc99a4a); oroOscuro.roughness = 1;

  /* ---------- el sol ---------- */
  const sol = new THREE.Group();
  const cuerpo = new THREE.Group(); sol.add(cuerpo);
  escena.add(sol);

  // disco de la cara: domo repujado con borde levantado (torno)
  const perfil = [[0, .34], [.2, .335], [.4, .31], [.6, .26], [.74, .2], [.8, .14], [.84, .12], [.9, .2], [.96, .21], [1.0, .14], [1.02, .05], [1.02, -.05], [0, -.05]]
    .map(([r, z]) => new THREE.Vector2(r, z));
  const domo = new THREE.Mesh(new THREE.LatheGeometry(perfil, 96), oro);
  domo.rotation.x = Math.PI / 2; cuerpo.add(domo);
  const alto = r => { // altura del domo para posar el relieve encima
    for (let i = 0; i < perfil.length - 1; i++) { const a = perfil[i], b = perfil[i + 1]; if (r >= a.x && r <= b.x) return a.y + (b.y - a.y) * ((r - a.x) / (b.x - a.x || 1)); }
    return .1;
  };

  // banda exterior con puntos repujados
  const banda = new THREE.Mesh(new THREE.LatheGeometry([[1.02, .06], [1.06, .1], [1.28, .1], [1.32, .05], [1.32, -.05], [1.02, -.05]].map(([r, z]) => new THREE.Vector2(r, z)), 96), oroOscuro);
  banda.rotation.x = Math.PI / 2; cuerpo.add(banda);
  const punto = new THREE.SphereGeometry(.042, 14, 10);
  const puntos = new THREE.InstancedMesh(punto, oro, 32);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * Math.PI * 2;
    m4.compose(new THREE.Vector3(Math.cos(a) * 1.17, Math.sin(a) * 1.17, .1), new THREE.Quaternion(), new THREE.Vector3(1, 1, .6));
    puntos.setMatrixAt(i, m4);
  }
  cuerpo.add(puntos);

  // rostro: ojos de anillo, nariz y boca con dientes
  const sobre = (geo, x, y, extra = 0, mat = oro) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, alto(Math.hypot(x, y)) + extra); cuerpo.add(m); return m; };
  const extruir = (forma, prof) => new THREE.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 18 });
  for (const s of [-1, 1]) {
    sobre(new THREE.TorusGeometry(.12, .032, 16, 48), s * .3, .14, -.01);
    const pupila = sobre(new THREE.SphereGeometry(.06, 20, 14), s * .3, .14, -.01); pupila.scale.z = .55;
    const ceja = new THREE.Shape(); ceja.absarc(0, 0, .2, Math.PI * .15, Math.PI * .85, false); ceja.absarc(0, 0, .16, Math.PI * .85, Math.PI * .15, true);
    sobre(extruir(ceja, .02), s * .3, .1, -.02);
  }
  const nariz = new THREE.Shape(); nariz.moveTo(-.035, .1); nariz.lineTo(.035, .1); nariz.lineTo(.07, -.12); nariz.lineTo(-.07, -.12); nariz.closePath();
  sobre(extruir(nariz, .03), 0, -.02, -.02);
  const boca = new THREE.Shape(); const bw = .24, bh = .07, br = .05;
  boca.moveTo(-bw + br, -bh); boca.lineTo(bw - br, -bh); boca.quadraticCurveTo(bw, -bh, bw, -bh + br); boca.lineTo(bw, bh - br); boca.quadraticCurveTo(bw, bh, bw - br, bh);
  boca.lineTo(-bw + br, bh); boca.quadraticCurveTo(-bw, bh, -bw, bh - br); boca.lineTo(-bw, -bh + br); boca.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
  sobre(extruir(boca, .025), 0, -.38, -.03);
  for (let i = -2; i <= 2; i++) sobre(new THREE.BoxGeometry(.025, .09, .03), i * .08, -.38, .02, oroOscuro);

  // rayos: rectos y ondulados alternados, cada uno en su pivote (para que puedan caer)
  const rayoRecto = (() => { const f = new THREE.Shape(); f.moveTo(-.17, 0); f.lineTo(.17, 0); f.lineTo(.03, .95); f.lineTo(-.03, .95); f.closePath(); return extruir(f, .06); })();
  const rayoOndulado = (() => {
    const f = new THREE.Shape(), n = 7, largo = .95, ancho = .07, amp = .11, izq = [], der = [];
    for (let i = 0; i <= n; i++) { const y = i / n * largo, x = (i % 2 ? amp : -amp) * (i / n * .6 + .4); izq.push([x - ancho, y]); der.push([x + ancho, y]); }
    f.moveTo(...izq[0]); izq.slice(1).forEach(p => f.lineTo(...p)); der.reverse().forEach(p => f.lineTo(...p)); f.closePath();
    return extruir(f, .05);
  })();
  const remate = new THREE.CylinderGeometry(.11, .11, .05, 32);
  const rayos = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + Math.PI / 2, piv = new THREE.Group();
    piv.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3, -.03);
    piv.rotation.z = a - Math.PI / 2;
    const recto = i % 2 === 0;
    const r = new THREE.Mesh(recto ? rayoRecto : rayoOndulado, recto ? oro : oroOscuro); r.position.z = -.03; piv.add(r);
    if (!recto) { const d = new THREE.Mesh(remate, oro); d.rotation.x = Math.PI / 2; d.position.set(0, 1.03, 0); piv.add(d); }
    cuerpo.add(piv);
    rayos.push({ piv, base: piv.position.clone(), rot: piv.rotation.z, cae: i % 3 === 1, retraso: Math.random() * .5, giro: (Math.random() - .5) * 3, dx: (Math.random() - .5) * 1.5 });
  }

  /* ---------- resplandor, eclipse y luces ---------- */
  const brillo = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,214,140,0.9)"); gr.addColorStop(.35, "rgba(255,170,70,0.35)"); gr.addColorStop(1, "rgba(255,140,40,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(7.5, 7.5, 1); halo.position.z = -.6; sol.add(halo);

  const luna = new THREE.Mesh(new THREE.SphereGeometry(1.4, 64, 32), new THREE.MeshStandardMaterial({ color: 0x0b0705, roughness: .55, metalness: .2 }));
  luna.position.set(-7, .3, .2); luna.scale.z = .25; sol.add(luna);
  const corona = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const gr = g.createRadialGradient(128, 128, 60, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,220,160,0)"); gr.addColorStop(.06, "rgba(255,240,200,1)"); gr.addColorStop(.25, "rgba(255,180,90,0.55)"); gr.addColorStop(1, "rgba(255,140,40,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    s.scale.set(6.2, 6.2, 1); s.position.z = .05; s.renderOrder = -1; return s;
  })();
  sol.add(corona);

  const clave = new THREE.DirectionalLight(0xffe2b0, 2.2); clave.position.set(-3, 4, 6); escena.add(clave);
  const contra = new THREE.DirectionalLight(0xff8a3d, 1.2); contra.position.set(4, -2, -3); escena.add(contra);
  const roja = new THREE.PointLight(0xff2a10, 0, 14); roja.position.set(2.5, 1, 3); escena.add(roja);
  const fria = new THREE.DirectionalLight(0x8fb4ff, 0); fria.position.set(3, 3, 4); escena.add(fria);

  /* ---------- piezas de oro del rescate ---------- */
  const N = 90, pieza = new THREE.CylinderGeometry(.1, .1, .025, 24);
  const piezas = new THREE.InstancedMesh(pieza, oro, N);
  piezas.frustumCulled = false;
  const ps = Array.from({ length: N }, () => ({ x: 0, y: 99, z: 0, v: 0, rx: 0, rz: 0, vr: 0, quieta: false }));
  const soltar = p => { p.x = (Math.random() - .5) * 3.6; p.y = 3.2 + Math.random() * 5; p.z = .8 + Math.random() * 1.2; p.v = 0; p.rx = Math.random() * 6; p.rz = Math.random() * 6; p.vr = (Math.random() - .5) * 8; p.quieta = false; };
  escena.add(piezas);

  /* ---------- estados por escena ---------- */
  // 1 llega el Inca \u00b7 2 Valverde y la Biblia \u00b7 3 emboscada \u00b7 4 rey cautivo \u00b7 5 rescate \u00b7 6 juicio \u00b7 7 bautismo y garrote \u00b7 8 Gran Oscuridad
  const ESTADOS = [
    { brillo: 1.0, env: 1.0, giro: .22, incl: 0, roja: 0, fria: 0, lluvia: 0, caida: 0, eclipse: 0, rayos: 1 },
    { brillo: .8, env: 1.0, giro: .12, incl: .28, roja: 0, fria: .5, lluvia: 0, caida: 0, eclipse: 0, rayos: 1 },
    { brillo: .55, env: .85, giro: .05, incl: -.1, roja: 9, fria: 0, lluvia: 0, caida: 0, eclipse: 0, rayos: 1, sacudon: 1 },
    { brillo: .4, env: .65, giro: .04, incl: .12, roja: 0, fria: .3, lluvia: 0, caida: 0, eclipse: 0, rayos: .82 },
    { brillo: 1.0, env: 1.15, giro: .16, incl: 0, roja: 0, fria: 0, lluvia: 1, caida: 0, eclipse: 0, rayos: 1 },
    { brillo: .32, env: .6, giro: .03, incl: -.3, roja: 0, fria: 1.4, lluvia: 0, caida: 0, eclipse: 0, rayos: .9 },
    { brillo: .22, env: .5, giro: .02, incl: .05, roja: 3, fria: .4, lluvia: 0, caida: 1, eclipse: 0, rayos: .9 },
    { brillo: .5, env: .25, giro: .015, incl: 0, roja: 0, fria: 0, lluvia: 0, caida: 1, eclipse: 1, rayos: .9 },
  ];
  const ahora = { ...ESTADOS[0] };
  let meta = ESTADOS[0], sacudon = 0, actual = 0;
  document.addEventListener("caja-escena", e => {
    const i = Math.max(0, Math.min(ESTADOS.length - 1, e.detail | 0));
    if (i === actual) return;
    if (ESTADOS[i].lluvia && !ESTADOS[actual].lluvia) ps.forEach(soltar);
    actual = i; meta = ESTADOS[i];
    if (meta.sacudon) sacudon = 1;
  });

  /* ---------- puntero (inclinaci\u00f3n suave) ---------- */
  const raton = { x: 0, y: 0 };
  addEventListener("pointermove", e => { raton.x = e.clientX / innerWidth - .5; raton.y = e.clientY / innerHeight - .5; }, { passive: true });

  /* ---------- tama\u00f1o y lugar ---------- */
  const ajustar = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
    render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
    const escala = celu() ? Math.min(1, w / h * 1.6) * .82 : 1;
    sol.scale.setScalar(escala); sol.position.set(0, celu() ? -.1 : .25, 0);
  };
  new ResizeObserver(ajustar).observe(lienzo); ajustar();

  /* ---------- bucle (solo cuando la secci\u00f3n est\u00e1 en pantalla) ---------- */
  let visible = false, ultimo = performance.now();
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible) { ultimo = performance.now(); requestAnimationFrame(cuadro); } })).observe(caja);
  const acercar = (a, b, k) => a + (b - a) * k;
  let angulo = 0;

  function cuadro(t) {
    if (!visible) return;
    const dt = Math.min(.05, (t - ultimo) / 1000); ultimo = t;
    const k = 1 - Math.pow(.02, dt);
    for (const c of ["brillo", "env", "giro", "incl", "roja", "fria", "lluvia", "caida", "eclipse", "rayos"]) ahora[c] = acercar(ahora[c], meta[c], c === "caida" || c === "eclipse" ? k * .5 : k);

    angulo += dt * (pocoMov ? 0 : ahora.giro);
    const tt = t / 1000;
    cuerpo.rotation.y = Math.sin(angulo * 1.3) * .5 + raton.x * .35;
    cuerpo.rotation.x = ahora.incl + Math.sin(tt * .5) * .04 + raton.y * .2;
    cuerpo.rotation.z = angulo * .25;
    sol.position.y += ((celu() ? -.1 : .25) + Math.sin(tt * .8) * .06 - sol.position.y) * .1;

    if (sacudon > 0) { sacudon = Math.max(0, sacudon - dt * 1.1); const s = sacudon * sacudon * .12; sol.position.x = (Math.random() - .5) * s; cuerpo.rotation.z += (Math.random() - .5) * s; }
    else sol.position.x *= .9;

    oro.envMapIntensity = oroOscuro.envMapIntensity = ahora.env;
    halo.material.opacity = ahora.brillo * (1 - ahora.eclipse * .3) * (.9 + Math.sin(tt * 1.7) * .1);
    halo.scale.setScalar(6.5 + ahora.brillo * 1.5);
    roja.intensity = ahora.roja * (.75 + Math.sin(tt * 9) * .25);
    fria.intensity = ahora.fria;
    clave.intensity = 2.2 * (1 - ahora.eclipse * .8);

    rayos.forEach(r => {
      const largo = ahora.rayos;
      r.piv.scale.set(1, largo, 1);
      if (r.cae) {
        const d = Math.max(0, ahora.caida * 1.4 - r.retraso);
        r.piv.position.set(r.base.x + r.dx * d, r.base.y - d * d * 4.5, r.base.z + d * .5);
        r.piv.rotation.z = r.rot + r.giro * d;
      }
    });

    luna.position.x = acercar(-7, 0.05, ahora.eclipse);
    corona.material.opacity = Math.min(1, Math.max(0, ahora.eclipse - .7) * 3.4) * (.85 + Math.sin(tt * 1.3) * .15);

    // piezas de oro: caen, rebotan un poco y se apilan; al salir del rescate se van hacia abajo
    const piso = celu() ? -2.3 : -1.75;
    for (let i = 0; i < N; i++) {
      const p = ps[i];
      if (ahora.lluvia > .05 || meta.lluvia) {
        if (!p.quieta) {
          p.v -= 9.8 * dt * .55; p.y += p.v * dt; p.rx += p.vr * dt; p.rz += p.vr * .7 * dt;
          const altoPila = piso + (Math.abs(p.x) < 1.6 ? (1.6 - Math.abs(p.x)) * .35 : 0) + (i % 5) * .02;
          if (p.y < altoPila) { if (Math.abs(p.v) > 1.2) { p.v *= -.25; p.y = altoPila; } else { p.y = altoPila; p.quieta = true; p.rx = Math.PI / 2 + (Math.random() - .5) * .5; p.rz = (Math.random() - .5) * .6; } }
        }
      } else if (p.y < 50) { p.y -= dt * 6; if (p.y < -8) p.y = 99; }
      m4.makeRotationFromEuler(new THREE.Euler(p.rx, 0, p.rz));
      m4.setPosition(p.x, p.y, p.z);
      piezas.setMatrixAt(i, m4);
    }
    piezas.instanceMatrix.needsUpdate = true;

    render.render(escena, camara);
    requestAnimationFrame(cuadro);
  }
}

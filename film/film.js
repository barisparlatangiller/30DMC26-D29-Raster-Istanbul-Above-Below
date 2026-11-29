(() => {
  document.body.classList.add("film"); window.__manual = true; APP.S.water = true; APP.water.material.opacity = 0.5;
  const A = APP, M = A.M, cam = A.cam, ctl = A.ctl; window.dispatchEvent(new Event("resize"));
  const cl = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const W = M.nx * M.dx, H = M.ny * M.dy, fmt = n => Math.round(n).toLocaleString("en-US");
  const dX = ((M.deep[0] - M.bbox[0]) / (M.bbox[2] - M.bbox[0]) - .5) * W, dZ = ((M.bbox[3] - M.deep[1]) / (M.bbox[3] - M.bbox[1]) - .5) * H;
  const fo = document.createElement("div"); fo.id = "fo"; document.body.appendChild(fo);
  fo.innerHTML = `<div class="top"><div class="eb">#30DayMapChallenge · Day 29 · Raster · Istanbul</div><h1>Above <em>&amp;</em> Below</h1><div class="sub">The two faces of sea level on the Bosphorus</div></div>
    <div class="gauge" id="g"><b id="gv">0 m</b><span>water level</span></div>
    <div class="cap" id="c1"><div class="k">Copernicus GLO-30 + GMRT</div><p>Land and seabed as <b>one surface</b>. Now let the water go down…</p></div>
    <div class="cap" id="c2"><div class="k">The drowned valley</div><p>Without the sea, the Bosphorus is a <b>river canyon</b> between two continents, up to <b>${fmt(-M.zmin)} m</b> deep in this grid.</p></div>
    <div class="out" id="out"><h2>One strait, <em>two faces</em> of sea level.</h2><div class="r"><div><b>${fmt(-M.zmin)} m</b><span>deepest seabed</span></div><div><b>${fmt(M.zmax)} m</b><span>highest surface on land</span></div><div><b>${fmt(M.sea_pct)}%</b><span>under water</span></div></div><p>Drain it yourself and toggle land, seabed and contours: link in the post.</p></div>
    <div class="ft">Data: Copernicus DEM GLO-30 (© DLR, © Airbus, EU/ESA) · GMRT v4.5 (CC BY 4.0) · ~42 m grid · heights ×3 · contours 10 m below / 25 m above sea level · Barış Parlatangiller</div>`;
  const K = [[0, [-W * .55, H * 1.25, H * 1.25], [0, 0, H * .05]], [4, [-W * .5, H * 1.05, H * 1.05], [0, 0, H * .05]], [10.5, [-W * .25, H * .62, H * .78], [dX * .4, 0, dZ * .3 + H * .05]],
    [14, [dX - W * .38, H * .32, dZ + H * .42], [dX, -60, dZ]], [15.2, [-W * .45, H * 1.3, H * 1.25], [0, 0, H * .15]], [18, [-W * .38, H * 1.3, H * 1.3], [0, 0, H * .15]]];
  const L = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const camAt = t => { for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const k = ease(cl(t, K[i][0], K[i + 1][0])); return [L(K[i][1], K[i + 1][1], k), L(K[i][2], K[i + 1][2], k)]; } return [K[K.length - 1][1], K[K.length - 1][2]]; };
  window.FILM = t => {
    const lvl = Math.round(-100 * ease(cl(t, 4.2, 10.8)) * (1 - ease(cl(t, 14.6, 15.6)))); A.setW(lvl);
    const [p, tg] = camAt(t); cam.position.set(...p); ctl.target.set(...tg); cam.lookAt(...tg); cam.updateProjectionMatrix();
    document.getElementById("gv").textContent = (lvl === 0 ? "0" : "−" + -lvl) + " m";
    const f = (a, b, c, d) => cl(t, a, b) * (1 - cl(t, c, d)), set = (id, k) => { const e = document.getElementById(id); e.style.opacity = k; e.style.transform = `translateY(${(1 - k) * 20}px)`; };
    set("c1", f(1.0, 1.6, 5.2, 5.6)); set("c2", f(9.5, 10.1, 14.2, 14.6)); set("out", cl(t, 15.4, 16.1)); document.getElementById("g").style.opacity = 1 - cl(t, 14.8, 15.3);
    A.render(); };
})();

import * as THREE from "three"; import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const [zb, mt, sb] = await Promise.all([fetch("data/z.f32").then(r => r.arrayBuffer()), fetch("data/meta.json").then(r => r.json()), fetch("data/sea.u8").then(r => r.arrayBuffer())]);
const Z = new Float32Array(zb), SEA = new Uint8Array(sb), M = mt.stats, NX = M.nx, NY = M.ny, DX = M.dx, DY = M.dy;
const FILM = /film=1/.test(location.search); if (FILM) document.body.classList.add("film");
const el = document.getElementById("v"), ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: FILM });
ren.setPixelRatio(Math.min(2, devicePixelRatio)); el.appendChild(ren.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color("#f4f1ea");
const cam = new THREE.PerspectiveCamera(30, 1, 50, 200000);
const W = NX * DX, H = NY * DY; // metres
cam.position.set(-W * 0.62, H * 0.95, H * 1.12);
const ctl = new OrbitControls(cam, ren.domElement); ctl.target.set(0, 0, 0); ctl.enableDamping = true; ctl.maxPolarAngle = 1.45;
scene.add(new THREE.HemisphereLight("#ffffff", "#b9b0a0", 1.25)); const sun = new THREE.DirectionalLight("#fff4e0", 2.2); sun.position.set(-1, 0.9, 0.5); scene.add(sun);
const S = { ve: 3, w: 0, op: 0.35, land: true, sea: true, water: false, cont: true };
const ramp = (stops, t) => { for (let k = 0; k < stops.length - 1; k++) { const [a, ca] = stops[k], [b, cb] = stops[k + 1]; if (t <= b) return new THREE.Color(ca).lerp(new THREE.Color(cb), (t - a) / (b - a)); } return new THREE.Color(stops[stops.length - 1][1]); };
const col = z => z < 0 ? ramp([[0, "#a9d0e2"], [15, "#6ea7cb"], [45, "#2e6f9e"], [100, "#12355a"]], Math.min(100, -z)) : ramp([[0, "#efe6cf"], [60, "#ddcca7"], [150, "#c2aa80"], [330, "#8a6d43"]], Math.min(330, z));
const g = new THREE.PlaneGeometry(W, H, NX - 1, NY - 1); g.rotateX(-Math.PI / 2);
const pos = g.attributes.position, cols = new Float32Array(NX * NY * 3);
for (let i = 0; i < NX * NY; i++) { const c = col(Z[i]); cols.set([c.r, c.g, c.b], i * 3); }
g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
mat.onBeforeCompile = sh => { sh.uniforms.uLand = { value: 1 }; sh.uniforms.uSea = { value: 1 }; mat.userData.sh = sh;
  sh.vertexShader = "attribute float zr; varying float vZr;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vZr = zr;");
  sh.fragmentShader = "uniform float uLand; uniform float uSea; varying float vZr;\nvec3 seaC(float d){ d = clamp(-d, 0.0, 100.0); vec3 a = vec3(0.663,0.816,0.886), b = vec3(0.431,0.655,0.796), c = vec3(0.180,0.435,0.620), e = vec3(0.071,0.208,0.353); return d < 15.0 ? mix(a,b,d/15.0) : d < 45.0 ? mix(b,c,(d-15.0)/30.0) : mix(c,e,(d-45.0)/55.0); }\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n if (vZr < 0.0) diffuseColor.rgb = seaC(vZr); else if (vZr < 1.2) diffuseColor.rgb = mix(vec3(0.663,0.816,0.886), diffuseColor.rgb, clamp((vZr-0.5)/0.7,0.0,1.0));").replace("#include <dithering_fragment>", "#include <dithering_fragment>\n if ((vZr >= 0.0 && uLand < 0.5) || (vZr < 0.0 && uSea < 0.5)) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.93,0.92,0.89), 0.85);"); };
g.setAttribute("zr", new THREE.BufferAttribute(Z, 1));
const mesh = new THREE.Mesh(g, mat); scene.add(mesh);
// base block walls
const wallM = new THREE.MeshLambertMaterial({ color: "#d9d1c2" }); let walls;
const water = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.999, H * 0.999), new THREE.MeshPhongMaterial({ color: "#5a9cc7", transparent: true, opacity: 0.35, shininess: 60, depthWrite: false }));
water.rotation.x = -Math.PI / 2; scene.add(water);
const contG = new THREE.Group(); scene.add(contG);
const toX = px => (px / NX - .5) * W, toZ = py => (py / NY - .5) * H;
function build() {
  for (let i = 0; i < NX * NY; i++) pos.setY(i, Z[i] * S.ve); pos.needsUpdate = true; g.computeVertexNormals();
  contG.clear();
  const byV = {}; mt.contours.forEach(c => (byV[c.v] ||= []).push(c));
  for (const v in byV) { const pts = []; byV[v].forEach(c => { for (let k = 0; k < c.p.length - 1; k++) { const a = c.p[k], b = c.p[k + 1]; pts.push(toX(a[0]), v * S.ve + 6, toZ(a[1]), toX(b[0]), v * S.ve + 6, toZ(b[1])); } });
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const major = +v % 100 === 0 || +v === -50; const c = +v < 0 ? (major ? "#0d2b49" : "#2b5f88") : (major ? "#5e4a2c" : "#8c7652");
    contG.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: major ? 0.95 : 0.55 }))); }
  if (walls) scene.remove(walls); walls = new THREE.Group(); const base = -130 * S.ve;
  const edge = (n, f) => { const shape = []; for (let k = 0; k < n; k++) shape.push(f(k)); return shape; };
  const sides = [edge(NX, k => [toX(k + .5), Z[k], -H / 2]), edge(NX, k => [toX(k + .5), Z[(NY - 1) * NX + k], H / 2]), edge(NY, k => [-W / 2, Z[k * NX], toZ(k + .5)]), edge(NY, k => [W / 2, Z[k * NX + NX - 1], toZ(k + .5)])];
  sides.forEach(s => { const p = [], ix = []; s.forEach(([x, z, y], k) => { p.push(x, z * S.ve, y, x, base, y); if (k) { const a = (k - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); bg.setIndex(ix); bg.computeVertexNormals(); walls.add(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ color: "#d6cdbd", side: THREE.DoubleSide }))); });
  setW(S.w); }
function setW(v) { S.w = v; water.position.y = v * S.ve + 1; water.visible = S.water && v > -99.5;
  document.getElementById("wlv").textContent = `${v} m`; document.getElementById("wl").textContent = v === 0 ? "Water at today's sea level" : `Water lowered by ${-v} m`; }
const fmt = n => Math.round(n).toLocaleString("en-US");
document.getElementById("kp").innerHTML = `<div class="s"><b>${fmt(-M.zmin)} m</b><span>deepest point of the strait in this grid</span></div><div class="l"><b>${fmt(M.zmax)} m</b><span>highest surface on land (incl. trees)</span></div>
  <div class="s"><b>${fmt(M.sea_pct)}%</b><span>of the area is under water</span></div><div><b>${fmt(M.zmax - M.zmin)} m</b><span>from the seabed to the highest hill</span></div>`;
const $ = id => document.getElementById(id);
$("w").oninput = e => setW(+e.target.value); $("op").oninput = e => { S.op = e.target.value / 100; water.material.opacity = S.op; $("opv").textContent = e.target.value + "%"; };
$("ve").oninput = e => { S.ve = +e.target.value; $("vev").textContent = "×" + S.ve; build(); };
document.querySelectorAll(".tg button").forEach(b => b.onclick = () => { const k = b.dataset.k; S[k] = !S[k]; b.classList.toggle("on", S[k]);
  if (mat.userData.sh) { mat.userData.sh.uniforms.uLand.value = S.land ? 1 : 0; mat.userData.sh.uniforms.uSea.value = S.sea ? 1 : 0; }
  contG.visible = S.cont; setW(S.w); });
function size() { const r = el.getBoundingClientRect(); ren.setSize(r.width, r.height); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
addEventListener("resize", size); size(); build();
const loop = () => { if (!window.__manual) { ctl.update(); ren.render(scene, cam); requestAnimationFrame(loop); } }; loop();
window.APP = { S, setW, build, cam, ctl, ren, scene, water, contG, render: () => ren.render(scene, cam), M };
window.__ready = true;

import { createRequire } from 'module'; const { chromium } = createRequire('/home/claude/d15/')('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
const PORT = +(process.env.PORT || 8941), FPS = 30, DUR = 18, F0 = +(process.env.F0 || 0), F1 = +(process.env.F1 || DUR * FPS), NAME = process.env.NAME || 'day29_above_and_below';
const root = '/home/claude/d29/docs', types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(root, u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\/(.*)/, rt => rt.fulfill({ path: '/home/claude/d25/node_modules/three/' + rt.request().url().split('three@0.160.0/')[1], contentType: 'application/javascript' }));
await p.goto(`http://localhost:${PORT}/?film=1`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
await p.addStyleTag({ path: '/home/claude/d29/film/film.css' }); await p.addScriptTag({ path: '/home/claude/d29/film/film.js' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
const shot = async t => { await p.evaluate(t => FILM(t), t); return p.screenshot({ type: 'jpeg', quality: 92 }); };
const stills = (process.env.STILLS || '').split(',').filter(Boolean).map(Number);
if (stills.length) { for (const t of stills) fs.writeFileSync(`out/still_${t}.jpg`, await shot(t)); await b.close(); srv.close(); process.exit(0); }
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `out/${NAME}.tmp.mp4`]);
for (let n = F0; n < F1; n++) { const buf = await shot(n / FPS); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (n % 30 === 0) fs.writeFileSync(`out/log_${NAME}.txt`, `frame ${n}/${F1}\n`); }
ff.stdin.end(); await new Promise(r => ff.on('close', r)); fs.renameSync(`out/${NAME}.tmp.mp4`, `out/${NAME}.mp4`);
await b.close(); srv.close(); process.exit(0);

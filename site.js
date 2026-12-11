// X-Treme Temp site behaviour. Home motion follows Arpeggio (library framer33-arpeggio, measured values in its dossier).
(() => {
const phone = matchMedia('(max-width: 809.98px)').matches;
const isHome = document.body.classList.contains('home');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* springs approximated as CSS linear() easings (Arpeggio uses Framer springs) */
function simulate(k, c, m) { let x = 0, v = 0, t = 0; const dt = 1 / 240, pts = []; while (t < 6) { const a = (-k * (x - 1) - c * v) / m; v += a * dt; x += v * dt; t += dt; pts.push([t, x]); if (t > .1 && Math.abs(x - 1) < .0008 && Math.abs(v) < .01) break; } return pts; }
function toEasing(pts) { const T = pts[pts.length - 1][0], step = Math.max(1, Math.floor(pts.length / 60)), s = ['0']; for (let i = step; i < pts.length; i += step) s.push(`${pts[i][1].toFixed(4)} ${(pts[i][0] / T * 100).toFixed(2)}%`); s.push('1 100%'); return { duration: T * 1000, easing: `linear(${s.join(',')})` }; }
const springBD = (bounce, d) => { const z = Math.max(.05, 1 - bounce); const w = z >= 1 ? 9.2 / d : 6.9 / (z * d); return toEasing(simulate(w * w, 2 * z * w, 1)); };
const sp121 = toEasing(simulate(121, 27, .3));
let linearOK = true; try { linearOK = CSS.supports('animation-timing-function', 'linear(0, 1)'); } catch (e) { linearOK = false; }
const ez = sp => linearOK ? sp : { duration: Math.min(sp.duration, 900), easing: 'cubic-bezier(.16,1,.3,1)' };
const play = (el, from, to, sp, delay = 0) => el && el.animate([from, to], { duration: ez(sp).duration, easing: ez(sp).easing, delay: delay * 1000, fill: 'both' });

/* smooth scroll on desktop (Arpeggio: Lenis duration 1.2). Phones keep native scrolling. */
let lenis = null;
if (!phone && window.Lenis) { lenis = new Lenis({ duration: 1.1, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
const scrollY_ = () => lenis ? lenis.scroll : scrollY;

/* menu */
const burger = document.getElementById('burger'), menu = document.getElementById('menu');
burger && burger.addEventListener('click', () => { const open = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); if (lenis) open ? lenis.stop() : lenis.start(); });
menu && menu.addEventListener('click', e => { if (e.target.closest('a')) { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); menu.setAttribute('aria-hidden', true); if (lenis) lenis.start(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) burger.click(); });

/* reveals: Arpeggio's rise-in (translateY + opacity), started when 10% visible; runs for everyone */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .01 });
document.querySelectorAll('.ap').forEach(el => io.observe(el));
// safety: anything still hidden after 4s (e.g. a dropped transition) is shown
setTimeout(() => document.querySelectorAll('.ap:not(.in)').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }), 4000);

/* scroll-driven classes fall back to the rise-in reveal where CSS scroll timelines are not supported */
let sdOK = false; try { sdOK = CSS.supports('animation-timeline: view()'); } catch (_) {}
if (!sdOK) document.querySelectorAll('.sd-rise,.sd-scale,.sd-zoomin').forEach(el => { el.classList.add('ap'); io.observe(el); });

/* back buttons return to the exact spot on the list page */
document.querySelectorAll('[data-back]').forEach(a => a.addEventListener('click', e => { try { if (document.referrer && new URL(document.referrer).pathname === new URL(a.href).pathname && history.length > 1) { e.preventDefault(); history.back(); } } catch (_) {} }));

/* prefetch pages on hover or touch */
const pre = new Set();
const prefetch = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || pre.has(a.href) || a.href.includes('#')) return; pre.add(a.href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l); };
addEventListener('pointerover', prefetch, { passive: true }); addEventListener('touchstart', prefetch, { passive: true });

/* body.past once the first screen has scrolled away (the chat button waits for it: no pop-ups on the first screen) */
let pastState = false; const pastCheck = () => { const p = (lenis ? lenis.scroll : scrollY) > innerHeight * .6; if (p !== pastState) { pastState = p; document.body.classList.toggle('past', p); } };
addEventListener('scroll', pastCheck, { passive: true }); if (lenis) lenis.on('scroll', pastCheck); pastCheck();

/* footer: open or closed right now (Mon–Fri 8–5, Connecticut time) */
const st = document.getElementById('status');
if (st) { try { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date()); const wd = p.find(x => x.type === 'weekday').value, h = +p.find(x => x.type === 'hour').value % 24; const open = !['Sat', 'Sun'].includes(wd) && h >= 8 && h < 17; st.textContent = open ? 'Office open now' : 'Office closed now'; st.insertAdjacentHTML('afterend', `<p>${open ? 'Until 5pm today' : 'Mon–Fri 8am–5pm · call for emergency service'}</p>`); } catch (_) {} }

/* service-area map sequence: once, when 45% visible; nothing keeps running afterwards */
const amap = document.querySelector('.amap');
if (amap) { const $$ = q => [...amap.querySelectorAll(q)], EASE = 'cubic-bezier(.16,1,.3,1)';
  const go = () => { amap.classList.add('on'); const o = { easing: EASE, fill: 'backwards' };
    $$('img').forEach(i => i.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { ...o, duration: 2600 }));
    amap.querySelector('.am-trace').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, delay: 150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
    amap.querySelector('.am-lit').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1100, easing: 'ease-out', fill: 'backwards' });
    $$('.pin').forEach((g, i) => g.animate([{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 650, delay: 2000 + i * 45 })); };
  new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); go(); }, { threshold: .45 }).observe(amap);
  document.querySelectorAll('.towns a[data-town]').forEach(a => { const pin = amap.querySelector(`.pin[data-town="${a.dataset.town}"]`); if (!pin) return; const keep = !pin.classList.contains('nolab'); a.addEventListener('pointerenter', () => pin.classList.remove('nolab')); a.addEventListener('pointerleave', () => { if (!keep) pin.classList.add('nolab'); }); });
}

/* ================= INTERACTIVE FILM HEROES (film-a: scroll flies in; film-b: a thermostat dial warms the house) =================
   The film is a frame sequence drawn on a canvas, never a <video>: iPhone Low Power Mode blocks video autoplay but can't block this.
   Scroll owns the playhead. Film B's dial is a scroll proxy (dragging it scrolls the page), so the two never fight. */
const filmEl = document.getElementById('film');
/* Works on any screen: frames are picked by shape (portrait screens, phones and upright iPads, get the 9:16 cut), WebP where the browser
   reads it and JPEG where it doesn't (older Mac Safari). The staged text is hidden only once this script is running ('live'), so if the
   script can't run (very old browser, blocked JS) the hero is a still: the first frame, headline, rating, Book and Call, all visible. */
if (filmEl) try {
  const portrait = innerHeight > innerWidth;
  /* Film A's phone frames are the desktop film itself: a 9:16 window cut from the same 4K frames, following the action (site/qa/make-film-a.py) */
  const V = filmEl.dataset.film, N = +filmEl.dataset.n, base = portrait ? filmEl.dataset.m : filmEl.dataset.d;
  let ext = 'webp';
  const pin = document.getElementById('fpin'), can = document.getElementById('fcan'), wrap = document.getElementById('fcanwrap'), ctx = can.getContext('2d');
  /* The film runs for everyone, Reduce Motion included (Bobby's rule; his own iPhone has it on). Nothing moves by itself:
     the visitor's own scroll is the playhead, so it stops the moment they stop. */
  const END = .9, BLEND = V === 'b'; // A's camera travels: blending two frames would show two vans at once // the film finishes at 90% of the runway; the rest holds the last frame (blurred) before the page continues
  const units = [...filmEl.querySelectorAll('[data-r]')].map(el => { const [a, b] = el.dataset.r.split(',').map(Number); return { el, a, b, words: [...el.querySelectorAll('.fw > span')] }; });
  const grade = filmEl.querySelector('.fgrade');
  const hdrBits = [...document.querySelectorAll('.hdr .links, .hdr .act')];
  const frames = new Array(N); let loaded = 0, hdn = 0;
  /* HD layer (Bobby, 2026-12-10: "Yes, make it HD"). The 720p frames load first so the film starts at once; then, where the screen
     can show more (Retina laptops, every modern phone) and the connection isn't on data saver or slow, each frame is swapped for its
     1920x1080 / 1080x1920 twin, cut from the same 4K film. The 720p frame is dropped as its twin lands, so memory ends at one set. */
  const hdBase = portrait ? filmEl.dataset.mh : filmEl.dataset.dh, net = navigator.connection || {};
  const wantHD = () => ext === 'webp' && !!hdBase && !/[?&]hd=0\b/.test(location.search) && !net.saveData && !/(^|-)2g|3g/.test(net.effectiveType || '')
    && Math.max(can.width / (portrait ? 720 : 1280), can.height / (portrait ? 1280 : 720)) > 1.1;
  const loadHD = i => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.src = hdBase + String(i).padStart(3, '0') + '.webp';
    im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { frames[i] = im; hdn++; dirty = true; res(); }); im.onerror = res; });
  const load = i => new Promise(res => { if (frames[i]) return res(); const im = new Image(); im.decoding = 'async'; im.src = base + String(i).padStart(3, '0') + '.' + ext;
    im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { frames[i] = im; loaded++; dirty = true; res(); }); im.onerror = res; });
  // coarse-to-fine: first and last frames, then every 8th, 4th, 2nd, then the rest (scrubbing works early, sharpens as frames land)
  const endIm = new Image(); endIm.className = 'fend'; endIm.alt = ''; endIm.decoding = 'async'; wrap.appendChild(endIm);
  (async () => { ext = await new Promise(r => { const t = new Image(); t.onload = () => r(t.width > 0 ? 'webp' : 'jpg'); t.onerror = () => r('jpg'); t.src = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'; }); await load(0); endIm.src = base + 'endblur.' + ext; await load(N - 1); for (const st of [8, 4, 2, 1]) { const q = []; for (let i = 0; i < N; i += st) q.push(i); for (let k = 0; k < q.length; k += 6) await Promise.all(q.slice(k, k + 6).map(load)); }
    if (!wantHD()) return;
    // HD: the frame on screen first, then coarse-to-fine like above, four at a time so scrolling never waits behind a big batch
    const seen = new Set(), q = [], add = i => { if (!seen.has(i)) { seen.add(i); q.push(i); } }; add(Math.max(0, probe.frame));
    for (const st of [8, 4, 2, 1]) for (let i = 0; i < N; i += st) add(i);
    for (let k = 0; k < q.length; k += 4) await Promise.all(q.slice(k, k + 4).map(loadHD)); })();
  const near = i => { if (frames[i]) return frames[i]; for (let d = 1; d < N; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } return null; };
  // framing per film and device: anchor x/y (0..1) inside the frame when it is cropped to cover the screen
  const ANCH = { a: portrait ? [.5, .35] : [.5, .5], b: portrait ? [.5, .3] : [.5, .5] }[V];
  endIm.style.objectPosition = `${ANCH[0] * 100}% ${ANCH[1] * 100}%`;
  let W = 0, H = 0, dpr = 1;
  const ftext = filmEl.querySelector('.ftext');
  const size = () => { if (phone) { const hl = ftext.querySelector('.fhl'); filmEl.style.setProperty('--fth', ftext.offsetHeight + 12 + 'px'); filmEl.style.setProperty('--fdb', ftext.getBoundingClientRect().bottom - hl.getBoundingClientRect().bottom + 'px'); } W = pin.clientWidth; H = pin.clientHeight; dpr = Math.min(devicePixelRatio || 1, 3, 2560 / Math.max(W, H, 1)); const cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (cw !== can.width || ch !== can.height) { can.width = cw; can.height = ch; } dirty = true; }; // HD sources are 1080p: more backing pixels than ~2560 only cost speed (phones reach dpr 3 within that cap); unchanged sizes (iOS toolbar resize events) don't clear the canvas
  const draw = (im, alpha) => { const s = Math.max(can.width / im.naturalWidth, can.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; ctx.globalAlpha = alpha; ctx.drawImage(im, (can.width - w) * ANCH[0], (can.height - h) * ANCH[1], w, h); };
  let dirty = true, lastF = -1, p = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const runway = () => { const r = filmEl.getBoundingClientRect(); return { top: r.top + scrollY_(), len: Math.max(1, filmEl.offsetHeight - pin.offsetHeight) }; };
  let R = runway(); addEventListener('resize', () => { size(); R = runway(); }); addEventListener('load', () => { R = runway(); });
  size();
  // Film B: the dial. 270° sweep, 58°→72°; dragging, arrow keys and the wheel all move the page's scroll position
  const dial = document.getElementById('dial');
  const dfill = document.getElementById('dfill'), dknob = document.getElementById('dknob'), dtemp = document.getElementById('dtemp'), dlab = document.getElementById('dlab');
  const scrollToF = f => { const y = R.top + clamp(f) * END * R.len; if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y); };
  if (dial) {
    let drag = false, lastDial = 0, kf = null, kt = 0;
    const fromPt = e => { const r = dial.getBoundingClientRect(); let a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; if (a > 135 || a < -135) return lastDial >= .5 ? 1 : 0; return lastDial = clamp((a + 135) / 270); };
    dial.addEventListener('pointerdown', e => { drag = true; lastDial = clamp(p / END); dial.setPointerCapture(e.pointerId); dial.classList.add('on'); scrollToF(fromPt(e)); e.preventDefault(); });
    dial.addEventListener('pointermove', e => { if (drag) scrollToF(fromPt(e)); });
    const up = () => { drag = false; dial.classList.remove('on'); }; dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
    dial.addEventListener('keydown', e => { const f = performance.now() - kt < 600 && kf !== null ? kf : clamp(p / END), step = 1 / 14; const k = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: 3 * step, PageDown: -3 * step, Home: -1, End: 1 }[e.key]; if (k === undefined) return; e.preventDefault(); kf = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : clamp(f + k); kt = performance.now(); scrollToF(kf); });
  }
  // desktop: the scene drifts a little against the cursor (motion-043's ±px film drift), eased, idle when the pointer rests
  if (!phone) addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5); dirty = true; }, { passive: true });
  const fset = (el, t) => { el.style.opacity = t; el.style.transform = t < 1 ? `translateY(${(1 - t) * 22}px)` : 'none'; el.style.visibility = t <= 0 ? 'hidden' : 'visible'; };
  let lastP = -1, done = null;
  const probe = filmEl._probe = { frame: -1, loaded: 0, hd: () => hdn, wantHD: () => wantHD(), p: 0, draws: 0, worst: 0, N, rm: matchMedia('(prefers-reduced-motion: reduce)').matches, get ext() { return ext; }, dpr: () => dpr, can };
  function tick() {
    const t0 = performance.now();
    const y = scrollY_();
    p = clamp((y - R.top) / R.len);
    const fp = clamp(p / END);
    const moved = Math.abs(tx - mx * 18) + Math.abs(ty - my * 12) > .05;
    if (moved) { tx += (mx * 18 - tx) * .08; ty += (my * 12 - ty) * .08; wrap.style.transform = `translate(${-tx}px,${-ty}px) scale(1.04)`; }
    if (p !== lastP || dirty) {
      // frame: blend the two nearest frames so the 80-frame sequence scrubs smoothly
      const fi = fp * (N - 1), i0 = BLEND ? Math.floor(fi) : Math.round(fi), t = BLEND ? fi - i0 : 0, a = near(i0), b = near(Math.min(N - 1, i0 + 1));
      const key = i0 + t.toFixed(3) + loaded + '/' + hdn;
      probe.frame = i0; probe.loaded = loaded; probe.p = p;
      if (a && (key !== lastF || dirty)) { lastF = key; probe.draws++; ctx.globalAlpha = 1; draw(a, 1); if (b && b !== a && t > .02) draw(b, t); ctx.globalAlpha = 1; can.classList.add('ready'); }
      // text: each unit has its own scroll range; headline words rise one by one out of their masks
      for (const u of units) { const lt = clamp((p - u.a) / (u.b - u.a)); if (u.words.length) { u.el.style.visibility = lt <= 0 ? 'hidden' : 'visible'; u.words.forEach((w, k) => { const wt = clamp(lt * (u.words.length + 1.5) - k); w.style.transform = wt < 1 ? `translateY(${(1 - wt) * 115}%)` : 'none'; w.style.visibility = wt <= 0 ? 'hidden' : 'visible'; }); } else fset(u.el, lt); }
      grade.style.opacity = .45 + .55 * clamp((p - .08) / .14);
      const hl = clamp((p - .03) / .12); for (const h of hdrBits) { h.style.opacity = hl; h.style.pointerEvents = hl < .5 ? 'none' : ''; }
      const d = p > .95; if (d !== done) { done = d; filmEl.classList.toggle('done', d); }
      if (dial) { const deg = Math.round(58 + 14 * fp); dfill.style.strokeDasharray = `${270 * fp} 360`; dknob.style.transform = `rotate(${-135 + 270 * fp}deg)`; if (dtemp.textContent != deg) { dtemp.textContent = deg; dial.setAttribute('aria-valuenow', deg); dial.setAttribute('aria-valuetext', deg + ' degrees'); dlab.textContent = deg >= 72 ? 'Warm & cozy' : deg > 58 ? 'Heating…' : 'Drag to warm'; } }
      lastP = p; dirty = false;
    }
    const dt = performance.now() - t0; if (dt > probe.worst) probe.worst = dt;
    requestAnimationFrame(tick);
  }
  filmEl.classList.add('live'); document.body.classList.add('flive');
  requestAnimationFrame(tick);
} catch (err) { filmEl.classList.remove('live'); document.body.classList.remove('flive'); filmEl._probeErr = String(err && err.message || err); }
/* ?probe on the address shows a small readout for checking a real phone: never shown to ordinary visitors */
if (filmEl && /[?&]probe\b/.test(location.search)) { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;font:600 12px/1.35 ui-monospace,Menlo,monospace;color:#0f0;background:rgba(0,0,0,.78);padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(box); let lastD = 0, errs = []; addEventListener('error', e => errs.push(e.message));
  let fps = 0, fc = 0, ft = performance.now(), jank = 0, prev = performance.now(); const loop = t => { fc++; if (t - prev > 34) jank++; prev = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  setInterval(() => { const pr = filmEl._probe || {}, now = performance.now(); fps = Math.round(fc * 1000 / (now - ft)); fc = 0; ft = now; const draws = (pr.draws || 0) - lastD; lastD = pr.draws || 0;
    box.textContent = `film ${filmEl.classList.contains('live') ? 'RUNNING' : 'OFF'}  reduce-motion ${pr.rm ? 'on' : 'off'}\nframe ${pr.frame} of ${pr.N}  loaded ${pr.loaded}/${pr.N} ${pr.ext || ''}  HD ${pr.hd ? pr.hd() : 0}${pr.wantHD && !pr.wantHD() ? ' (off)' : ''}\nscreen ${fps} fps  film draws ${draws}/s\nslow frames ${jank}  worst ${pr.worst ? pr.worst.toFixed(1) : 0}ms\ncanvas ${pr.can ? pr.can.width + 'x' + pr.can.height : '-'}  dpr ${pr.dpr ? pr.dpr().toFixed(2) : '-'}` + (filmEl._probeErr ? '\nERROR ' + filmEl._probeErr : '') + (errs.length ? '\nERR ' + errs.slice(-2).join(' | ') : ''); }, 1000); }

if (!isHome) return;

/* ================= HOME (Arpeggio) ================= */
const logo = document.getElementById('logo'), wm = document.getElementById('wm');
/* shutter: 10 bars up on desktop, 6 down on phone; stagger .5s; ease (.16,1,.3,1) */
const shutter = document.getElementById('shutter');
const bars = phone ? 6 : 10; for (let i = 0; i < bars; i++) shutter.appendChild(document.createElement('i'));
const D = phone ? 1.6 : 1.5, Sg = .45, L = D - Sg, T0 = .15;
[...shutter.children].forEach((b, n) => b.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${phone ? 101 : -101}%)` }], { duration: L * 1000, delay: (T0 + n / (bars - 1) * Sg) * 1000, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }));
setTimeout(() => shutter.remove(), (T0 + D + .2) * 1000);
const pb = document.getElementById('plusbars'); const nB = phone ? 3 : 4;
if (pb) for (let i = 0; i < nB; i++) { const b = document.createElement('div'); b.className = 'plusbar'; b.innerHTML = '<i class="plus"></i>'.repeat(4); pb.appendChild(b); }
if (wm) play(wm.firstElementChild, { transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }, springBD(0, 1.1), T0 + .3); if (wm) wm.firstElementChild.style.transformOrigin = '50% 100%';
play(document.querySelector('#headline h1'), { transform: 'translateY(100px)', opacity: 0 }, { transform: 'none', opacity: 1 }, sp121, T0 + .5);
play(document.getElementById('agency'), { transform: 'translateY(100px)', opacity: 0 }, { transform: 'none', opacity: 1 }, sp121, T0 + .6);
play(document.getElementById('rateline'), { transform: 'translateY(100px)', opacity: 0 }, { transform: 'none', opacity: 1 }, sp121, T0 + .75);
play(document.getElementById('hcta'), { transform: 'translateY(100px)', opacity: 0 }, { transform: 'none', opacity: 1 }, sp121, T0 + .85);
pb && [...pb.children].forEach((b, i) => play(b, { transform: i % 2 ? 'translateY(300px)' : `translateX(${i < 2 ? -300 : 300}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }, sp121, T0 + .7));

/* the giant wordmark springs into the header logo after 20px of scroll, and back on return */
let small = false;
const logoSp = phone ? springBD(0, .6) : springBD(.1, 1);
if (wm) logo.style.visibility = 'hidden';
function setSmall(s) {
  if (!wm || s === small) return; small = s;
  const a = wm.getBoundingClientRect(), b = logo.getBoundingClientRect();
  if (s) { logo.style.visibility = 'visible'; wm.style.visibility = 'hidden'; logo.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: ez(logoSp).duration, easing: ez(logoSp).easing }); }
  else { wm.style.visibility = 'visible'; logo.style.visibility = 'hidden'; wm.animate([{ transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }, { transform: 'none' }], { duration: ez(logoSp).duration, easing: ez(logoSp).easing }); wm.style.transformOrigin = '0 0'; }
}

/* headline and rating step out on downward scroll, back on any upward scroll (Arpeggio) */
let hidden = false, lastY = 0; const dirEls = [document.getElementById('headline'), document.getElementById('rateline')].filter(Boolean); const dirSp = springBD(.2, 1);
function setHidden(h) { if (h === hidden) return; hidden = h; dirEls.forEach(el => el.animate([{ transform: getComputedStyle(el).transform === 'none' ? 'none' : getComputedStyle(el).transform, opacity: getComputedStyle(el).opacity }, h ? { transform: 'translateY(-100px)', opacity: 0 } : { transform: 'none', opacity: 1 }], { duration: ez(dirSp).duration, easing: ez(dirSp).easing, fill: 'forwards' })); }

const hvf = document.body.classList.contains('hvf'); // film variant: the hero window holds the Flow film of the X-Treme van
let filmFit = null; // framed-state transform that centres the van + heat pump inside the window
function fitFilm(win) {
  const v = document.getElementById('heroMedia'), W = innerWidth, H = innerHeight;
  const nw = v.videoWidth || (phone ? 720 : 1280), nh = v.videoHeight || (phone ? 1280 : 720), f = Math.max(W / nw, H / nh), cw = nw * f, ch = nh * f, cl = (W - cw) / 2, ct = (H - ch) / 2, cx = W / 2, cy = H / 2;
  const R = phone ? [0.02, 0.5, 0.98, 0.9] : [0.03, 0.3, 0.7, 0.8]; // van and heat pump, as fractions of the frame
  const rw = (R[2] - R[0]) * cw, rh = (R[3] - R[1]) * ch, rcx = cl + (R[0] + R[2]) / 2 * cw, rcy = ct + (R[1] + R[3]) / 2 * ch;
  const sc = Math.max(Math.min(win.w / rw, win.h / rh), win.w / cw, win.h / ch);
  let tx = win.x + win.w / 2 - ((rcx - cx) * sc + cx), ty = win.y + win.h / 2 - ((rcy - cy) * sc + cy);
  const lo = (a, b, x) => Math.min(Math.max(x, a), b);
  tx = lo(win.x + win.w - ((cl + cw - cx) * sc + cx), win.x - ((cl - cx) * sc + cx), tx); ty = lo(win.y + win.h - ((ct + ch - cy) * sc + cy), win.y - ((ct - cy) * sc + cy), ty);
  return { s: sc, tx, ty };
}
if (hvf) { // pick the phone or desktop cut, play only while the hero is on screen and the tab is visible; reduced motion keeps the poster
  const v = document.getElementById('heroMedia'); v.poster = phone ? v.dataset.pm : v.dataset.pd;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  v.addEventListener('loadedmetadata', () => { filmFit = null; lastFrame = null; });
  addEventListener('resize', () => { filmFit = null; lastFrame = null; });
  if (!still) {
    v.src = phone ? v.dataset.m : v.dataset.d; v.preload = 'auto';
    let seen = false; const go = () => { if (seen && !document.hidden) v.play().catch(() => {}); else v.pause(); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }, { threshold: 0.05 }).observe(document.getElementById('heroInner'));
    document.addEventListener('visibilitychange', go);
  }
}
const hv2 = document.body.classList.contains('hv2'), heroMedia = document.getElementById('heroMedia'), hv2Text = ['agency', 'headline', 'rateline', 'hcta'].map(i => document.getElementById(i)).filter(Boolean);
const heroInner = document.getElementById('heroInner'), agency = document.getElementById('agency'), statement = document.getElementById('statement'), promo = document.getElementById('promo');
const introWrap = document.getElementById('introWrap'), pairsEl = document.getElementById('pairs');
const cards = [...document.querySelectorAll('.card')];
const dot = document.getElementById('dot'), wwd = document.getElementById('wwd'), services = document.getElementById('services');
let docH = document.documentElement.scrollHeight; addEventListener('resize', () => { docH = document.documentElement.scrollHeight; }); addEventListener('load', () => { docH = document.documentElement.scrollHeight; });
let stW = Math.max(...[...statement.children].map(p => p.scrollWidth)); addEventListener('resize', () => { stW = Math.max(...[...statement.children].map(p => p.scrollWidth)); });
document.fonts && document.fonts.ready.then(() => { stW = Math.max(...[...statement.children].map(p => p.scrollWidth)); lastFrame = null; });
let lastFrame = null;
function frame() {
  const y = scrollY_(), vh = innerHeight;
  if (y === lastFrame) { requestAnimationFrame(frame); return; } // nothing moves at rest
  lastFrame = y;
  const hp = clamp(y / vh);
  if (hv2) { // option 2: the framed van film opens to full screen over the first screen of scroll; the text rides down to the bottom
    const e = 1 - Math.pow(1 - hp, 3), k = 1 - e, hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 70, W = innerWidth;
    const top = hdr + (phone ? 12 : 20), side = phone ? 12 : 40, left = phone ? 12 : (W >= 1200 ? 600 : Math.round(W * .46)), bot = phone ? vh - agency.offsetTop + 16 : wm.offsetHeight + 48, rad = phone ? 18 : 22;
    heroInner.style.clipPath = `inset(${top * k}px ${side * k}px ${bot * k}px ${left * k}px round ${rad * k}px)`;
    if (hvf) { filmFit = filmFit || fitFilm({ x: left, y: top, w: W - left - side, h: vh - top - bot }); heroMedia.style.transform = `translate(${filmFit.tx * k}px, ${filmFit.ty * k}px) scale(${1 + (filmFit.s - 1) * k})`; }
    else heroMedia.style.transform = phone ? `translateY(${-200 * k}px) scale(${1 + .2 * k})` : `translateY(${-90 * k}px) scale(${1 + .12 * k})`; // aim the framed window at the heat pump and lit windows
    const d = `0 ${(phone ? wm.offsetHeight + 40 : wm.offsetHeight - 8) * e}px`; for (const el of hv2Text) el.style.translate = d; // own property: the intro animation holds transform
    if (hvf) { const o = Math.max(0, 1 - e * 1.8); for (const el of hv2Text) { el.style.filter = o < 1 ? `opacity(${o.toFixed(3)})` : ''; el.style.visibility = o === 0 ? 'hidden' : ''; } } // film variant: the text leaves before the film opens over it (never text over the van's logo); the intro animation holds opacity, so fade with filter
  } else if (!heroInner) {} else if (phone) heroInner.style.transform = `scale(${1 + .2 * hp})`; else { heroInner.style.transform = `scale(${1 - hp})`; heroInner.style.opacity = 1 - hp; }
  if (!hv2 && agency) agency.style.transform = `translateY(${-0.6 * y}px)`;
  setSmall(y > 20);
  if (hv2) lastY = y; else if (y > lastY + 1 && y > 0) setHidden(true); else if (y < lastY - 1) setHidden(false); lastY = y;
  // Arpeggio grows the statement across the page; capped so every word stays on screen (owner rule: no cut-off text)
  const fit = (innerWidth - (phone ? 28 : 80)) / stW;
  statement.style.transform = `translateY(-50%) scale(${Math.min(fit, .7 + 2.3 * clamp(y / Math.max(1, docH - vh)))})`;
  const wTop = introWrap.offsetTop, pinLen = pairsEl.offsetHeight;
  promo.style.transform = `${phone ? '' : 'translateX(-50%) '}scale(${1 - .4 * clamp((y - wTop) / pinLen)})`;
  for (const c of cards) { const br = c.querySelector('.bg').getBoundingClientRect(); const p = clamp((vh - br.top) / br.height); c.querySelector('.bg img').style.transform = `scale(${(phone ? 1.3 : 1.4) - (phone ? .3 : .4) * p})`; }
  if (!phone && dot && wwd) { const sTop = services.getBoundingClientRect().top; const dp = clamp((vh - 250 - (sTop + 23)) / 24); dot.style.transform = `scale(${9 * dp})`; services.classList.toggle('bloomed', dp >= 1); for (const el of wwd.children) el.style.transform = `scale(${.2 + .8 * dp})`; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();

/* ================= HOME: questions at two speeds (FQ) and "what we do" centre split (WS) =================
   Bobby picked these on 2026-12-10 from the after-guides options. Both run for everyone, Reduce Motion included: scroll is the
   playhead. One rAF loop that writes styles only when the scroll position or layout changed, so nothing draws at rest. */
(() => {
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3), smooth = t => t * t * (3 - 2 * t);
const isPhone = () => innerWidth < 810;
const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 70;
const docTop = el => el.getBoundingClientRect().top + scrollY;
const runs = []; let dirty = true;

/* FQ: the headline holds while the answers (slower) and the photos and facts (faster) drift past */
const fq = document.querySelector('.fq');
if (fq) try {
  fq.classList.add('live');
  const hold = fq.querySelector('.fq-hold'), ca = fq.querySelector('.fq-col.a'), cb = fq.querySelector('.fq-col.b'), c = fq.querySelector('.fq-c');
  let L = {};
  const layout = () => {
    const H = hold.offsetHeight, ph = isPhone(); // 100svh: steady while the iPhone toolbar shows and hides
    const colTop = ph ? hdrH() + 18 + c.offsetHeight + 28 : Math.round(H * .62), offB = ph ? 70 : 140;
    ca.style.setProperty('--top', colTop + 'px'); cb.style.setProperty('--top', colTop + offB + 'px');
    const da = ph ? .12 : .18, db = ph ? .5 : .62;
    // the pin ends once the last tile of the slower column has passed under the headline strip (phone) or most of the way up (desktop)
    const exitY = ph ? colTop - 28 : H * .3;
    const len = Math.max(H * .8, colTop + ca.offsetHeight - exitY - H * da, colTop + offB + cb.offsetHeight - exitY - H * db);
    fq.style.height = Math.round(len + H) + 'px';
    L = { H, da, db, top: docTop(fq), len };
  };
  runs.push({ layout, update: y => { const p = clamp((y - L.top) / L.len);
    ca.style.transform = `translateY(${-L.da * L.H * p}px)`; cb.style.transform = `translateY(${-L.db * L.H * p}px)`; } });
} catch (e) { fq.classList.remove('live'); fq.style.height = ''; }

/* WS: the ruled rail opens from the centre like a door onto a photo behind each column; then the sentence rises */
const ws = document.getElementById('wsplit');
if (ws) try {
  ws.classList.add('live');
  const stage = ws.querySelector('.ws-stage'), door = ws.querySelector('.ws-door'), imgs = [...door.querySelectorAll('img')], tags = [...door.querySelectorAll('.ws-tag')];
  const cols = [...ws.querySelectorAll('.ws-col')], hd = ws.querySelector('.ws-h'), lines = [...door.querySelectorAll('.ln>span')];
  let L = {};
  const layout = () => { const H = stage.offsetHeight; L = { W: innerWidth, H, ph: isPhone(), top: docTop(ws), len: Math.max(1, ws.offsetHeight - H) }; };
  runs.push({ layout, update: y => {
    const p = clamp((y - L.top) / L.len), o = smooth(clamp((p - .12) / .48)), side = (1 - o) * L.W / 2;
    door.style.clipPath = `inset(0 ${side.toFixed(1)}px 0 ${side.toFixed(1)}px)`; door.style.visibility = o > 0 ? '' : 'hidden';
    imgs.forEach(im => { im.style.transform = `scale(${1.2 - .2 * o})`; });
    if (!L.ph) { cols[0].style.transform = `translateX(${-o * L.W * .1}px)`; cols[2].style.transform = `translateX(${o * L.W * .1}px)`; }
    hd.style.transform = `translateY(${-o * (L.ph ? 24 : 50)}px)`;
    const tg = ease(clamp((p - .5) / .14)); tags.forEach(t => { t.style.opacity = tg; t.style.transform = `translateY(${(1 - tg) * 12}px)`; });
    const t = clamp((p - .6) / .24);
    lines.forEach((l, i) => { const v = ease(clamp(t * 1.5 - i * .25)); l.style.transform = `translateY(${((1 - v) * 105).toFixed(2)}%)`; });
  } });
  // decode the three photos a couple of screens early so the opening frame never waits on them
  new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); imgs.forEach(i => { i.loading = 'eager'; i.decode && i.decode().catch(() => {}); }); }, { rootMargin: '200% 0px' }).observe(ws);
} catch (e) { ws.classList.remove('live'); }

if (!runs.length) return;
const relayout = () => { runs.forEach(r => r.layout()); dirty = true; };
addEventListener('resize', relayout); addEventListener('load', relayout); document.fonts && document.fonts.ready.then(relayout);
relayout();
let last = null;
const frame = () => { const y = scrollY; if (y !== last || dirty) { last = y; dirty = false; runs.forEach(r => r.update(y)); } requestAnimationFrame(frame); };
requestAnimationFrame(frame);
})();

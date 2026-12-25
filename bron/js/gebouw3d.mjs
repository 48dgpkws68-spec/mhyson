// VvE Kenner, het gebouw in beeld. Tekent de gemeten vlakken, laat het pand groeien en legt er een rolmaat langs.
// three.js pas laden als het blok in beeld komt. Zonder WebGL geeft start() null terug, toon dan de maten als tekst.
const KLEUR = { muur: 0xffffff, gedeeld: 0xaeb8c2, plat: 0xc9d1d9, schuin: 0xc9d1d9, lijn: 0x0e1116, aan: 0xffd400, vloer: 0xd3dae1 };
export async function start(el, { three = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.170.0/three.module.min.js', stil = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const T = await import(three); let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; el.replaceChildren(R.domElement); R.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  const S = new T.Scene(), C = new T.PerspectiveCamera(28, 1, .5, 800), G = new T.Group(); S.add(G); S.add(new T.HemisphereLight(0xffffff, 0xaab4be, 1.55));
  const zon = new T.DirectionalLight(0xffffff, 1.75); zon.castShadow = true; zon.shadow.mapSize.set(1024, 1024); zon.shadow.bias = -.0004; zon.shadow.normalBias = .06; S.add(zon, zon.target);
  const vloer = new T.Mesh(new T.CircleGeometry(1, 64), new T.ShadowMaterial({ opacity: .16 })); vloer.rotation.x = -Math.PI / 2; vloer.receiveShadow = true; S.add(vloer);
  let mats = {}, straal = 10, hoogte = 10, hoek = .75, t0 = 0, af = 0, sleep = null, weg = false, staand = null, goten = null;
  // Rolmaat als geel lint met streepjes per halve meter en een cijfer per meter.
  function lint(lengte) { const px = 48, c = document.createElement('canvas'); c.width = 64; c.height = Math.min(4096, Math.max(64, Math.round(lengte * px))); const s = c.height / lengte, x = c.getContext('2d'); x.fillStyle = '#ffd400'; x.fillRect(0, 0, 64, c.height); x.fillStyle = '#0e1116'; x.font = '800 25px Archivo, Arial Black, sans-serif'; x.textAlign = 'right';
    for (let m = .5; m < lengte; m += .5) { const y = c.height - m * s, heel = m % 1 === 0; x.fillRect(0, y - 1.5, heel ? 24 : 13, 3); if (heel && lengte - m > .4) x.fillText(String(m), 60, y + 9); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const p = new T.Mesh(new T.PlaneGeometry(64 / px, lengte), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })); p.geometry.translate(0, lengte / 2, 0); return p; }
  function toon(m) { G.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); G.clear(); mats = {};
    let lang = 0, draai = 0; for (const v of m.vlakken) if (v.soort === 'GroundSurface') v.ringen[0].forEach((a, i) => { const b = v.ringen[0][(i + 1) % v.ringen[0].length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > lang) { lang = d; draai = -Math.atan2(b[1] - a[1], b[0] - a[0]); } });
    const cs = Math.cos(draai), sn = Math.sin(draai), recht = m.vlakken.map(v => ({ ...v, ringen: v.ringen.map(g => g.map(p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs, p[2]])) }));
    const alle = recht.flatMap(v => v.ringen.flat()), lo = i => Math.min(...alle.map(p => p[i])), hi = i => Math.max(...alle.map(p => p[i])), cx = (lo(0) + hi(0)) / 2, cy = (lo(1) + hi(1)) / 2, z0 = lo(2); hoogte = hi(2) - z0;
    const naar = p => new T.Vector3(p[0] - cx, p[2] - z0, -(p[1] - cy)), groep = { muur: [], gedeeld: [], plat: [], schuin: [] }, lijnen = [];
    for (const v of recht) { if (v.soort === 'GroundSurface') continue; const soort = v.soort === 'RoofSurface' ? (v.helling > 10 ? 'schuin' : 'plat') : v.buiten ? 'muur' : 'gedeeld', r = v.ringen.map(g => g.map(naar)); if (r[0].length < 3) continue;
      const n = new T.Vector3(); r[0].forEach((a, i) => { const b = r[0][(i + 1) % r[0].length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }); if (n.lengthSq() < 1e-9) continue; n.normalize();
      const u = Math.abs(n.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(n).normalize(), w = n.clone().cross(u), plat = r.map(g => g.map(p => new T.Vector2(p.dot(u), p.dot(w)))), punten = r.flat();
      for (const d of T.ShapeUtils.triangulateShape(plat[0], plat.slice(1))) groep[soort].push(...d.flatMap(i => punten[i].toArray()));
      for (const g of r) g.forEach((p, i) => lijnen.push(...p.toArray(), ...g[(i + 1) % g.length].toArray())); }
    for (const [k, p] of Object.entries(groep)) { if (!p.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); mats[k] = new T.MeshStandardMaterial({ color: KLEUR[k], roughness: .92, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); const q = new T.Mesh(g, mats[k]); q.castShadow = q.receiveShadow = true; G.add(q); }
    goten = new T.Group(); goten.visible = false; const gm = new T.MeshBasicMaterial({ color: KLEUR.aan });
    for (const v of recht) { if (v.soort !== 'RoofSurface' || !(v.helling > 10)) continue; const g = v.ringen[0], laag = Math.min(...g.map(p => p[2]));
      g.forEach((a, i) => { const b = g[(i + 1) % g.length]; if (a[2] >= laag + .35 || b[2] >= laag + .35 || Math.hypot(a[0] - b[0], a[1] - b[1]) <= .8) return;
        const p = naar(a), q = naar(b), buis = new T.Mesh(new T.CylinderGeometry(.32, .32, p.distanceTo(q), 8), gm); buis.position.copy(p).add(q).multiplyScalar(.5); buis.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()); goten.add(buis); }); }
    G.add(goten);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lijnen, 3)); G.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: KLEUR.lijn, transparent: true, opacity: .85 })));
    const b = (hi(0) - lo(0)) / 2, d = (hi(1) - lo(1)) / 2, a = lint(hoogte); a.position.set(b + 1.1, 0, d + 1.1); G.add(a); staand = a; const breed = lint(2 * b); breed.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'YXZ'); breed.position.set(b, .03, d + .95); G.add(breed);
    straal = Math.hypot(b, d, hoogte / 2) + 1.5; vloer.scale.setScalar(straal * 4);  const q = straal * 1.7; Object.assign(zon.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .5, far: straal * 6 }); zon.shadow.camera.updateProjectionMatrix(); t0 = performance.now(); plan(); }
  // Laat het onderdeel oplichten waar de vraag over gaat: 'dak', 'gevel' of niets.
  function licht(deel) { for (const k in mats) mats[k].color.set((deel === 'dak' && (k === 'plat' || k === 'schuin')) || deel === k || (deel === 'gevel' && k === 'muur') ? KLEUR.aan : KLEUR[k]); if (goten) goten.visible = deel === 'goot'; plan(); }
  function maatvoer() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); if (straal && t0) beeld(performance.now()); else plan(); }
  function beeld(nu) { cancelAnimationFrame(af); af = 0; if (weg) return; const g = stil ? 1 : Math.min(1, (nu - t0) / 1100), e = 1 - Math.pow(1 - g, 3); G.scale.y = Math.max(.001, e); if (staand) staand.rotation.y = hoek; if (!stil && !sleep) hoek += .0022;
    const smal = Math.min(1, C.aspect), afst = straal / Math.sin(C.fov * Math.PI / 360) / (smal < 1 ? smal * 1.12 : 1.2); C.position.set(Math.sin(hoek) * afst * .92, hoogte * .5 + afst * .42, Math.cos(hoek) * afst * .92); C.lookAt(0, hoogte * .44, 0); zon.position.set(Math.sin(hoek + .55) * straal * 1.7, straal * 2.2, Math.cos(hoek + .55) * straal * 1.7);   /* de zon draait mee, zodat de voorkant altijd licht is */ R.render(S, C); if (!stil && zicht) plan(); else if (g < 1) plan(); }
  let zicht = true; const plan = () => { if (!af) af = requestAnimationFrame(beeld); };
  const io = new IntersectionObserver(([e]) => { zicht = e.isIntersecting; if (zicht) plan(); }); io.observe(el); const ro = new ResizeObserver(maatvoer); ro.observe(el);
  const c = R.domElement; c.addEventListener('pointerdown', e => { sleep = [e.clientX, hoek]; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; }); c.addEventListener('pointermove', e => { if (sleep) { hoek = sleep[1] - (e.clientX - sleep[0]) * .008; plan(); } }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { sleep = null; c.style.cursor = 'grab'; });
  // Stilstaand beeld voor het plan, zonder achtergrond.
  function foto(b = 1200, h = 900, h0 = .75) { const oud = [stil, hoek]; stil = true; hoek = h0; R.setPixelRatio(1); R.setSize(b, h, false); C.aspect = b / h; C.updateProjectionMatrix(); beeld(performance.now()); const u = R.domElement.toDataURL('image/png'); [stil, hoek] = oud; R.setPixelRatio(Math.min(devicePixelRatio, 2)); maatvoer(); return u; }
  maatvoer(); return { toon, licht, foto, stop() { weg = true; cancelAnimationFrame(af); io.disconnect(); ro.disconnect(); R.dispose(); el.replaceChildren(); } };
}

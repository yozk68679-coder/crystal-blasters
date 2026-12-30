// つよい じゅうの こうげき（レーザー・ばくはつ・こおり・かみなり・にじ・いんせき）
'use strict';
const BEAM = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), RB = i => RAINBOW[i % 7];
function beam(a, b, w, color, d = .3) { const m = new T3.Mesh(BEAM, new T3.MeshBasicMaterial({ color, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false, side: T3.DoubleSide })); m.position.copy(a); m.lookAt(b); m.scale.set(w, w, a.distanceTo(b)); zone.scene.add(m); G.beams.push({ m, t: 0, d, w }); }
function beamStep(b, dt) { b.t += dt; const f = 1 - b.t / b.d; if (f <= 0) return true; b.m.scale.x = b.m.scale.y = b.w * f; b.m.material.opacity = f; return false; }
function zap(a, b, color) { // ギザギザの いなずま
  const n = Math.max(3, Math.round(a.distanceTo(b) / 1.1)); for (let k = 0; k < 2; k++) { let p = a.clone(); for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V((Math.random() - .5) * .9, (Math.random() - .5) * .9, (Math.random() - .5) * .9)); beam(p, q, k ? .05 : .11, k ? 0xffffff : color, .34); p = q; } }
  FX.burst(b, [color, 0xffffff], 16, 7, { size: .4, life: .4, grav: 0 }); FX.ring(b, color, 1.8, .3);
}
const mid = f => V(f.x, f.m.position.y + .9 * f.F.size, f.z);
function blast(p, r, atk) { for (const f of G.foes) if (!f.dead && dist(f.x, f.z, p.x, p.z) < r + .6) hitFoe(f, atk); }
function freeze(f) { if (f.dead) return; f.ice = 3.2; if (!f.iceM) { f.iceM = reuse('ice', () => mesh([P(rbox(2.1, 2.3, 2.1, .3, 3), 0x8cd8ff, [0, 1.05, 0], [0, 0, 0], 1, 0xf0fcff), ...crystalParts(.3, 1, 0x7cccff, 0xffffff, [.8, 0, .6], [0, 0, -.5]), ...crystalParts(.26, .9, 0x7cccff, 0xffffff, [-.8, 0, .5], [0, 0, .5])], new T3.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .5, shininess: 110, specular: 0xffffff, depthWrite: false }), false)); f.m.add(f.iceM); } f.iceM.visible = true; }
const SPECIAL = { // すぐに あたる じゅう
  diamond(p, d, t, g) { const e = p.clone().addScaledVector(d, 26); beam(p, e, .34, 0x4cc8ff, .4); beam(p, e, .14, 0xffffff, .45); for (let i = 0; i < 5; i++) { const q = p.clone().addScaledVector(d, 2 + i * 4.5); FX.ring(q, 0xa8f0ff, 1.1 + i * .15, .4); } for (let i = 0; i < 46; i++) { const q = p.clone().addScaledVector(d, Math.random() * 24); FX.put(q.x, q.y, q.z, (Math.random() - .5) * 3, (Math.random() - .5) * 3, (Math.random() - .5) * 3, i % 2 ? 0xffffff : 0x7ce0ff, .4, .6, 0, i % 3 ? 0 : 1); }
    const k = V(); for (const f of G.foes) { if (f.dead) continue; k.copy(mid(f)).sub(p); const l = k.dot(d); if (l > 0 && l < 26 && k.addScaledVector(d, -l).length() < 1.25) { FX.burst(mid(f), [0xffffff, 0x8ce8ff], 16, 6, { star: 1, size: .4 }); hitFoe(f, g.atk); } } },
  thunder(p, d, t, g) { if (!t) return zap(p, p.clone().addScaledVector(d, 12), 0xffe23c); let a = p, f = t; const done = new Set(); for (let i = 0; i < 6 && f; i++) { done.add(f); const b = mid(f); zap(a, b, i % 2 ? 0x9ce0ff : 0xffe23c); hitFoe(f, g.atk); a = b; let bd = 9; f = null; for (const q of G.foes) if (!q.dead && !done.has(q)) { const l = dist(q.x, q.z, a.x, a.z); if (l < bd) { bd = l; f = q; } } } G.shake = .15; },
  galaxy(p, d, t, g) { const c = t ? V(t.x, 0, t.z) : V(G.p.x + d.x * 11, 0, G.p.z + d.z * 11), z = zone; c.y = z.floor(c.x, c.z) + .3; FX.burst(p, [0xff8cf4, 0x8c9cff, 0xffe05a], 40, 7, { star: 1, size: .5, life: .9, grav: 0 }); FX.ring(c, 0xb070ff, 9, 1.1, true); FX.ring(c, 0xffd86a, 6, 1.3, true);
    for (let i = 0; i < 9; i++) after(.12 + i * .1, () => { if (zone !== z) return; const a = i * 2.4, r = i ? 1.5 + (i % 4) * 1.7 : 0, e = V(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); e.y = z.floor(e.x, e.z); meteor(e, i); });
    after(.75, () => { if (zone !== z) return; blast(c, g.aoe, g.atk); G.shake = .45; Snd.play('boom'); FX.ring(c, 0xffffff, 11, .7, true); FX.ring(c, 0xff8cf4, 9, .9, true); const q = c.clone(); q.y += 1; FX.burst(q, [0xffe05a, 0xff8cf4, 0x8cb0ff, 0xffffff], 110, 13, { star: 1, size: .75, life: 1.3, up: 4, grav: 7 }); }); },
};
function meteor(e, i) { const c = [0xffb03c, 0xff8cf4, 0x8cb0ff][i % 3], m = new T3.Group(); m.add(reuse('rock_' + i % 3, () => mesh([P(lump(.55, i % 3, .3, 10, 8), 0x6c3c50, [0, 0, 0], [0, 0, 0], 1, 0xffb45c)], MAT.soft, false)), glow(c, 4, 1)); m.position.set(e.x + 4, e.y + (zone.ceil ? 9 : 15), e.z - 3); zone.scene.add(m); G.shots.push({ m, g: { id: 'meteor' }, c, v: e.clone().sub(m.position).divideScalar(.38), t: 0, e }); }
const TRAIL = { // とんでいる ときの ひかり
  amethyst(s, p, j) { const a = s.t * 18; for (const k of [0, 2.1, 4.2]) FX.put(p.x + Math.cos(a + k) * .45, p.y + Math.sin(a + k) * .45, p.z, 0, 0, 0, k ? 0xc070ff : 0xff9cf4, .42, .45); },
  magma(s, p, j) { for (let i = 0; i < 3; i++) FX.put(p.x + j() * 2, p.y + j() * 2, p.z + j() * 2, j() * 6, 1.4, j() * 6, [0xffe05a, 0xff7a1c, 0xe8301c][i], .75 - i * .12, .5, -1); },
  freeze(s, p, j) { for (let i = 0; i < 2; i++) FX.put(p.x + j() * 2, p.y + j() * 2, p.z + j() * 2, j() * 4, -.4, j() * 4, i ? 0xffffff : 0x7cd0ff, .4, .6, 1, i); },
  rainbow(s, p, j) { const sx = Math.cos(G.yaw), sz = -Math.sin(G.yaw); for (let i = 0; i < 7; i++) FX.put(p.x + sx * (i - 3) * .13, p.y + Math.cos((i - 3) * .4) * .3, p.z + sz * (i - 3) * .13, 0, 0, 0, RB(i), .4, .75); },
  meteor(s, p, j) { for (let i = 0; i < 3; i++) FX.put(p.x + j() * 3, p.y + j() * 3, p.z + j() * 3, 0, 1, 0, i ? s.c : 0xffffff, .95, .5); },
};
const BOOM = {
  amethyst(p) { FX.burst(p, [0xa04cf0, 0xe0a8ff, 0xff8cf0], 60, 9, { size: .6, life: .9, grav: 3 }); FX.burst(p, 0xd89cff, 18, 7, { star: 1, size: .6, up: 3 }); FX.ring(p, 0xb060ff, 4.4, .5); FX.ring(p, 0xf0c8ff, 4.6, .7, true); FX.ring(p, 0xffffff, 2.2, .3); Snd.play('boom'); },
  magma(p) { FX.burst(p, [0xffe05a, 0xff7a1c, 0xe8301c], 70, 8, { size: .95, life: .9, up: 3, grav: 4 }); FX.ring(p, 0xff7a1c, 4.8, .5); FX.ring(p, 0xffd83c, 5, .8, true); G.shake = .2; Snd.play('boom'); const z = zone; for (let k = 1; k < 9; k++) after(k * .11, () => { if (zone !== z) return; for (let i = 0; i < 5; i++) { const a = Math.random() * 7, r = Math.random() * 3.6, x = p.x + Math.cos(a) * r, y = p.z + Math.sin(a) * r; FX.put(x, z.floor(x, y) + .2, y, 0, 2.6, 0, i % 2 ? 0xffb02c : 0xff4a1c, .95, .6, -1); } }); },
  freeze(p) { FX.burst(p, [0xffffff, 0x8cdcff], 40, 7, { star: 1, size: .5, life: 1, grav: 4 }); FX.ring(p, 0x9ce4ff, 3, .5); FX.ring(p, 0xffffff, 3.4, .7, true); },
  rainbow(p) { for (let i = 0; i < 7; i++) { after(i * .05, () => FX.ring(p, RB(i), 6.6 - i * .5, .75)); FX.burst(p, RB(i), 17, 6 + i * .9, { star: i % 2, size: .62, life: 1.1, up: 2, grav: 5 }); } FX.ring(p, 0xffffff, 6.6, .6, true); G.shake = .2; Snd.play('boom'); },
  meteor(p, s) { FX.burst(p, [s.c, 0xffffff], 16, 6, { size: .7, life: .6, up: 3 }); FX.ring(p, s.c, 2.6, .4, true); Snd.play('meteor'); },
};

// ゲームの ほんたい
'use strict';
const $ = id => document.getElementById(id), KEY = 'crystal-blasters-v1', COARSE = matchMedia('(pointer:coarse)').matches;
let renderer, cam, zone, zones = {}, hero, viewGun;
const fresh = () => ({ inv: Object.fromEntries(Object.keys(ORES).map(k => [k, 0])), guns: [], gun: 'practice', kills: 0, first: false, mute: false, seen: { deep: false, stars: false }, full: false, gold: false, tut: 0 });
const S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (!d || typeof d !== 'object') return false; const f = fresh(); for (const k in f) if (typeof d[k] === typeof f[k] && d[k]) f[k] = Array.isArray(f[k]) || typeof f[k] !== 'object' ? d[k] : { ...f[k], ...d[k] }; for (const k in f.inv) f.inv[k] = Math.max(0, Math.floor(+f.inv[k]) || 0); f.guns = GUNS.filter(g => g.ready && Array.isArray(f.guns) && f.guns.includes(g.id)).map(g => g.id); if (!f.guns.includes(f.gun)) f.gun = f.guns.at(-1) || 'practice'; if (f.guns.length || f.kills) f.tut = 9; Object.assign(S, f); return true; } catch { return false; } };
const G = { mode: 'title', t: 0, p: V(), yaw: 0, pitch: .3, rot: PI, hp: RULE.hearts, safe: 99, inv: 0, cd: 0, aimT: 0, mine: null, mineT: 0, walk: 0, path: null, stuck: 0, ghost: 0, shake: 0, timers: [], shots: [], beams: [], foes: [], drops: [], near: null, target: null, vel: 0, busy: false };
const IN = { keys: {}, jx: 0, jy: 0, fire: false, use: false };
const after = (t, f) => G.timers.push({ t, f }), dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

const BUILD = { field: buildField, mine: t => buildCave('mine', t), deep: t => buildCave('deep', t), stars: t => buildCave('stars', t), vault: buildVault };
const unlocked = id => !AREAS[id].need || AREAS[id].need.some(g => S.guns.includes(g));
const gates = () => { for (const k in zones.field.gates) zones.field.gates[k].userData.open(unlocked(k)); };
// ── いどう ──
function enter(id, at, yaw) {
  if (zone) clearZone(); if (!zones[id]) { zones[id] = BUILD[id](COARSE); zones[id].sun.castShadow = Q.lv < 3; } zone = zones[id]; clearZone(); if (id === 'field') gates(); if (id === 'vault') { fillVault(zone); if (S.guns.length === GUNS.length && !S.gold) goldShow(); } zone.scene.add(hero.root, cam, marker); FX.move(zone.scene); G.p.set(at[0], 0, at[1]); G.p.y = zone.floor(...at); G.yaw = yaw; G.rot = yaw + PI; G.pitch = .3; G.mine = null; G.stuck = 0; spawnFoes(); Snd.music(id); camSnap = true; if (typeof UI !== 'undefined') UI.zone();
}
function clearZone() { for (const a of [G.shots, G.beams, G.drops, G.foes]) { for (const o of a) o.m.parent?.remove(o.m); a.length = 0; } G.target = null; }
function warp(id, at, yaw, text, mid) { if (G.busy) return; G.busy = true; $('fade').firstElementChild.textContent = text ?? AREAS[id].name; $('fade').classList.add('on'); Snd.play('warp'); after(.38, () => { enter(id, at, yaw); mid?.(); }); after(1, () => { $('fade').classList.remove('on'); G.busy = false; }); }
function goHome() { if (G.busy || G.mode !== 'play') return; G.path = null; warp('field', zones.field.start, 0, 'きちに かえってきたよ', () => { G.hp = RULE.hearts; Snd.play('heal'); UI.hud(); save(); }); }
function autoTo(kind, x, z, stop) { G.path = { kind, x, z, stop: stop ?? 1.5 }; G.stuck = 0; UI.auto(); }
const autoGo = k => autoTo(k, ...PLACE[k], k === 'forge' ? 1.4 : .5);
const north = (x, z) => z < riverZ(x);
function pathDir() { // じどう いどうの むき（かわは はしを わたる・まんなかの クリスタルは よける）
  const a = G.path; let x = a.x, z = a.z, fin = true; const here = a.kind === 'ore' || a.kind === 'foe';
  if (zone.id !== 'field') {
    if (!here) { if (a.kind === zone.id) { G.path = null; UI.auto(); return null; } x = zone.portals[0].x; z = zone.portals[0].z; fin = false; }
    const [X, Z, R] = zone.core; if (segD(X, Z, G.p.x, G.p.z, x, z) < R + .8 && dist(X, Z, x, z) > R + 1) { const cx = G.p.x - X, cz = G.p.z - Z, r = Math.hypot(cx, cz) || 1, side = Math.sign(cx * (z - Z) - cz * (x - X)) || 1, out = Math.max(0, R + 3 - r); x = G.p.x - cz / r * side * 4 + cx / r * out; z = G.p.z + cx / r * side * 4 + cz / r * out; fin = false; }
  } else {
    const me = north(G.p.x, G.p.z), to = north(x, z), s = me ? -1 : 1, onB = Math.abs(G.p.z + 34) < 9 && Math.abs(G.p.x) < 2.4;
    if (me !== to) { fin = false; x = 0; z = onB || Math.abs(G.p.x) < 1 ? -34 - s * 11 : -34 + s * 10; } else if (onB) { x = 0; z = to ? -45 : -23; fin = false; }
    if (!onB && Math.abs(x - G.p.x) > 3) { const l = dist(x, z, G.p.x, G.p.z); for (let k = 1; k < Math.min(l, 16); k++) if (Math.abs(lerp(G.p.z, z, k / l) - riverZ(lerp(G.p.x, x, k / l))) < 6.2) { const nx = G.p.x + clamp(x - G.p.x, -5, 5); x = nx; z = riverZ(nx) + s * 9; fin = false; break; } } // きしに そって すすむ
  }
  const dx = x - G.p.x, dz = z - G.p.z, d = Math.hypot(dx, dz); if (fin && d < a.stop) { G.path = null; UI.auto(); return null; } return d > .01 ? [dx / d, dz / d] : null;
}
function slide(o, dx, dz, r, ghost) { // ぶつかり
  let x = o.x + dx, z = o.z + dz; if (zone.block(x, z)) { if (!zone.block(x, o.z)) z = o.z; else if (!zone.block(o.x, z)) x = o.x; else { x = o.x; z = o.z; } }
  if (!ghost) for (const c of zone.colliders) { const ax = x - c.x, az = z - c.z, R = c.r + r, d2 = ax * ax + az * az; if (d2 < R * R && d2 > 1e-6) { const d = Math.sqrt(d2), nx = c.x + ax / d * R, nz = c.z + az / d * R; if (!zone.block(nx, nz)) { x = nx; z = nz; } } }
  o.x = x; o.z = z;
}

// ── もくひょう（つぎに やること） ──
function goal() {
  const next = GUNS.find(g => !S.guns.includes(g.id)), field = zone.id === 'field', to = k => field ? { x: PLACE[k][0], z: PLACE[k][1], go: k } : { x: zone.portals[0].x, z: zone.portals[0].z, go: k };
  if (!next) return S.gold ? { text: 'ぜんぶ そろった！ じゆうに あそぼう' } : { text: 'じゅうの ほかんこを みに いこう！', img: 'trophy', ...to('vault') };
  if (S.guns.length === 1 && S.kills < RULE.kills) { let b = null, bd = 1e9; for (const f of G.foes) { const d = dist(f.x, f.z, G.p.x, G.p.z) + (field && north(f.x, f.z) !== north(G.p.x, G.p.z) ? 60 : 0); if (!f.dead && d < bd) { bd = d; b = f; } } return { text: `モンスターを たおそう　${S.kills}/${RULE.kills}`, img: 'foe', ...(b ? { x: b.x, z: b.z, go: 'foe', stop: 9 } : zone.foes.length ? {} : to('mine')) }; }
  const miss = Object.entries(next.need).filter(([k, n]) => S.inv[k] < n); if (!miss.length) return { text: `ちゅうぞうじょで ${next.name}を つくろう`, img: next.id, ...to('forge') };
  const [id, n] = miss.find(([k]) => zone.ores.some(o => o.id === k)) || miss[0], text = `${ORES[id].name}を あつめよう　${S.inv[id]}/${n}`;
  if (!zone.ores.some(o => o.id === id)) { const k = ['iron', 'gold', 'emerald'].includes(id) ? 'mine' : AREAS.deep.ores.includes(id) ? 'deep' : 'stars'; return { text: `${AREAS[k].short}で ${text}`, img: 'ore_' + id, ...to(k) }; }
  let b = null, bd = 1e9; for (const o of zone.ores) { const d = dist(o.x, o.z, G.p.x, G.p.z); if (o.id === id && o.left > 0 && d < bd) { bd = d; b = o; } } return { text, img: 'ore_' + id, ...(b ? { x: b.x, z: b.z, go: 'ore', stop: 2.3 } : {}) };
}
function goldShow() { // おうごんの てんじだいが せりあがる
  const g = zone.gold, z = zone; g.position.y = -4.5; G.rise = 0; after(1.3, () => { if (zone !== z) return; G.rise = .001; Snd.play('fanfare'); }); after(4.4, () => { if (zone !== z || S.gold) return; S.gold = true; save(); UI.gold(); });
}
function goGoal() { const g = goal(); if (g.x === undefined) return; if (PLACE[g.go]) autoGo(g.go); else autoTo(g.go, g.x, g.z, g.stop); }

// ── モンスター ──
function spawnFoes() { for (const [k, x, z] of zone.foes) addFoe(k, x, z); }
function addFoe(kind, x, z) { const F = FOES[kind], M = foeModel(kind), f = { kind, F, M, m: M.root, x, z, hx: x, hz: z, hp: F.hp, t: Math.random() * 5, y: 0, rot: Math.random() * 6, st: 'idle', st_t: Math.random() * 2, tx: x, tz: z, hit: 0, dead: 0, pop: 0 };
  const bar = reuse('bar', () => { const q = new T3.Group(), b1 = new T3.Mesh(new T3.PlaneGeometry(1.5, .22), new T3.MeshBasicMaterial({ color: 0x3a2438, fog: false })), b2 = new T3.Mesh(new T3.PlaneGeometry(1.4, .13), new T3.MeshBasicMaterial({ color: 0x7af05a, fog: false })); b2.position.z = .01; q.add(b1, b2); return q; }), b2 = bar.children[1]; bar.position.y = 2.35; bar.visible = false; f.m.add(bar); f.bar = bar; f.b2 = b2; f.m.position.set(x, zone.floor(x, z), z); zone.scene.add(f.m); G.foes.push(f); }
function foeStep(f, dt) {
  f.t += dt; if (f.dead) { f.dead -= dt; if (f.dead <= 0 && dist(f.hx, f.hz, G.p.x, G.p.z) > 13) { f.dead = 0; f.ice = 0; f.hp = f.F.hp; f.x = f.hx; f.z = f.hz; f.m.visible = true; f.bar.visible = false; f.pop = .4; f.st = 'idle'; } else if (f.dead <= 0) f.dead = .5; return; }
  if (f.ice > 0) { f.ice -= dt; f.hit = 0; if (f.ice <= 0) { f.iceM.visible = false; FX.burst(mid(f), [0xffffff, 0x9ce4ff], 18, 5, { star: 1, size: .4 }); f.st = 'rest'; f.st_t = .6; } f.m.position.y = zone.floor(f.x, f.z) + Math.abs(Math.sin(f.ice * 30)) * (f.ice < .6 ? .06 : 0); barStep(f); return; }
  const d = dist(f.x, f.z, G.p.x, G.p.z), home = dist(f.x, f.z, f.hx, f.hz); f.st_t -= dt; f.hit = Math.max(0, f.hit - dt); f.pop = Math.max(0, f.pop - dt); let sp = 0;
  // やさしさ：はじめの じゅうを つくるまで さきに おそわない・じゅんばんに おそう・まけたら すこし ゆっくり
  const ez = 1 - .12 * Math.min(3, G.lost || 0), seek = d < 10 && home < 17 && G.hp > 0 && !G.busy && (S.guns.length > 0 || f.angry), free = G.foes.filter(q => q !== f && !q.dead && (q.st === 'wind' || q.st === 'jump')).length < (RULE.turns[zone.id] || 1);
  if (f.st === 'wind') { if (f.st_t <= 0) { f.st = 'jump'; f.st_t = .42; f.done = false; } }
  else if (f.st === 'jump') { sp = f.F.speed * 2; if (!f.done && d < 1.5) { f.done = true; hurt(f); } if (f.st_t <= 0) { f.st = 'rest'; f.st_t = 1.5; } }
  else if (f.st === 'rest') { if (f.st_t <= 0) f.st = 'idle'; }
  else if (seek) { f.tx = G.p.x; f.tz = G.p.z; sp = f.F.speed * ez; if (d < 2.6) { if (free && !(G.inv > 0)) { f.st = 'wind'; f.st_t = .6 / ez; } else sp = 0; } }
  else { if (home > 17) { f.tx = f.hx; f.tz = f.hz; f.st_t = 3; } else if (f.st_t <= 0) { f.st_t = 2 + Math.random() * 3; const a = Math.random() * 7, r = Math.random() * 5; f.tx = f.hx + Math.cos(a) * r; f.tz = f.hz + Math.sin(a) * r; } if (dist(f.x, f.z, f.tx, f.tz) > .5) sp = f.F.speed * .45; }
  const dx = f.tx - f.x, dz = f.tz - f.z, l = Math.hypot(dx, dz) || 1; if (sp || f.st === 'wind') { let a = Math.atan2(dx, dz) - f.rot; a = Math.atan2(Math.sin(a), Math.cos(a)); f.rot += a * Math.min(1, dt * 8); } if (sp && !(f.st === 'jump' && d < 1)) slide(f, dx / l * sp * dt, dz / l * sp * dt, .7);
  const hop = sp ? Math.abs(Math.sin(f.t * 7)) : 0, sq = f.st === 'wind' ? -.28 * Math.sin(Math.min(1, (.6 - f.st_t) / .4) * PI / 2) : sp ? hop * .12 - .04 : Math.sin(f.t * 2.6) * .035, y = f.st === 'jump' ? Math.sin((1 - f.st_t / .42) * PI) * 1 : hop * .35;
  f.y = y; f.m.position.set(f.x, zone.floor(f.x, f.z) + y, f.z); f.m.rotation.y = f.rot; const k = f.hit > 0 ? 1 + Math.sin(f.hit * 40) * .12 : 1; f.M.body.scale.set((1 - sq * .6) * k, (1 + sq) / k, (1 - sq * .6) * k); f.M.feet.forEach((q, i) => { q.position.y = sp ? Math.max(0, Math.sin(f.t * 14 + i * PI)) * .18 : 0; }); f.m.scale.setScalar(f.F.size * (f.pop ? 1 - f.pop * 2 : 1));
  barStep(f);
}
function barStep(f) { if (f.bar.visible) { f.bar.quaternion.copy(f.m.quaternion).invert().multiply(cam.quaternion); f.b2.scale.x = Math.max(.01, f.hp / f.F.hp); f.b2.position.x = -.7 * (1 - f.hp / f.F.hp); }
}
function hitFoe(f, atk) { if (f.dead) return; f.angry = true; f.hp -= atk; f.hit = .25; f.bar.visible = true; const p = V(f.x, f.m.position.y + 1.7, f.z); FX.num(p, atk); Snd.play('hit'); if (f.st === 'idle') { f.tx = G.p.x; f.tz = G.p.z; }
  if (f.hp > 0) return; f.dead = RULE.foeBack; f.m.visible = false; f.ice = 0; if (f.iceM) f.iceM.visible = false; p.y -= .8; FX.burst(p, [0xffe25a, 0xffffff, f.F.color], 26, 6, { star: 1, size: .55, life: .9, up: 3, grav: 9 }); FX.ring(p, 0xffffff, 3); Snd.play('pop'); S.kills++; const l = f.F.drops; drop(l[Math.random() * l.length | 0], p); save(); UI.hud(); }
function hurt(f) { if (G.inv > 0 || G.hp <= 0 || G.busy || G.mode !== 'play') return; G.hp--; G.inv = 1.6; G.safe = 0; G.shake = .3; G.path = null; G.mine = null; Snd.play('hurt'); $('hurt').style.opacity = .8; after(.2, () => $('hurt').style.opacity = 0); UI.hud(); UI.auto(); const a = Math.atan2(G.p.x - f.x, G.p.z - f.z); slide(G.p, Math.sin(a) * 1.3, Math.cos(a) * 1.3, .45);
  if (G.hp <= 0) { G.mode = 'over'; G.lost = (G.lost || 0) + 1; Snd.play('over'); after(.9, () => UI.over()); } }
function revive() { G.mode = 'play'; warp('field', zones.field.start, 0, 'きちで げんきに なったよ', () => { G.hp = RULE.hearts; UI.hud(); }); }

// ── そざい ──
function drop(id, p) { const m = pieceModel(id), g = glow(ORES[id].glow, 1.3, .6), o = new T3.Group(); o.add(m, g); o.position.copy(p); zone.scene.add(o); G.drops.push({ id, m: o, t: 0, vx: (Math.random() - .5) * 3, vy: 6, vz: (Math.random() - .5) * 3 }); }
function dropStep(o, dt) { o.t += dt; const p = o.m.position; o.m.rotation.y += dt * 5; if (o.t < .55) { o.vy -= 16 * dt; p.x += o.vx * dt; p.y = Math.max(zone.floor(p.x, p.z) + .4, p.y + o.vy * dt); p.z += o.vz * dt; return false; } const q = V(G.p.x, G.p.y + 1, G.p.z), d = q.distanceTo(p); if (d < .7) { S.inv[o.id]++; Snd.play('get'); FX.burst(q, ORES[o.id].glow, 8, 3, { size: .3 }); UI.toast(`${ORES[o.id].name}　+1`); UI.hud(true); save(); return true; } p.lerp(q, Math.min(1, dt * (5 + o.t * 6))); return false; }
function mineStep(dt) { const o = G.mine; if (!o) return; if (o.left <= 0 || dist(o.x, o.z, G.p.x, G.p.z) > 3.6) { G.mine = null; return; } const b = G.mineT; G.mineT += dt; const n = RULE.mineTime / 3, tip = V(o.x, zone.floor(o.x, o.z) + .9, o.z); G.rot = Math.atan2(o.x - G.p.x, o.z - G.p.z);
  if (Math.floor((b + n * .45) / n) !== Math.floor((G.mineT + n * .45) / n) && G.mineT < RULE.mineTime + .02) { Snd.play('pick'); FX.burst(tip, [ORES[o.id].glow, 0xffffff], 9, 4, { size: .3, star: 1 }); o.hit = .2; }
  if (G.mineT >= RULE.mineTime) { G.mineT = 0; o.left--; drop(o.id, tip); FX.ring(tip, ORES[o.id].glow, 2); if (o.left <= 0) { o.back = RULE.oreBack; G.mine = null; } } }
function oreStep(o, dt) { o.hit = Math.max(0, (o.hit || 0) - dt); if (o.left <= 0 && (o.back -= dt) <= 0) { o.left = RULE.oreUnits; FX.ring(V(o.x, zone.floor(o.x, o.z) + .8, o.z), ORES[o.id].glow, 2.6); } const w = o.left > 0 ? .55 + .45 * o.left / RULE.oreUnits : 0; o.s += (w - o.s) * Math.min(1, dt * 7); const g = o.m.userData.gem; g.visible = o.s > .03; g.scale.setScalar(Math.max(.01, o.s * (1 + Math.sin(o.hit * 40) * .1))); }

// ── こうげき ──
function pickTarget() { const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw); let b = null, bs = 1e9; for (const f of G.foes) { if (f.dead) continue; const dx = f.x - G.p.x, dz = f.z - G.p.z, d = Math.hypot(dx, dz); if (d > 21) continue; const c = (dx * fx + dz * fz) / (d || 1); if (c < .35 && d > 7) continue; const s = d * (1.6 - c * .6); if (s < bs) { bs = s; b = f; } } return b; }
const muzzle = () => { if (S.first) { const v = V(.3, -.22, -1.1); return cam.localToWorld(v); } hero.root.updateMatrixWorld(true); return hero.hand.localToWorld(V(0, .08, .7)); };
const SHOT = { practice: [0xffd06a, .2, .8], iron: [0xd8ecff, .22, 1], gold: [0xffc62e, .3, 1.7], emerald: [0x3cffa0, .3, 1.9], diamond: [0x7ce4ff, .3, 2], amethyst: [0xb060ff, .42, 2.4], magma: [0xff7a1c, .5, 2.8], freeze: [0x8cdcff, .4, 2.2], thunder: [0xffe23c, .3, 2], rainbow: [0xffffff, .5, 3], galaxy: [0xff8cf4, .3, 2] };
function fire() {
  if (G.cd > 0 || G.busy || G.mine || zone.id === 'vault') return; const g = gunById(S.gun), t = G.target; G.cd = g.cd; G.aimT = .7; G.kick = 1; G.fired = (G.fired || 0) + 1; if (t) G.rot = Math.atan2(t.x - G.p.x, t.z - G.p.z); else G.rot = G.yaw + PI; hero.root.rotation.y = G.rot; poseArms(1);
  const p = muzzle(), d = V(); if (t) d.set(t.x, t.m.position.y + .9, t.z).sub(p); else d.set(-Math.sin(G.yaw), S.first ? -Math.tan(G.pitch) : 0, -Math.cos(G.yaw)); d.normalize(); if (g.homing) { const s = G.side = -(G.side || 1); d.add(V(Math.cos(G.yaw) * s * .8, .7, -Math.sin(G.yaw) * s * .8)).normalize(); }
  const [c, r, gl] = SHOT[g.id]; if (SPECIAL[g.id]) { FX.burst(p, c, 14, 4, { size: .45, life: .3, grav: 0 }); Snd.play(g.id); SPECIAL[g.id](p, d, t, g); return; } const m = new T3.Group(); m.add(new T3.Mesh(shotGeo, new T3.MeshBasicMaterial({ color: g.id === 'emerald' ? 0xc8ffe4 : 0xffffff })), glow(c, gl * 1.3, 1)); m.children[0].scale.setScalar(r * .8); m.position.copy(p); zone.scene.add(m); G.shots.push({ m, g, c, v: d.multiplyScalar(g.speed), t: 0, foe: t }); FX.burst(p, c, g.id === 'gold' ? 10 : 6, 3, { size: .35, life: .25, grav: 0 }); Snd.play(g.id);
}
const shotGeo = new THREE.SphereGeometry(1, 10, 8);
function shotStep(s, dt) {
  s.t += dt; const p = s.m.position, g = s.g; if (s.foe && !s.foe.dead) { const q = V(s.foe.x, s.foe.m.position.y + .9, s.foe.z).sub(p).normalize().multiplyScalar(g.speed * (g.homing ? 1 + s.t * .6 : 1)); s.v.lerp(q, Math.min(1, dt * (g.homing ? 2.5 + s.t * 14 : 9))); } else if (g.homing && s.t > .15) s.foe = pickTarget();
  if (g.id === 'meteor') s.v.copy(s.e).sub(p).divideScalar(Math.max(.02, .38 - s.t)); p.addScaledVector(s.v, dt); s.m.rotation.y += dt * 9; const j = () => (Math.random() - .5) * .16;
  if (g.id === 'iron') FX.put(p.x, p.y, p.z, 0, 0, 0, s.c, .24, .16); if (g.id === 'gold') for (let i = 0; i < 2; i++) FX.put(p.x + j(), p.y + j(), p.z + j(), j() * 6, j() * 6, j() * 6, i ? 0xfff0a0 : s.c, .42, .4, 1, i); if (g.id === 'emerald') { const a = s.t * 24; for (const k of [0, PI]) FX.put(p.x + Math.cos(a + k) * .3, p.y + Math.sin(a + k) * .3, p.z + Math.sin(a + k) * .2, 0, 0, 0, k ? 0xb0ffd8 : s.c, .4, .5); }
  TRAIL[g.id]?.(s, p, j); if (g.id === 'meteor') { if (s.t < .36) return false; BOOM.meteor(p, s); return true; }
  let end = s.t > 1.6 || p.y < zone.floor(p.x, p.z); for (const f of G.foes) if (!f.dead && Math.hypot(f.x - p.x, f.z - p.z) < .95 * f.F.size && Math.abs(f.m.position.y + .9 - p.y) < 1.2) { boom(s, p); if (g.aoe) blast(p, g.aoe, g.atk); else { if (g.id === 'freeze' && f.hp > g.atk) freeze(f); hitFoe(f, g.atk); } return true; } if (end) boom(s, p, true); return end;
}
function boom(s, p, miss) { if (BOOM[s.g.id]) return BOOM[s.g.id](p.clone(), s); const id = s.g.id, k = miss ? .5 : 1; if (id === 'practice') FX.burst(p, s.c, 8 * k, 3); if (id === 'iron') { FX.burst(p, [0xffffff, 0xffb060, s.c], 14 * k, 5, { size: .32 }); FX.ring(p, 0xe8f4ff, 1.4, .3); } if (id === 'gold') { FX.burst(p, [0xffd84a, 0xfff6c0], 26 * k, 6, { star: 1, size: .42, life: .8 }); FX.ring(p, 0xffd84a, 2.3); FX.ring(p, 0xffffff, 1.4, .3); } if (id === 'emerald') { FX.burst(p, [0x3cffa0, 0xb8ffe0], 34 * k, 6, { size: .5, life: .9, grav: 1 }); FX.burst(p, 0x8affc8, 10 * k, 4, { star: 1, size: .5, up: 2 }); FX.ring(p, 0x3cffa0, 2.8); FX.ring(p, 0xd0ffe8, 2.2, .7, true); } }

// ── しゅじんこうの うごき ──
function setGun(id) { S.gun = id; if (hero.gun) hero.hand.remove(hero.gun); hero.gun = gunModel(id); hero.gun.scale.setScalar(1.5); hero.gun.position.set(0, .1, .1); hero.hand.add(hero.gun); if (viewGun.gun) viewGun.remove(viewGun.gun); viewGun.gun = gunModel(id); viewGun.gun.traverse(o => { o.castShadow = o.receiveShadow = false; }); viewGun.gun.rotation.y = PI; viewGun.gun.scale.setScalar(.42); viewGun.add(viewGun.gun); }
function selectGun(id) { if (!S.guns.includes(id) && id !== 'practice' || S.gun === id) return; setGun(id); Snd.play('click'); save(); UI.guns(); }
function poseArms(k) { hero.aR.rotation.set(-PI / 2 * k + (G.kick || 0) * -.25, 0, .18 * k); hero.aL.rotation.set(-1.35 * k, 0, .55 * k); }
function useThing() { const n = G.near; if (!n || G.mode !== 'play' || G.busy) return; G.path = null; UI.auto(); if (n.type === 'forge') UI.forge(); else if (n.type === 'tube') UI.tube(n.T); else if (!G.mine) { G.mine = n.o; G.mineT = 0; } }
let camSnap = true; const camD = { v: 7 };
function camStep(dt) {
  const port = cam.aspect < 1, fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw), cp = Math.cos(G.pitch), sp = Math.sin(G.pitch); cam.fov = S.first ? (port ? 82 : 68) : port ? 70 : 56; const sh = G.shake > 0 ? (Math.random() - .5) * G.shake * .7 : 0;
  if (S.first) { for (const b of zone.big || []) b.k.visible = b.g.visible = true; const bob = Math.sin(G.walk * 2) * .05 * G.vel; cam.position.set(G.p.x + fx * .15, G.p.y + 1.62 + bob + sh, G.p.z + fz * .15); cam.lookAt(cam.position.x + fx * cp, cam.position.y - sp, cam.position.z + fz * cp); viewGun.position.set((port ? .17 : .32) + Math.sin(G.walk) * .012 * G.vel, -.27 + Math.abs(Math.cos(G.walk)) * .015 * G.vel, -.62 + (G.kick || 0) * .1); viewGun.rotation.x = (G.kick || 0) * .18; }
  else { const t = V(G.p.x, G.p.y + 1.75, G.p.z); let D = port ? 9.6 : 7.8, L = D; const c = V(); for (let s = 2.2; s <= D; s += .4) { c.set(t.x - fx * cp * s, t.y + sp * s, t.z - fz * cp * s); if (zone.cans.some(k => (k.x - c.x) ** 2 + (k.y - c.y) ** 2 + (k.z - c.z) ** 2 < k.r * k.r) || Math.hypot(c.x, c.z) > zone.camMax || zone.ceil && c.y > zone.ceil || zone.out?.(c)) { L = Math.max(2.4, s - .4); break; } } camD.v = camSnap ? L : lerp(camD.v, L, Math.min(1, dt * (L < camD.v ? 14 : 3))); c.set(t.x - fx * cp * camD.v, t.y + sp * camD.v, t.z - fz * cp * camD.v); c.y = Math.max(c.y, zone.floor(c.x, c.z) + .5); if (camSnap) cam.position.copy(c); else cam.position.lerp(c, Math.min(1, dt * 16)); cam.position.y += sh; cam.lookAt(t);
    for (const b of zone.big || []) { let hit = false; for (let i = 0; i <= 8 && !hit; i++) { c.lerpVectors(cam.position, t, i / 10); hit = b.q.some(k => (k.x - c.x) ** 2 + (k.y - c.y) ** 2 + (k.z - c.z) ** 2 < k.r * k.r); } b.k.visible = b.g.visible = !hit; } } // よけきれない ときは かくす
  camSnap = false; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); hero.root.visible = !S.first; viewGun.visible = S.first && G.mode !== 'title' && !G.mine;
}
function heroStep(dt) {
  let ix = IN.jx, iy = IN.jy; const K = IN.keys; if (K.KeyA || K.ArrowLeft) ix--; if (K.KeyD || K.ArrowRight) ix++; if (K.KeyW || K.ArrowUp) iy++; if (K.KeyS || K.ArrowDown) iy--; let l = Math.hypot(ix, iy), dx = 0, dz = 0, live = G.mode === 'play' && !G.busy; if (l > 1) { ix /= l; iy /= l; l = 1; } if (l < .12) l = 0;
  if (live && l) { if (G.path) { G.path = null; UI.auto(); } G.mine = null; const s = Math.sin(G.yaw), c = Math.cos(G.yaw); dx = c * ix - s * iy; dz = -s * ix - c * iy; if (!IN.look) G.yaw -= ix * dt * (S.first ? 1.5 : 1); }
  else if (live && G.path) { const d = pathDir(); if (d) { [dx, dz] = d; l = 1; let a = Math.atan2(-dx, -dz) - G.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (!IN.look) G.yaw += a * Math.min(1, dt * 2.4); } } else l = 0; if (!live) l = 0;
  G.vel += ((l ? 1 : 0) - G.vel) * Math.min(1, dt * 12); if (l) { const ox = G.p.x, oz = G.p.z, sp = RULE.speed * dt; G.ghost = Math.max(0, G.ghost - dt); if (!G.path) G.walked = (G.walked || 0) + sp; slide(G.p, dx * sp, dz * sp, .45, G.ghost > 0); if (G.path) { G.stuck = dist(ox, oz, G.p.x, G.p.z) < sp * .35 ? G.stuck + dt : Math.max(0, G.stuck - dt); if (G.stuck > .5) { G.ghost = 1.2; G.stuck = 0; } } if (G.aimT <= 0) { let a = Math.atan2(dx, dz) - G.rot; a = Math.atan2(Math.sin(a), Math.cos(a)); G.rot += a * Math.min(1, dt * 14); } G.walk += dt * 11; if (Math.sin(G.walk) * Math.sin(G.walk - dt * 11) < 0 && zone.id === 'field') FX.put(G.p.x, G.p.y + .1, G.p.z, 0, .6, 0, 0xffe8b0, .5, .4); }
  const y = zone.floor(G.p.x, G.p.z); G.p.y += (y - G.p.y) * Math.min(1, dt * 16);
  const R = hero, v = G.vel, sw = Math.sin(G.walk) * .95 * v; R.root.position.copy(G.p); R.root.rotation.y = G.rot; R.lL.rotation.x = sw; R.lR.rotation.x = -sw; R.body.position.y = Math.abs(Math.cos(G.walk)) * .09 * v + Math.sin(G.t * 2.4) * .012 * (1 - v); R.body.rotation.x = v * .12; R.root.scale.setScalar(1.12);
  R.pick.visible = !!G.mine; R.gun.visible = !G.mine; if (G.mine) { const a = G.mineT / (RULE.mineTime / 3) % 1; R.aR.rotation.set(-2.6 + smooth(.35, .6, a) * 2 - smooth(.7, 1, a) * 2 + 0, 0, .2); R.aL.rotation.set(-1, 0, .3); R.body.rotation.x = smooth(.35, .6, a) * .3 - smooth(.7, 1, a) * .3; } else if (G.aimT > 0) poseArms(1); else { R.aR.rotation.set(-.75 - sw * .3, 0, .15); R.aL.rotation.set(-sw * .9, 0, .12); }
  if (G.inv > 0 && G.hp > 0) R.root.visible = R.root.visible && Math.sin(G.inv * 34) > -.3;
}
const marker = new T3.Group(); { const m = mesh([P(cone(.62, 1, 4), 0xffb01e, [0, 0, 0], [PI, 0, 0], 1, 0xffe470), P(rbox(.5, .8, .5, .1), 0xffb01e, [0, .85, 0], [0, 0, 0], 1, 0xffe470)], MAT.shiny, false), b = new T3.Mesh(cyl(.9, .9, 40, 20), new T3.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: .17, depthWrite: false, side: T3.DoubleSide, fog: false })); b.position.y = 18; marker.add(m, b); marker.visible = false; }

// ── 1コマ ──
function step(dt) {
  G.t += dt; for (const a of zone.anim) a(G.t); for (let i = G.timers.length - 1; i >= 0; i--) if ((G.timers[i].t -= dt) <= 0) { const [q] = G.timers.splice(i, 1); q.f(); }
  if (G.mode === 'title') { G.yaw = .5 + Math.sin(G.t * .12) * .5; G.pitch = .16; } else if (G.mode !== 'panel') {
    for (const k of ['cd', 'aimT', 'inv', 'shake']) G[k] = Math.max(0, G[k] - dt); G.kick = Math.max(0, (G.kick || 0) - dt * 7); G.safe += dt; if (G.mode === 'play' && G.hp < RULE.hearts && G.safe > RULE.healWait) { G.hp++; G.safe = RULE.healWait - RULE.healEach; Snd.play('heal'); UI.hud(); }
    for (const f of G.foes) foeStep(f, dt); for (const o of zone.ores) oreStep(o, dt); G.target = pickTarget(); mineStep(dt);
    if (G.rise > 0 && zone.id === 'vault') { G.rise = Math.min(1, G.rise + dt / 2.4); zone.gold.position.y = -4.5 * (1 - G.rise) ** 2; if (Math.random() < dt * 40) { const a = Math.random() * 7; FX.put(Math.cos(a) * 3, .5, -3 + Math.sin(a) * 3, 0, 5, 0, RB(Math.random() * 7 | 0), .7, 1.2, 1, 1); } if (G.rise >= 1) G.rise = 0; }
    for (const [a, fn] of [[G.shots, shotStep], [G.beams, beamStep], [G.drops, dropStep]]) for (let i = a.length - 1; i >= 0; i--) if (fn(a[i], dt)) { zone.scene.remove(a[i].m); a[i].m.traverse(o => { if (o.isSprite || a === G.beams || (a === G.shots && o.material !== MAT.soft)) o.material?.dispose(); }); a.splice(i, 1); }
    G.near = null; if (G.mode === 'play') { if (zone.id === 'field' && dist(G.p.x, G.p.z, -14.5, 2) < 4.5) G.near = { type: 'forge' }; if (zone.id === 'vault') { let b = 3.6; for (const T of TUBES) { const d = dist(T.x, T.z, G.p.x, G.p.z); if (d < b) { b = d; G.near = { type: 'tube', T }; } } } let bd = 3; for (const o of zone.ores) { const d = dist(o.x, o.z, G.p.x, G.p.z); if (o.left > 0 && d < bd) { bd = d; G.near = { type: 'ore', o }; } } if (IN.use && !G.mine && G.near?.type === 'ore' && !G.path) { G.mine = G.near.o; G.mineT = 0; } if (IN.fire || IN.keys.Space) fire(); }
    if (zone.smoke && Math.random() < dt * 5) FX.put(...zone.smoke, .3, 1.4, .2, 0xc8c4d4, 2.2, 2.6, -.1); if (zone.fall && Math.random() < dt * 14) FX.put(zone.fall[0], 0, zone.fall[2] + (Math.random() - .5) * 8, -2, 3, 0, 0xffffff, 1.6, 1, 3);
    if (G.mode === 'play' && !G.busy) for (const p of zone.portals) if (dist(p.x, p.z, G.p.x, G.p.z) < p.r + (unlocked(p.to) ? 0 : 1.2)) { if (!unlocked(p.to)) { if (!(G.told > G.t)) { G.told = G.t + 4; Snd.play('no'); UI.toast(AREAS[p.to].hint); if (G.path?.kind === p.to) { G.path = null; UI.auto(); } } continue; } const keep = G.path; warp(p.to, p.at, p.yaw, undefined, () => { if (keep && keep.kind !== p.to && keep.kind !== 'ore' && keep.kind !== 'foe') G.path = keep; else G.path = null; UI.auto(); }); }
  }
  heroStep(G.mode === 'panel' ? 0 : dt); camStep(dt); if (G.mode === 'title') hero.root.visible = true;
  const s = zone.sun; s.position.copy(G.p).add(zone.sunDir); s.target.position.copy(G.p); if (zone.sky) zone.sky.position.set(cam.position.x, 0, cam.position.z);
  FX.step(dt, cam, innerWidth, innerHeight); UI.step(dt);
}
const Q = { t: 0, n: 0, lv: 0, was: 0, stop: false }; // おもいときだけ がしつを さげる（さげても はやくならなければ もどす）
const quality = lv => { Q.lv = lv; renderer.setPixelRatio(Math.min(devicePixelRatio, [COARSE ? 1.6 : 2, 1.25, 1, 1][lv])); for (const k in zones) zones[k].sun.castShadow = lv < 3; };
let last = 0; function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (document.hidden) return; const dt = clamp(raw, .001, .05); step(dt); renderer.render(zone.scene, cam);
  if (raw < .2) { Q.t += raw; Q.n++; } if (Q.t > 2.5) { const fps = Q.n / Q.t; Q.t = Q.n = 0; if (Q.stop || G.t < 4) return; if (Q.lv && fps < Q.was * 1.1) { quality(Q.lv - 1); Q.stop = true; } else if (fps < 38 && Q.lv < 3) { Q.was = fps; quality(Q.lv + 1); } } }
function resize() { cam.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight, false); }

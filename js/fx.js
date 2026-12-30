// エフェクト（ひかりの つぶ・わっか・すうじ）
'use strict';
const FX = {
  N: 900, i: 0, rings: [], list: [],
  init() {
    const N = this.N, g = this.g = new T3.BufferGeometry(); this.p = new Float32Array(N * 3).fill(-999); this.c = new Float32Array(N * 3); this.k = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.l = new Float32Array(N * 4); // life,max,gravity,size
    g.setAttribute('position', new T3.BufferAttribute(this.p, 3)); g.setAttribute('col', new T3.BufferAttribute(this.c, 3)); g.setAttribute('kind', new T3.BufferAttribute(this.k, 3)); // size,alpha,star
    this.mat = new T3.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { h: { value: 500 } }, vertexShader: 'attribute vec3 col,kind;varying vec3 c;varying vec2 k;uniform float h;void main(){c=col;k=kind.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(kind.x*h/max(.5,-m.z),140.);}', fragmentShader: 'varying vec3 c;varying vec2 k;void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p),a;if(k.y>.5){float s=atan(p.y,p.x);float r=.62+.32*cos(s*5.+1.57);a=1.-smoothstep(r-.12,r,d);}else a=pow(max(0.,1.-d),1.4)*1.5;a=min(a,1.)*k.x;gl_FragColor=vec4(mix(c,vec3(1.),k.y>.5?.1:max(0.,.7-d*1.4))*a,a*(k.y>.5?1.:.45));}' });
    this.o = new T3.Points(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 5;
    for (let i = 0; i < 14; i++) { const m = new T3.Mesh(new T3.RingGeometry(.8, 1, 40), new T3.MeshBasicMaterial({ transparent: true, side: T3.DoubleSide, depthWrite: false })); m.visible = false; this.rings.push({ m, t: 9, d: 1, s: 1 }); }
    this.nums = [...Array(12)].map(() => { const b = document.createElement('b'); document.getElementById('nums').append(b); return { b, t: 9, p: V() }; });
  },
  move(scene) { scene.add(this.o); for (const r of this.rings) scene.add(r.m); },
  put(x, y, z, vx, vy, vz, color, size, life, grav = 0, star = 0) { const i = this.i = (this.i + 1) % this.N; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); _c.set(color).convertLinearToSRGB(); _c.toArray(this.c, i * 3); this.k.set([size, 1, star], i * 3); this.l.set([life, life, grav, size], i * 4); },
  burst(p, color, n, sp, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), q = sp * (.4 + Math.random() * .7); this.put(p.x, p.y, p.z, Math.cos(a) * s * q, u * q + (o.up || 0), Math.sin(a) * s * q, Array.isArray(color) ? color[i % color.length] : color, (o.size || .4) * (.6 + Math.random() * .8), (o.life || .6) * (.6 + Math.random() * .6), o.grav ?? 6, o.star || 0); } },
  ring(p, color, s, d = .45, flat = false) { const r = this.rings.find(r => r.t >= r.d) || this.rings[0]; r.t = 0; r.d = d; r.s = s; r.flat = flat; r.m.position.copy(p); r.m.material.color.set(color); if (flat) r.m.rotation.set(-PI / 2, 0, 0); r.m.visible = true; },
  num(p, t) { const n = this.nums.find(n => n.t > .8) || this.nums[0]; n.t = 0; n.p.copy(p); n.b.textContent = t; },
  step(dt, cam, w, h) {
    this.mat.uniforms.h.value = h * renderer.getPixelRatio() * .9; const { p, v, l, k } = this;
    for (let i = 0; i < this.N; i++) { const a = i * 4, b = i * 3; if (l[a] <= 0) continue; l[a] -= dt; if (l[a] <= 0) { p[b + 1] = -999; k[b + 1] = 0; continue; } v[b + 1] -= l[a + 2] * dt; p[b] += v[b] * dt; p[b + 1] += v[b + 1] * dt; p[b + 2] += v[b + 2] * dt; const f = l[a] / l[a + 1]; k[b + 1] = Math.min(1, f * 2.2); k[b] = l[a + 3] * (.45 + .55 * f); }
    for (const n of ['position', 'col', 'kind']) this.g.attributes[n].needsUpdate = true;
    for (const r of this.rings) { if (r.t >= r.d) continue; r.t += dt; const f = Math.min(1, r.t / r.d); r.m.scale.setScalar(r.s * (.15 + .85 * (1 - (1 - f) ** 3))); r.m.material.opacity = (1 - f) * .85; if (!r.flat) r.m.quaternion.copy(cam.quaternion); if (f >= 1) r.m.visible = false; }
    const q = V(); for (const n of this.nums) { if (n.t > .8) { n.b.style.opacity = 0; continue; } n.t += dt; q.copy(n.p); q.y += n.t * 1.6; q.project(cam); n.b.style.opacity = q.z < 1 ? Math.min(1, (0.8 - n.t) * 4) : 0; n.b.style.transform = `translate(${(q.x + 1) * w / 2}px,${(1 - q.y) * h / 2}px) translate(-50%,-50%) scale(${1 + Math.max(0, .15 - n.t) * 4})`; }
  },
};

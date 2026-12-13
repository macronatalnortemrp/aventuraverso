import * as THREE from 'three';
import { Batch, staticMaterial } from './batch';
import { Colliders } from './colliders';
import { Fx, Sparkles } from './fx';
import { plate } from './textures';
import { CANAA, CANAA_E, H, MOUND, TENTS, WHEAT, ellD } from './terrain';
import { Kit, WOOD_DARK, bush, fence, rock, tree } from './builders/props';
import { makeAnimal } from './builders/animals';
import { CANAA_PORTAL, CLOTHS, CLOTH_COLORS, COVA, DOTA, MAN_SPOT, MOUND_STEPS, PEN, SHEAF_CENTER, SHEAVES, STAND, WELL, ringSpot, roadD } from './canaaLayout';
import { Dota, buildDota } from './canaaDota';
import { MOBILE, uTime } from '../engine/gfx';
import { lerp, rnd, rr, setSeed, sm } from '../engine/math';

/*
 * Mundo 3, os Campos de Canaã (docs/MUNDO_3.md): morros verdes, as tendas de Jacó no meio, o campo de trigo
 * ao norte, o poço a leste, o curral dos irmãos a nordeste e o morro a oeste. Tudo de blocos, como o vale.
 */

export interface Canaa {
  group: THREE.Group;
  terrain: THREE.Mesh;
  portal: { x: number; y: number; z: number; sp: Sparkles };
  /** pano i no lugar dele (varal, poço, morro) */
  setCloth(i: number, on: boolean): void;
  /** o pano que a criança carrega (a cor muda conforme o pano) */
  carried: THREE.Group;
  carryColor(i: number): void;
  /** túnica no cavalete: quais cores já foram costuradas */
  setStand(colors: boolean[]): void;
  /** a túnica pronta saiu do cavalete (José está vestido com ela) */
  setStandEmpty(empty: boolean): void;
  /** molho i: 0 = solto no campo, 1 = em roda do molho de José */
  setSheaf(i: number, k: number): void;
  /** todos os molhos em roda se inclinam (0 a 1) */
  bow(k: number): void;
  /** brilho do molho de José */
  glow(k: number): void;
  /** o sonho das estrelas (Gn 37:9): o sol, a lua e onze estrelas aparecem e se inclinam (0 a 1) */
  setDream(k: number): void;
  /** Missão 2: Dotã, a cova e a caravana */
  dota: Dota;
  update(dt: number, t: number): void;
}

const GRASS = [0x86b55c, 0x9cc468];

function buildTerrain(parent: THREE.Object3D) {
  const X0 = CANAA.x - 76,
    X1 = CANAA.x + 76,
    Z0 = CANAA.z - 62,
    Z1 = CANAA.z + 62,
    dens = MOBILE ? 1.0 : 1.4,
    g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, Math.round((X1 - X0) * dens), Math.round((Z1 - Z0) * dens));
  g.rotateX(-Math.PI / 2);
  g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = g.attributes.position,
    cl = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    G1 = new THREE.Color(GRASS[0]),
    G2 = new THREE.Color(GRASS[1]),
    DIRT = new THREE.Color(0xcfae78),
    STRAW = new THREE.Color(0xd9b65a),
    ROCK = new THREE.Color(0xb3a58a),
    SAND = new THREE.Color(0xe3cc94);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = H(x, z);
    p.setY(i, y);
    const checker = (Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? 0.025 : -0.025;
    c.copy(G1).lerp(G2, Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.5 + 0.5).offsetHSL(0, 0, checker);
    const dt = Math.hypot(x - TENTS.x, z - TENTS.z);
    if (dt < TENTS.r + 2) c.lerp(DIRT, (1 - sm(TENTS.r - 3, TENTS.r + 2, dt)) * 0.75);
    const field = Math.max(Math.abs(x - WHEAT.x) - WHEAT.hx, Math.abs(z - WHEAT.z) - WHEAT.hz);
    if (field < 1) c.lerp(STRAW, (1 - sm(-1, 1, field)) * 0.85);
    // trilhas de terra: tendas ao portal, ao campo e ao poço
    const tr = Math.min(Math.abs(x - CANAA.x) + Math.max(0, z - CANAA.z - 44) + Math.max(0, CANAA.z + 18 - z) * 9, Math.abs(z - (TENTS.z + 2)) + Math.max(0, x - WELL.x) + Math.max(0, TENTS.x - x) * 9);
    if (tr < 1.6) c.lerp(DIRT, (1 - sm(0.8, 1.6, tr)) * 0.6);
    // beira do deserto a sudoeste (rumo ao Egito) e o caminho da caravana
    const desert = sm(8, 22, CANAA.x - x) * sm(12, 26, z - CANAA.z);
    if (desert > 0) c.lerp(SAND, desert * 0.8);
    const rd = roadD(x, z);
    if (rd < 2.2) c.lerp(DIRT, (1 - sm(1.2, 2.2, rd)) * 0.7);
    if (Math.hypot(x - DOTA.x, z - DOTA.z) < 6) c.lerp(DIRT, (1 - sm(3, 6, Math.hypot(x - DOTA.x, z - DOTA.z))) * 0.5);
    if (Math.hypot(x - COVA.x, z - COVA.z) < COVA.r + 0.3) c.lerp(new THREE.Color(0x6a5238), 0.8);
    if (Math.hypot(x - MOUND.x, z - MOUND.z) < MOUND.r + 1 && y > 1) c.lerp(ROCK, 0.7);
    if (y > 3 && ellD(x, z, CANAA_E) > -2) c.lerp(new THREE.Color(0x76a052), 0.5);
    cl.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildPortal(B: Batch, col: Colliders, fx: Fx, parent: THREE.Object3D) {
  const { x, z } = CANAA_PORTAL,
    y = H(x, z),
    g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = Math.PI;
  parent.add(g);
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * i) / 8;
    B.box(1, 1, 0.9, i % 2 ? 0xe9e1cf : 0xcfc4a8, x - Math.cos(a) * 2.4, y + 2.4 + Math.sin(a) * 2.4, z, { rz: -a, r: 0.12 });
  }
  for (const dx of [-2.4, 2.4]) {
    B.box(1.1, 2.4, 1, 0xe9e1cf, x + dx, y + 1.2, z, { r: 0.12 });
    col.solid(x + dx, z, 1.1, 1, y + 2.4);
  }
  B.box(6.4, 0.3, 2.6, 0xbdb6a6, x, y + 0.15, z, { r: 0.08 });
  const m = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uT: uTime, a: { value: new THREE.Color(0xc8322e) }, b: { value: new THREE.Color(0xffe9a0) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uT;uniform vec3 a,b;varying vec2 vU;
void main(){vec2 p=vU*2.-1.;float r=length(p);if(r>1.)discard;float an=atan(p.y,p.x);float s=sin(an*5.+r*10.-uT*3.)*.5+.5;
vec3 c=mix(a,b,s*(1.-r));c+=pow(1.-r,3.)*.7;float al=(1.-smoothstep(.85,1.,r))*(.55+.35*s);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 48), m);
  disc.position.y = 2.4;
  disc.scale.y = 1.18;
  g.add(disc);
  plate('Acampamento', 4.2, 0.62, '#172D49', '#ffe9b0', 0, 5.6, 0.47, 0, { parent: g, border: '#D7A64D' });
  const sp = fx.sparkles(x, y + 2.4, z, 0xfff1b0, 40, 2.2);
  return { x, y, z, sp };
}

/** um molho de trigo atado: feixe de hastes douradas com a amarra no meio (pivô no chão, para se inclinar) */
function sheaf(big = false) {
  const g = new THREE.Group(),
    B = new Batch(),
    s = big ? 1.35 : 1;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    B.box(0.16 * s, 1.5 * s, 0.16 * s, 0xe0bd5a, Math.cos(a) * 0.18 * s, 0.75 * s, Math.sin(a) * 0.18 * s, { rz: Math.cos(a) * 0.08, rx: -Math.sin(a) * 0.08 });
    B.box(0.22 * s, 0.34 * s, 0.22 * s, 0xc99a3a, Math.cos(a) * 0.24 * s, 1.62 * s, Math.sin(a) * 0.24 * s, { r: 0.06, rz: Math.cos(a) * 0.3, rx: -Math.sin(a) * 0.3 });
  }
  B.box(0.62 * s, 0.14 * s, 0.62 * s, 0x8a6238, 0, 0.8 * s, 0, { r: 0.05 });
  const mesh = B.mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0xffd27a, emissiveIntensity: 0 }));
  mesh.castShadow = true;
  return { g, mesh };
}

/** túnica no cavalete: túnica branca com faixas que aparecem por cor (vermelho, azul, dourado) */
function standTunic() {
  const g = new THREE.Group();
  const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.12), M(0xf6f1e4));
  base.position.y = 1.55;
  g.add(base);
  const sleeves = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.42, 0.12), M(0xf6f1e4));
  sleeves.position.y = 2.25;
  g.add(sleeves);
  const layers: THREE.Group[] = [0, 1, 2].map(() => {
    const l = new THREE.Group();
    l.visible = false;
    g.add(l);
    return l;
  });
  // vermelho e azul em listras verticais; o dourado vira os filetes entre elas e as bordas
  const xs = [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6];
  xs.forEach((x, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.86, 0.04), M(CLOTH_COLORS[i % 2]));
    m.position.set(x, 1.55, 0.08);
    layers[i % 2].add(m);
  });
  for (const s of [-1, 1]) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.05), M(CLOTH_COLORS[0]));
    sl.position.set(s * 1.0, 2.25, 0.08);
    layers[0].add(sl);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.06), M(CLOTH_COLORS[1]));
    cuff.position.set(s * 1.2, 2.25, 0.09);
    layers[1].add(cuff);
  }
  for (const x of [-0.48, -0.24, 0, 0.24, 0.48]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.86, 0.05), M(CLOTH_COLORS[2]));
    f.position.set(x, 1.55, 0.1);
    layers[2].add(f);
  }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 0.06), M(CLOTH_COLORS[2]));
  belt.position.set(0, 2.47, 0.1);
  layers[2].add(belt);
  return { g, layers };
}

/** pano dobrado (o que fica no lugar e o que a criança leva acima da cabeça) */
function folded(color: number) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.8), m);
    b.position.y = 0.08 + k * 0.15;
    b.rotation.y = k * 0.06;
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

export function buildCanaa(scene: THREE.Scene, fx: Fx, col: Colliders): Canaa {
  setSeed(3737);
  const group = new THREE.Group();
  group.name = 'canaa';
  scene.add(group);
  const B = new Batch(),
    GLOW = new Batch(),
    kit: Kit = { B, GLOW, col },
    animated: ((dt: number, t: number) => void)[] = [];
  const terrain = buildTerrain(group);

  /* ---------- tendas de Jacó: tendas de pano listrado em roda, fogueira e cântaros ---------- */
  const tents: [number, number, number, number][] = [
    [TENTS.x + 5, TENTS.z - 1, 0xd9c7a0, 0x8a3b2a],
    [TENTS.x - 8, TENTS.z - 1, 0xcdb48a, 0x3f6aa0],
    [TENTS.x - 2, TENTS.z - 8, 0xe2cfa6, 0x5f7f3c],
    [TENTS.x + 10, TENTS.z - 7, 0xd4bd92, 0x7a5232],
    [TENTS.x - 11, TENTS.z + 7, 0xd9c7a0, 0x6a3fa0],
  ];
  for (const [tx, tz, c, band] of tents) {
    const y = H(tx, tz);
    B.box(5.2, 0.25, 4.6, 0x8a6238, tx, y + 0.12, tz);
    for (const s of [-1, 1]) {
      B.box(5.4, 0.25, 3.1, c, tx, y + 1.75, tz + s * 1.08, { rx: s * 0.95, r: 0.04 });
      B.box(5.42, 0.26, 0.4, band, tx, y + 1.0 + 0.02, tz + s * 1.78, { rx: s * 0.95 });
    }
    for (const dx of [-2.5, 2.5]) B.box(0.2, 3.3, 0.2, WOOD_DARK, tx + dx, y + 1.65, tz);
    B.box(0.9, 1.4, 0.06, 0x3a2a1c, tx, y + 0.7, tz + 2.2); // entrada escura
    col.solid(tx, tz, 5.2, 4.4, y + 2.9);
  }
  {
    const fx0 = TENTS.x + 1,
      fz0 = TENTS.z + 1,
      y = H(fx0, fz0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      B.box(0.5, 0.35, 0.5, 0x9a958a, fx0 + Math.cos(a) * 0.9, y + 0.17, fz0 + Math.sin(a) * 0.9, { r: 0.12 });
    }
    for (let i = 0; i < 3; i++) B.box(1.2, 0.22, 0.22, 0x6b4426, fx0, y + 0.25, fz0, { ry: (i * Math.PI) / 3 });
    GLOW.box(0.5, 0.5, 0.5, 0xff9a3a, fx0, y + 0.55, fz0);
    GLOW.box(0.3, 0.45, 0.3, 0xffd27a, fx0, y + 0.85, fz0);
    col.circle(fx0, fz0, 1.1, y + 0.4);
    for (const [dx, dz] of [[3, 3], [3.6, 2.4], [-5, 4]]) B.box(0.55, 0.8, 0.55, 0xc27a4a, TENTS.x + dx, H(TENTS.x + dx, TENTS.z + dz) + 0.4, TENTS.z + dz, { r: 0.2 });
  }
  // varal entre duas estacas (o pano vermelho fica pendurado nele)
  {
    const [c0] = CLOTHS,
      y = H(c0.x, c0.z);
    for (const dx of [-2.4, 2.4]) B.box(0.18, 2.6, 0.18, WOOD_DARK, c0.x + dx, y + 1.3, c0.z);
    B.box(4.8, 0.05, 0.05, 0xe8dcc0, c0.x, y + 2.45, c0.z);
    for (const [dx, cc] of [[-1.6, 0xf1e6cc], [1.6, 0xd9c27a]] as const) B.box(0.9, 1.1, 0.06, cc, c0.x + dx, y + 1.9, c0.z);
  }
  // os panos: vermelho no varal, azul na borda do poço e dourado no alto do morro
  const cloths = CLOTHS.map((s, i) => {
    let o: THREE.Object3D;
    if (i === 0) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.06), new THREE.MeshStandardMaterial({ color: CLOTH_COLORS[0], roughness: 0.75 }));
      m.position.set(s.x, H(s.x, s.z) + 1.8, s.z);
      m.castShadow = true;
      o = m;
    } else {
      o = folded(CLOTH_COLORS[i]);
      o.position.set(s.x, H(s.x, s.z) + (i === 1 ? 0.95 : 0), s.z);
    }
    group.add(o);
    return o;
  });
  const carried = folded(CLOTH_COLORS[0]);
  carried.children.forEach((c) => (c.position.y += 0.4));
  carried.visible = false;
  group.add(carried);

  // cavalete da túnica, ao lado de Jacó
  const stand = standTunic();
  {
    const y = H(STAND.x, STAND.z);
    stand.g.position.set(STAND.x, y, STAND.z);
    stand.g.rotation.y = 0;
    group.add(stand.g);
    for (const dx of [-1.4, 1.4]) B.box(0.18, 2.9, 0.18, WOOD_DARK, STAND.x + dx, y + 1.45, STAND.z - 0.2);
    B.box(3.1, 0.18, 0.18, WOOD_DARK, STAND.x, y + 2.86, STAND.z - 0.2);
    col.solid(STAND.x, STAND.z - 0.2, 3, 0.5, y + 2.9);
  }

  /* ---------- poço: anel de pedra, telhadinho e balde ---------- */
  {
    const y = H(WELL.x, WELL.z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      B.box(0.8, 0.9, 0.5, i % 2 ? 0xa9a59a : 0xb8b3a6, WELL.x + Math.cos(a) * 1.5, y + 0.45, WELL.z + Math.sin(a) * 1.5, { ry: -a, r: 0.1 });
    }
    B.box(2.4, 0.05, 2.4, 0x2a5f96, WELL.x, y + 0.6, WELL.z);
    for (const dx of [-1.6, 1.6]) B.box(0.2, 2.6, 0.2, WOOD_DARK, WELL.x + dx, y + 1.3, WELL.z);
    B.box(3.6, 0.2, 0.2, WOOD_DARK, WELL.x, y + 2.5, WELL.z);
    B.box(0.5, 0.5, 0.5, 0x8a6238, WELL.x, y + 1.6, WELL.z, { r: 0.1 });
    col.circle(WELL.x, WELL.z, 1.9, y + 0.9);
  }

  /* ---------- morro a oeste: paredão (só se sobe pelas pedras-degrau) ---------- */
  col.circle(MOUND.x, MOUND.z, MOUND.r - 0.4, MOUND.h);
  for (const s of MOUND_STEPS) {
    const gy = H(s.x, s.z);
    B.box(2.1, s.top - gy, 2.1, 0xb3a58a, s.x, (s.top + gy) / 2, s.z, { r: 0.18, j: 0.1 });
    col.solid(s.x, s.z, 2.1, 2.1, s.top);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3,
      x = MOUND.x + Math.cos(a) * (MOUND.r - 1),
      z = MOUND.z + Math.sin(a) * (MOUND.r - 1);
    if (Math.cos(a) > 0.4 && Math.sin(a) > 0.2) continue; // passagem das pedras-degrau
    rock(kit, x, z, rr(0.7, 1.1));
  }

  /* ---------- campo de trigo: tufos dourados em fileiras, o molho de José no meio ---------- */
  for (let x = WHEAT.x - WHEAT.hx + 1; x <= WHEAT.x + WHEAT.hx - 1; x += MOBILE ? 2.4 : 1.8)
    for (let z = WHEAT.z - WHEAT.hz + 1; z <= WHEAT.z + WHEAT.hz - 1; z += MOBILE ? 2.4 : 1.8) {
      const px = x + rr(-0.4, 0.4),
        pz = z + rr(-0.4, 0.4);
      if (Math.hypot(px - SHEAF_CENTER.x, pz - SHEAF_CENTER.z) < 5.5) continue;
      if (SHEAVES.some((s) => Math.hypot(px - s.x, pz - s.z) < 1.8)) continue;
      const h = rr(0.6, 1.0);
      B.box(0.5, h, 0.5, rnd() < 0.5 ? 0xe2c063 : 0xd6ad4c, px, H(px, pz) + h / 2, pz, { r: 0.08 });
      B.box(0.34, 0.3, 0.34, 0xc99a3a, px, H(px, pz) + h + 0.1, pz, { r: 0.08 });
    }
  const center = sheaf(true);
  center.g.position.set(SHEAF_CENTER.x, H(SHEAF_CENTER.x, SHEAF_CENTER.z), SHEAF_CENTER.z);
  group.add(center.g);
  const loose = SHEAVES.map((s) => {
    const o = sheaf();
    o.g.position.set(s.x, H(s.x, s.z), s.z);
    o.g.rotation.z = 0.5; // solto, caído de lado
    group.add(o.g);
    return { ...o, from: s, k: 0 };
  });
  plate('Campo de trigo', 3.2, 0.6, '#7a5232', '#ffe9b0', WHEAT.x + 4, 1.6, WHEAT.z + WHEAT.hz + 1.5, 0, { parent: group, border: '#D7A64D' });
  B.box(0.16, 1.4, 0.16, WOOD_DARK, WHEAT.x + 4, 0.7, WHEAT.z + WHEAT.hz + 1.4);

  /* ---------- curral dos irmãos e ovelhas ---------- */
  fence(kit, PEN.x, PEN.z - 5, 0, 10);
  fence(kit, PEN.x, PEN.z + 5, 0, 10);
  fence(kit, PEN.x - 5, PEN.z, Math.PI / 2, 10);
  for (const [x, z, w, d] of [[PEN.x, PEN.z - 5, 10, 0.4], [PEN.x, PEN.z + 5, 10, 0.4], [PEN.x - 5, PEN.z, 0.4, 10]] as const) col.solid(x, z, w, d, H(x, z) + 1.3);
  for (let i = 0; i < 9; i++) {
    const a = makeAnimal('sheep', 0.9),
      x = PEN.x + rr(-3.5, 9),
      z = PEN.z + rr(-3.8, 3.8);
    a.root.position.set(x, H(x, z), z);
    a.root.rotation.y = rr(0, Math.PI * 2);
    group.add(a.root);
    const ph = rnd() * 9;
    animated.push((_dt, t) => {
      a.head.rotation.x = 0.25 + Math.sin(t * 1.2 + ph) * 0.25; // pastando
    });
  }

  /* ---------- oliveiras, arbustos e pedras ---------- */
  const busy = (x: number, z: number) =>
    Math.hypot(x - TENTS.x, z - TENTS.z) < TENTS.r + 3 ||
    (Math.abs(x - WHEAT.x) < WHEAT.hx + 4 && Math.abs(z - WHEAT.z) < WHEAT.hz + 4) ||
    Math.hypot(x - MOUND.x, z - MOUND.z) < MOUND.r + 6 ||
    Math.hypot(x - WELL.x, z - WELL.z) < 6 ||
    (Math.abs(x - PEN.x - 2) < 16 && Math.abs(z - PEN.z) < 13) ||
    Math.abs(x - CANAA.x) < 4 ||
    Math.hypot(x - CANAA_PORTAL.x, z - CANAA_PORTAL.z) < 8 ||
    roadD(x, z) < 4.5 ||
    Math.hypot(x - DOTA.x, z - DOTA.z) < 8 ||
    Math.hypot(x - COVA.x, z - COVA.z) < 5 ||
    Math.hypot(x - MAN_SPOT.x, z - MAN_SPOT.z) < 3 ||
    (x < CANAA.x - 14 && z > CANAA.z + 18); // o deserto fica limpo (só palmeiras)
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const x = CANAA.x + rr(-66, 66),
      z = CANAA.z + rr(-52, 52);
    const e = ellD(x, z, CANAA_E);
    if (e > -3 || e < -40 || busy(x, z)) continue;
    tree(kit, x, z, rr(0.8, 1.15), rnd() < 0.3 ? 'fruit' : 'round');
    n++;
  }
  for (let i = 0, n = 0; i < 300 && n < 40; i++) {
    const x = CANAA.x + rr(-64, 64),
      z = CANAA.z + rr(-50, 50);
    if (ellD(x, z, CANAA_E) > -3 || busy(x, z)) continue;
    if (rnd() < 0.7) bush(kit, x, z, rr(0.8, 1.2));
    else rock(kit, x, z, rr(0.6, 1), false);
    n++;
  }
  // morros de fundo, fora da área de jogo
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2,
      x = CANAA.x + Math.cos(a) * (CANAA_E.rx + 10),
      z = CANAA.z + Math.sin(a) * (CANAA_E.rz + 10);
    tree(kit, x, z, rr(1.2, 1.6), 'round');
  }

  /* ---------- o sonho das estrelas (Gn 37:9): sol, lua e onze estrelas sobre as tendas ---------- */
  const dream = new THREE.Group();
  dream.position.set(TENTS.x, 0, TENTS.z - 12);
  dream.visible = false;
  group.add(dream);
  const sky: { o: THREE.Object3D; a: number; r: number }[] = [];
  {
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd04a, fog: false }));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf2f0e0, fog: false }));
    sky.push({ o: sun, a: -0.5, r: 9 }, { o: moon, a: 0.5, r: 9 });
    const starG = new THREE.OctahedronGeometry(0.7, 0),
      starM = new THREE.MeshBasicMaterial({ color: 0xfff1b0, fog: false });
    for (let i = 0; i < 11; i++) sky.push({ o: new THREE.Mesh(starG, starM), a: -1.2 + (i / 10) * 2.4, r: 13 });
    for (const s of sky) dream.add(s.o);
  }

  const dota = buildDota(group, kit, col);
  const portal = buildPortal(B, col, fx, group);
  B.mesh(group, staticMaterial());
  GLOW.mesh(group, new THREE.MeshBasicMaterial({ vertexColors: true }), false);

  let bowK = 0;
  const placeSheaf = (o: (typeof loose)[number], i: number) => {
    const k = o.k,
      e = k * k * (3 - 2 * k),
      to = ringSpot(i),
      x = lerp(o.from.x, to.x, e),
      z = lerp(o.from.z, to.z, e);
    o.g.position.set(x, H(x, z) + Math.sin(k * Math.PI) * 2.2, z);
    o.g.rotation.set(0, lerp(0, to.ry ?? 0, e), lerp(0.5, 0, Math.min(1, k * 2)));
    if (k >= 1) o.g.rotation.x = bowK * 0.55; // inclina para o molho de José
  };
  return {
    group,
    terrain,
    portal,
    carried,
    dota,
    setCloth(i, on) {
      if (cloths[i]) cloths[i].visible = on;
    },
    carryColor(i) {
      const m = (carried.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.color.setHex(CLOTH_COLORS[i]);
    },
    setStand(colors) {
      stand.layers.forEach((l, i) => (l.visible = !!colors[i]));
    },
    setStandEmpty(empty) {
      stand.g.visible = !empty;
    },
    setSheaf(i, k) {
      const o = loose[i];
      if (!o) return;
      o.k = k;
      placeSheaf(o, i);
    },
    bow(k) {
      bowK = k;
      loose.forEach((o, i) => o.k >= 1 && placeSheaf(o, i));
    },
    glow(k) {
      (center.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = k * 0.7;
    },
    setDream(k) {
      dream.visible = k > 0;
      sky.forEach((s, i) => {
        const e = sm(i * 0.03, 0.5 + i * 0.03, k),
          bowA = sm(0.6, 1, k) * 0.25; // no fim, tudo desce um pouco, como quem se inclina
        const a = s.a,
          r = s.r;
        s.o.position.set(Math.sin(a) * r, 5 + Math.cos(a) * 4.5 - bowA * 10 - (1 - e) * 3, -Math.cos(a) * 3);
        s.o.scale.setScalar(Math.max(0.001, e));
      });
    },
    update(dt, t) {
      for (const f of animated) f(dt, t);
      dota.update(dt, t);
      if (dream.visible) dream.children.forEach((o, i) => (o.rotation.y = t * (i > 1 ? 1.5 : 0.3)));
    },
  };
}


import * as THREE from 'three';
import { Batch, staticMaterial } from './batch';
import { Colliders } from './colliders';
import { Fx, Sparkles } from './fx';
import { plate } from './textures';
import { H, LEDGE, VALE, VALE_E, WY, creekZ, ellD } from './terrain';
import { Kit, WOOD, WOOD_DARK, bush, rock, tree } from './builders/props';
import { ARK, ARK_ROWS, BUCKET, COVADO, CREEK_STONES, DOOR, DOOR_PICK, HOME, LEDGE_STEPS, PITCH_SEGS, ROOF_EAVE, SCAFFOLD, STACKS, STAKES, VALE_PORTAL, hullTop } from './valeLayout';
import { MOBILE, uTime } from '../engine/gfx';
import { rnd, rr, setSeed, sm } from '../engine/math';

/*
 * Mundo 2, o Vale da Arca (docs/MUNDO_2.md): campo aberto com a obra da arca no meio, bosque a oeste,
 * riacho raso ao norte, pedreira a leste e a casa da família a sudeste. Tudo de blocos, como o acampamento.
 */

export interface Vale {
  /** tudo o que é do vale (some quando a criança está no acampamento) */
  group: THREE.Group;
  terrain: THREE.Mesh;
  /** outros chãos que o toque na tela alcança (o interior da arca, na Missão 4) */
  tap: THREE.Object3D[];
  water: THREE.Mesh;
  portal: { x: number; y: number; z: number; sp: Sparkles };
  /** fileiras de tábuas do casco (0 a ARK_ROWS), sem animação */
  setRows(n: number): void;
  /** fileira i subindo (0 = escondida, 1 = no lugar) */
  growRow(i: number, k: number): void;
  /** brilho dourado do casco (a Voz) */
  glow(k: number): void;
  /** pilha de tábuas i: cheia ou vazia */
  setStack(i: number, full: boolean): void;
  /** tábua que a criança carrega acima da cabeça */
  plank: THREE.Group;
  /* Missão 2 */
  /** faixa i do lado sul coberta de betume (0 a 1, de baixo para cima) */
  pitchSeg(i: number, k: number): void;
  /** o casco todo betumado (0 a 1: a madeira escurece e as faixas somem) */
  setPitch(k: number): void;
  /** porta no lado da arca (0 = sem porta, 1 = no lugar) */
  setDoor(k: number): void;
  /** porta aberta, deitada no chão como rampa (0 = fechada, 1 = aberta) */
  setRamp(k: number): void;
  /** porta pronta esperando na oficina */
  setDoorPile(on: boolean): void;
  /** telhado com a janela de um côvado (0 = sem, 1 = no lugar) */
  setRoof(k: number): void;
  /** o que a criança carrega: o balde de betume, a porta e as comidas (feno, frutas, pão) */
  bucket: THREE.Group;
  door: THREE.Group;
  food: THREE.Group[];
  update(dt: number, t: number): void;
}

const GRASS = [0x7fae58, 0x94bd62];

function buildTerrain(parent: THREE.Object3D) {
  const X0 = VALE.x - 80,
    X1 = VALE.x + 80,
    Z0 = VALE.z - 64,
    Z1 = VALE.z + 64,
    dens = MOBILE ? 1.0 : 1.4,
    g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, Math.round((X1 - X0) * dens), Math.round((Z1 - Z0) * dens));
  g.rotateX(-Math.PI / 2);
  g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = g.attributes.position,
    cl = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    G1 = new THREE.Color(GRASS[0]),
    G2 = new THREE.Color(GRASS[1]),
    DIRT = new THREE.Color(0xc9a46c),
    SAND = new THREE.Color(0xe6d29a),
    BED = new THREE.Color(0x8f9a86),
    ROCK = new THREE.Color(0xa39d90);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = H(x, z);
    p.setY(i, y);
    const checker = (Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? 0.025 : -0.025;
    c.copy(G1).lerp(G2, Math.sin(x * 0.8) * Math.cos(z * 0.7) * 0.5 + 0.5).offsetHSL(0, 0, checker);
    // pátio da obra: terra batida com serragem
    const yard = Math.max(Math.abs(x - ARK.x) - ARK.len / 2 - 6, Math.abs(z - ARK.z) - ARK.wid / 2 - 5);
    if (yard < 3) c.lerp(DIRT, (1 - sm(-1, 3, yard)) * 0.8);
    const dc = Math.abs(z - creekZ(x));
    if (dc < 5) c.lerp(SAND, (1 - sm(3, 5, dc)) * 0.8);
    if (y < WY) c.lerp(BED, 0.7);
    if (Math.hypot(x - LEDGE.x, z - LEDGE.z) < LEDGE.r + 1 && y > 1) c.lerp(ROCK, 0.75);
    if (y > 3 && ellD(x, z, VALE_E) > -2) c.lerp(new THREE.Color(0x6f9a52), 0.5);
    cl.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** água do riacho: faixa clara e rasa que acompanha o leito */
function buildCreek(parent: THREE.Object3D) {
  const X0 = VALE.x - 76,
    X1 = VALE.x + 40,
    n = 90,
    pos: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = X0 + ((X1 - X0) * i) / n,
      z = creekZ(x);
    pos.push(x, WY, z - 3.4, x, WY, z + 3.4);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6fd0e0, transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 2;
  parent.add(m);
  return m;
}

/** portal de volta ao acampamento (o mesmo desenho dos portais do acampamento) */
function buildPortal(B: Batch, col: Colliders, fx: Fx, parent: THREE.Object3D) {
  const { x, z } = VALE_PORTAL,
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
    uniforms: { uT: uTime, a: { value: new THREE.Color(0x9fe08a) }, b: { value: new THREE.Color(0xfff1a8) } },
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

/** uma fileira de tábuas em volta do casco, entre as alturas y0 e y1 (malha própria, para subir quando entregue) */
function hullRow(y0: number, y1: number) {
  const B = new Batch(),
    L = ARK.len,
    W = ARK.wid,
    h = y1 - y0,
    planks = Math.max(1, Math.round(h / 0.75));
  for (let k = 0; k < planks; k++) {
    const yy = y0 + (h * (k + 0.5)) / planks,
      ph = h / planks - 0.05,
      c = k % 2 ? 0xa8743f : 0xb98549;
    for (const s of [-1, 1]) B.box(L - 6, ph, 0.5, c, 0, yy, (s * W) / 2, { r: 0.05, j: 0.08 });
    // proa e popa em degraus, para o casco afinar nas pontas
    for (const e of [-1, 1]) {
      B.box(0.5, ph, W - 4, c, (e * L) / 2, yy, 0, { r: 0.05, j: 0.08 });
      for (const s of [-1, 1]) B.box(3.6, ph, 0.5, c, e * (L / 2 - 1.6), yy, s * (W / 2 - 1.2), { ry: s * e * 0.62, r: 0.05 });
    }
  }
  const g = new THREE.Group();
  g.position.set(ARK.x, 0, ARK.z);
  const mesh = B.mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xffd27a, emissiveIntensity: 0 }));
  return { g, mesh };
}

export function buildVale(scene: THREE.Scene, fx: Fx, col: Colliders): Vale {
  setSeed(2026);
  const group = new THREE.Group();
  group.name = 'vale';
  scene.add(group);
  const B = new Batch(),
    GLOW = new Batch(),
    kit: Kit = { B, GLOW, col },
    animated: ((dt: number, t: number) => void)[] = [];
  const terrain = buildTerrain(group),
    water = buildCreek(group);

  /* ---------- a arca: quilha, costelas e fileiras de tábuas ---------- */
  const ax = ARK.x,
    az = ARK.z,
    L = ARK.len,
    W = ARK.wid;
  B.box(L - 2, 0.8, W - 3, 0x7a5232, ax, 0.4, az, { r: 0.08 }); // fundo (quilha)
  for (const s of [-1, 1]) B.box(L, 0.4, 0.6, 0x6b4426, ax, 0.6, az + (s * W) / 2, { r: 0.05 });
  // costelas: vigas em pé dos dois lados, mostrando o tamanho que a arca vai ter
  for (let i = 0; i <= 14; i++) {
    const x = ax - L / 2 + 3 + ((L - 6) * i) / 14;
    for (const s of [-1, 1]) B.box(0.5, ARK.hgt + 0.6, 0.5, 0x6b4426, x, (ARK.hgt + 0.6) / 2, az + s * (W / 2 + 0.3), { r: 0.05 });
    B.box(0.4, 0.4, W + 1, 0x6b4426, x, ARK.hgt + 0.6, az, { r: 0.05 });
  }
  // proa e popa: vigas mais altas
  for (const e of [-1, 1]) B.box(0.7, ARK.hgt + 2, 0.7, 0x5e3d22, ax + (e * L) / 2, (ARK.hgt + 2) / 2, az, { r: 0.08 });
  // o casco é um bloco só: a criança anda em volta (e em cima da quilha antes das tábuas)
  const hull = { x0: ax - L / 2 - 0.3, x1: ax + L / 2 + 0.3, z0: az - W / 2 - 0.4, z1: az + W / 2 + 0.4, top: hullTop(0) };
  col.boxes.push(hull);
  const rows = Array.from({ length: ARK_ROWS }, (_, i) => hullRow(hullTop(i), hullTop(i + 1)));
  for (const r of rows) {
    r.g.visible = false;
    group.add(r.g);
  }
  plate('A Arca', 2.4, 0.6, '#5e3d22', '#ffe9b0', ax + 10, 1.6, az + W / 2 + 3.2, 0, { parent: group, border: '#D7A64D' });
  B.box(0.16, 1.4, 0.16, WOOD_DARK, ax + 10, 0.7, az + W / 2 + 3.1);

  /* ---------- oficina: cavaletes, toras e serragem no pátio ---------- */
  for (const [x, z] of [[ax - 10, az + W / 2 + 5], [ax + 16, az + W / 2 + 6], [ax - 28, az - W / 2 - 5]]) {
    for (const s of [-1, 1]) B.box(0.18, 1, 1.2, WOOD_DARK, x + s * 0.8, 0.5, z, { r: 0.04 });
    B.box(2.4, 0.3, 0.5, 0xc8955a, x, 1.1, z, { r: 0.05 });
    col.solid(x, z, 2.2, 1.2, 1.2);
  }
  for (const [x, z] of [[ax + 24, az + W / 2 + 7], [ax - 34, az + W / 2 + 6]]) {
    for (let k = 0; k < 3; k++) B.box(4.6, 0.7, 0.7, 0x8a6238, x, 0.35 + k * 0.62, z + (k - 1) * 0.66, { rx: Math.PI / 4, r: 0.3 });
    col.solid(x, z, 4.6, 2.2, 2);
  }

  /* ---------- andaime da altura (na proa) ---------- */
  SCAFFOLD.forEach((s, i) => {
    B.box(1.9, 0.3, 1.9, 0xc8955a, s.x, s.top - 0.15, s.z, { r: 0.05 });
    for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) B.box(0.2, s.top - 0.3, 0.2, WOOD_DARK, s.x + dx, (s.top - 0.3) / 2, s.z + dz);
    col.solid(s.x, s.z, 1.9, 1.9, s.top);
    if (i === SCAFFOLD.length - 1) {
      B.box(0.12, 2, 0.12, WOOD_DARK, s.x + 0.7, s.top + 1, s.z - 0.7);
      B.box(0.9, 0.6, 0.05, 0xd94c3c, s.x + 1.15, s.top + 1.7, s.z - 0.7);
    }
  });

  /* ---------- pilhas de tábuas ---------- */
  const piles = STACKS.map((sp, i) => {
    const y = H(sp.x, sp.z),
      PB = new Batch();
    for (let k = 0; k < 4; k++) PB.box(3.2, 0.24, 0.6, k % 2 ? 0xb98549 : 0xa8743f, 0, 0.14 + k * 0.26, (k % 2 ? 0.2 : -0.2) + (i - 1) * 0.05, { r: 0.04, ry: k * 0.08 });
    const g = new THREE.Group();
    g.position.set(sp.x, y, sp.z);
    PB.mesh(g, staticMaterial());
    group.add(g);
    B.box(0.3, 0.4, 0.8, WOOD_DARK, sp.x - 1.2, y + 0.2, sp.z, { r: 0.05 });
    B.box(0.3, 0.4, 0.8, WOOD_DARK, sp.x + 1.2, y + 0.2, sp.z, { r: 0.05 });
    return g;
  });
  // a tábua que a criança carrega
  const plank = new THREE.Group();
  {
    const m = new THREE.MeshStandardMaterial({ color: 0xb98549, roughness: 0.8 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.5), m);
    b.castShadow = true;
    b.position.y = 0.45; // acima da cabeça, sem atravessar o cabelo
    plank.add(b);
    const l = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: 0x8a6238 }));
    l.position.y = 0.56;
    plank.add(l);
    plank.visible = false;
    group.add(plank);
  }

  /* ---------- pedreira: paredão (só se sobe pelas pedras-degrau), pedras para subir e blocos no alto ---------- */
  col.circle(LEDGE.x, LEDGE.z, LEDGE.r - 0.4, LEDGE.h);
  for (const s of LEDGE_STEPS) {
    const gy = H(s.x, s.z);
    B.box(2.1, s.top - gy, 2.1, 0xa9a59a, s.x, (s.top + gy) / 2, s.z, { r: 0.18, j: 0.1 });
    col.solid(s.x, s.z, 2.1, 2.1, s.top);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4,
      x = LEDGE.x + Math.cos(a) * (LEDGE.r - 1),
      z = LEDGE.z + Math.sin(a) * (LEDGE.r - 1);
    if (Math.cos(a) < -0.4 && Math.sin(a) > 0.2) continue; // passagem das pedras-degrau
    rock(kit, x, z, rr(0.8, 1.3));
  }

  /* ---------- riacho: pedras para atravessar e juncos ---------- */
  for (const s of CREEK_STONES) {
    B.box(1.5, 0.9, 1.3, 0xb3ada0, s.x, -0.55, s.z, { r: 0.25, j: 0.1 });
    col.solid(s.x, s.z, 1.4, 1.2, -0.12);
  }
  for (let i = 0; i < 40; i++) {
    const x = VALE.x + rr(-74, 38),
      z = creekZ(x) + (rnd() < 0.5 ? -1 : 1) * rr(2.6, 3.6);
    if (Math.abs(x - (VALE.x - 14)) < 4) continue;
    for (let k = 0; k < 3; k++) B.box(0.1, rr(0.8, 1.4), 0.1, 0x5f8a3c, x + rr(-0.3, 0.3), H(x, z) + 0.5, z + rr(-0.3, 0.3));
  }

  /* ---------- casa da família: tendas, forno de barro e mesa ---------- */
  {
    const { x, z } = HOME;
    for (const [dx, dz, c] of [[-5, -2, 0xd9c7a0], [4, -3, 0xcdb48a]] as const) {
      const tx = x + dx,
        tz = z + dz,
        y = H(tx, tz);
      B.box(5, 0.3, 4.4, 0x8a6238, tx, y + 0.15, tz);
      for (const s of [-1, 1]) B.box(5.2, 0.25, 3, c, tx, y + 1.7, tz + s * 1.05, { rx: s * 0.95, r: 0.04 });
      B.box(0.2, 3.2, 0.2, WOOD_DARK, tx - 2.4, y + 1.6, tz);
      B.box(0.2, 3.2, 0.2, WOOD_DARK, tx + 2.4, y + 1.6, tz);
      col.solid(tx, tz, 5, 4.2, y + 2.8);
    }
    const oy = H(x, z + 3);
    B.box(1.8, 1.3, 1.8, 0xc27a4a, x, oy + 0.65, z + 3, { r: 0.45 });
    GLOW.box(0.6, 0.4, 0.1, 0xff9a3a, x, oy + 0.5, z + 3.9);
    col.solid(x, z + 3, 1.8, 1.8, oy + 1.3);
    const ty = H(x + 1, z - 7);
    B.box(3, 0.2, 1.4, WOOD, x + 1, ty + 0.9, z - 7, { r: 0.04 });
    for (const [dx, dz] of [[-1.3, -0.5], [1.3, -0.5], [-1.3, 0.5], [1.3, 0.5]]) B.box(0.15, 0.9, 0.15, WOOD_DARK, x + 1 + dx, ty + 0.45, z - 7 + dz);
    for (let i = 0; i < 4; i++) B.box(0.3, 0.3, 0.3, [0xd9534f, 0xf2b134, 0x8fbf4a, 0xc27a4a][i], x + 0.1 + i * 0.6, ty + 1.15, z - 7, { r: 0.1 });
    col.solid(x + 1, z - 7, 3, 1.4, ty + 1);
  }

  /* ---------- bosque, árvores soltas, arbustos e flores ---------- */
  const free = (x: number, z: number) =>
    Math.abs(x - ARK.x) > L / 2 + 10 || Math.abs(z - ARK.z) > W / 2 + 9 ? Math.abs(z - creekZ(x)) > 5 && Math.hypot(x - LEDGE.x, z - LEDGE.z) > LEDGE.r + 3 && Math.hypot(x - HOME.x, z - HOME.z) > 9 : false;
  const nearSpot = (x: number, z: number) => [...STACKS, VALE_PORTAL, ...STAKES.len, ...STAKES.wid].some((s) => Math.hypot(x - s.x, z - s.z) < 4.5);
  // bosque a oeste (a primeira pilha fica numa clareira dele)
  for (let i = 0; i < 46; i++) {
    const x = VALE.x + rr(-72, -40),
      z = VALE.z + rr(-24, 40);
    if (ellD(x, z, VALE_E) > -4 || nearSpot(x, z) || Math.abs(z - creekZ(x)) < 5) continue;
    tree(kit, x, z, rr(0.9, 1.3), rnd() < 0.3 ? 'pine' : 'round');
  }
  for (let i = 0; i < 60; i++) {
    const a = rnd() * Math.PI * 2,
      k = rr(0.78, 1.05),
      x = VALE.x + Math.cos(a) * VALE_E.rx * k,
      z = VALE.z + Math.sin(a) * VALE_E.rz * k;
    if (!free(x, z) || nearSpot(x, z)) continue;
    tree(kit, x, z, rr(1, 1.5), rnd() < 0.25 ? 'pine' : rnd() < 0.2 ? 'fruit' : 'round');
  }
  for (let i = 0; i < 70; i++) {
    const x = VALE.x + rr(-70, 70),
      z = VALE.z + rr(-52, 52);
    if (ellD(x, z, VALE_E) > -3 || !free(x, z) || nearSpot(x, z) || Math.hypot(x - VALE_PORTAL.x, z - VALE_PORTAL.z) < 7) continue;
    if (rnd() < 0.7) bush(kit, x, z, rr(0.7, 1.2));
    else rock(kit, x, z, rr(0.5, 0.9), false);
  }
  // flores pelo campo
  for (let i = 0; i < 160; i++) {
    const x = VALE.x + rr(-68, 68),
      z = VALE.z + rr(-50, 50);
    if (ellD(x, z, VALE_E) > -3 || !free(x, z)) continue;
    B.box(0.18, 0.18, 0.18, [0xffffff, 0xf7d14c, 0xf29ab0, 0xb9a0ff][i % 4], x, H(x, z) + 0.12, z);
  }
  // morros distantes, fora da área de jogo
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2,
      x = VALE.x + Math.cos(a) * VALE_E.rx * 1.35,
      z = VALE.z + Math.sin(a) * VALE_E.rz * 1.35,
      s = rr(14, 24);
    B.box(s, rr(6, 12), s, i % 2 ? 0x6f9a52 : 0x7fa85a, x, H(x, z) + 2, z, { r: 2, ry: rnd() });
  }

  /* ---------- Missão 2: betume, porta, telhado com a janela e o que a criança carrega ---------- */
  const PITCH = 0x3b2b1f,
    wallH = hullTop(ARK_ROWS) - 0.8,
    pitchMat = new THREE.MeshStandardMaterial({ color: PITCH, roughness: 0.35, metalness: 0.05 });
  // faixas de betume no lado sul: a origem fica embaixo, para "pintar" de baixo para cima
  const segs = PITCH_SEGS.map((sg) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sg.len + 0.05, wallH, 0.08).translate(0, wallH / 2, 0), pitchMat);
    m.position.set(sg.x, 0.8, az + W / 2 + 0.3);
    m.visible = false;
    group.add(m);
    return m;
  });
  // panela de betume no fogo, perto da proa
  {
    const { x, z } = BUCKET,
      y = H(x, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      B.box(0.5, 0.35, 0.5, 0x9b968c, x + Math.cos(a) * 1.1, y + 0.18, z + Math.sin(a) * 1.1, { r: 0.12, ry: a });
    }
    B.box(1.3, 0.9, 1.3, 0x2b2622, x, y + 0.75, z, { r: 0.3 });
    B.box(1.05, 0.06, 1.05, PITCH, x, y + 1.21, z, { r: 0.2 });
    GLOW.box(0.7, 0.3, 0.7, 0xff8a2a, x, y + 0.2, z);
    col.solid(x, z, 1.4, 1.4, y + 1.2);
  }
  const bucket = new THREE.Group();
  {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.8 }));
    b.position.y = 0.5;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 10), pitchMat);
    top.position.y = 0.79;
    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), new THREE.MeshStandardMaterial({ color: 0xc8955a }));
    brush.position.set(0.15, 0.95, 0);
    brush.rotation.z = -0.35;
    bucket.add(b, top, brush);
    bucket.visible = false;
    group.add(bucket);
  }
  // a porta: no lado sul, encostada no casco, e a cópia que espera na oficina e a que a criança carrega
  const doorPanel = (parent: THREE.Object3D, s = 1) => {
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 }),
      dark = new THREE.MeshStandardMaterial({ color: 0x5e3d22, roughness: 0.8 });
    const p = new THREE.Mesh(new THREE.BoxGeometry(3 * s, 3.8 * s, 0.25), wood);
    p.position.y = 1.9 * s;
    p.castShadow = true;
    parent.add(p);
    for (const yy of [0.9, 2.9]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.05 * s, 0.3 * s, 0.32), dark);
      b.position.y = yy * s;
      parent.add(b);
    }
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 2.3 * s, 0.31), dark);
    diag.position.y = 1.9 * s;
    diag.rotation.z = 0.55;
    parent.add(diag);
  };
  const doorG = new THREE.Group(),
    doorHinge = new THREE.Group(); // a porta gira pela base e deita no chão (rampa dos animais)
  doorG.position.set(DOOR.x, 0, az + W / 2 + 0.45);
  {
    const frame = new THREE.MeshStandardMaterial({ color: 0x4a301b, roughness: 0.8 });
    for (const dx of [-1.7, 1.7]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 0.3), frame);
      f.position.set(dx, 2.2, -0.05);
      doorG.add(f);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 0.3), frame);
    lintel.position.set(0, 4.3, -0.05);
    doorG.add(lintel);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(3, 3.8, 0.1), new THREE.MeshBasicMaterial({ color: 0x1c130c }));
    hole.position.set(0, 1.9, -0.2);
    doorG.add(hole);
    doorG.add(doorHinge);
    doorPanel(doorHinge);
  }
  doorG.visible = false;
  group.add(doorG);
  const doorPile = new THREE.Group();
  doorPile.position.set(DOOR_PICK.x, H(DOOR_PICK.x, DOOR_PICK.z), DOOR_PICK.z);
  {
    const lean = new THREE.Group();
    lean.rotation.x = -0.2;
    lean.position.z = 0.4;
    doorPanel(lean);
    doorPile.add(lean);
    B.box(3.6, 0.3, 0.6, WOOD_DARK, DOOR_PICK.x, H(DOOR_PICK.x, DOOR_PICK.z) + 0.15, DOOR_PICK.z + 0.7, { r: 0.05 });
  }
  group.add(doorPile);
  const door = new THREE.Group();
  {
    const g = new THREE.Group();
    g.rotation.x = -Math.PI / 2; // deitada sobre a cabeça
    g.position.set(0, 0.5, 0.95);
    doorPanel(g, 0.55);
    door.add(g);
    door.visible = false;
    group.add(door);
  }
  // telhado: duas águas sobre colunas; o vão de um côvado entre a parede e o telhado é a janela (luz de lamparina por dentro)
  const roof = new THREE.Group();
  roof.position.set(ax, 0, az);
  {
    const RB = new Batch(),
      slope = 0.24,
      half = W / 2 + 1.2,
      rise = Math.sin(slope) * half;
    for (const s of [-1, 1]) RB.box(L - 1, 0.32, half + 0.4, s > 0 ? 0x7a5232 : 0x6f4a2c, 0, ROOF_EAVE + rise / 2 + 0.16, s * (half / 2 - 0.1), { rx: s * slope, r: 0.05 });
    RB.box(L - 0.6, 0.4, 0.6, 0x5e3d22, 0, ROOF_EAVE + rise + 0.3, 0, { r: 0.08 });
    for (let i = 0; i <= 15; i++) {
      const x = -L / 2 + 3 + ((L - 6) * i) / 15;
      for (const s of [-1, 1]) RB.box(0.4, COVADO + 0.1, 0.4, 0x4a301b, x, ARK.hgt + COVADO / 2, (s * W) / 2);
    }
    for (const e of [-1, 1]) RB.box(0.4, COVADO + 0.1, W - 2, 0x4a301b, (e * (L - 1)) / 2, ARK.hgt + COVADO / 2, 0);
    RB.mesh(roof, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(L - 1.4, 0.75, W + 0.1), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    lamp.position.y = ARK.hgt + 0.375; // a luz aparece no vão entre a parede e a beirada do telhado
    roof.add(lamp);
  }
  roof.visible = false;
  group.add(roof);
  // comidas que a criança leva para a arca (Gn 6:21): feno, cesto de frutas e cesto de pães
  const food = [0, 1, 2].map((i) => {
    const g = new THREE.Group(),
      straw = new THREE.MeshStandardMaterial({ color: 0xe8c35a, roughness: 0.9 }),
      basket = new THREE.MeshStandardMaterial({ color: 0xa8743f, roughness: 0.9 });
    if (i === 0) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.8), straw);
      b.position.y = 0.55;
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.82), new THREE.MeshStandardMaterial({ color: 0x8a6238 }));
      t.position.y = 0.55;
      g.add(b, t);
    } else {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.45, 10), basket);
      b.position.y = 0.42;
      g.add(b);
      const cols = i === 1 ? [0xd9534f, 0xf2b134, 0x8fbf4a, 0xb45bd6] : [0xd9a45a, 0xc8894a, 0xe0b878, 0xd9a45a];
      cols.forEach((c, k) => {
        const f = new THREE.Mesh(i === 1 ? new THREE.SphereGeometry(0.2, 8, 6) : new THREE.BoxGeometry(0.42, 0.2, 0.26), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
        f.position.set(Math.cos(k * 1.6) * 0.22, 0.72, Math.sin(k * 1.6) * 0.22);
        g.add(f);
      });
    }
    g.visible = false;
    group.add(g);
    return g;
  });

  const portal = buildPortal(B, col, fx, group);
  B.mesh(group, staticMaterial());
  GLOW.mesh(group, new THREE.MeshBasicMaterial({ vertexColors: true }), false);

  const rowMats = rows.map((r) => r.mesh.material as THREE.MeshStandardMaterial);
  const WOODC = new THREE.Color(0xffffff),
    PITCHC = new THREE.Color(0x5a4636);
  // o casco é um bloco só: com o telhado, a criança anda por cima dele
  let rowsN = 0,
    roofOn = false;
  const top = () => (hull.top = roofOn ? ROOF_EAVE + 0.5 : hullTop(rowsN));
  return {
    group,
    terrain,
    tap: [],
    water,
    portal,
    plank,
    setRows(n) {
      rows.forEach((r, i) => {
        r.g.visible = i < n;
        r.g.scale.y = 1;
        r.g.position.y = 0;
      });
      rowsN = n;
      top();
    },
    growRow(i, k) {
      const r = rows[i];
      if (!r) return;
      r.g.visible = k > 0;
      // a fileira sobe do chão até o lugar, com um pulinho no fim
      const e = 1 - Math.pow(1 - k, 3);
      r.g.position.y = (1 - e) * -hullTop(i + 1) + Math.sin(k * Math.PI) * 0.4;
      if (k >= 1) {
        rowsN = Math.max(rowsN, i + 1);
        top();
      }
    },
    glow(k) {
      for (const m of rowMats) m.emissiveIntensity = k * 0.6;
    },
    setStack(i, full) {
      if (piles[i]) piles[i].visible = full;
    },
    bucket,
    door,
    food,
    pitchSeg(i, k) {
      const m = segs[i];
      if (!m) return;
      m.visible = k > 0;
      m.scale.y = Math.max(0.001, k);
    },
    setPitch(k) {
      for (const m of rowMats) m.color.copy(WOODC).lerp(PITCHC, k);
      if (k >= 1) segs.forEach((m) => (m.visible = false));
      else if (k <= 0) segs.forEach((m) => (m.visible = false));
    },
    setDoor(k) {
      doorG.visible = k > 0;
      const e = 1 - Math.pow(1 - k, 3);
      doorG.position.z = az + W / 2 + 0.45 + (1 - e) * 2.5;
      doorG.position.y = Math.sin(k * Math.PI) * 0.5;
    },
    setRamp(k) {
      const e = k * k * (3 - 2 * k);
      doorHinge.rotation.x = e * (Math.PI / 2 - 0.04);
    },
    setDoorPile(on) {
      doorPile.visible = on;
    },
    setRoof(k) {
      roof.visible = k > 0;
      const e = 1 - Math.pow(1 - k, 3);
      roof.position.y = (1 - e) * 10 + Math.sin(k * Math.PI) * 0.4;
      roofOn = k >= 1;
      top();
    },
    update(dt, t) {
      for (const f of animated) f(dt, t);
    },
  };
}

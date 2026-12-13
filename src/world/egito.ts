import * as THREE from 'three';
import { Batch, staticMaterial } from './batch';
import { Colliders } from './colliders';
import { Fx, Sparkles } from './fx';
import { plate } from './textures';
import { EGITO, EGITO_E, H, WY, ellD, nileX } from './terrain';
import { Kit, WOOD_DARK, bush, rock } from './builders/props';
import { MOBILE, uTime } from '../engine/gfx';
import { rnd, rr, setSeed, sm } from '../engine/math';

/*
 * Mundo 3, o Egito (Gn 39 a 50), pedido do responsável em 13/12/2026: pirâmides, palácios e a arquitetura da
 * época, para a criança se sentir lá. Tudo de blocos, como os outros mundos. Na época de José as grandes
 * pirâmides já existiam havia séculos: ficam do outro lado do Nilo, ao fundo. Sem templos, esfinge, obeliscos
 * ou estátuas de deuses (regra do projeto: nada de símbolos religiosos inventados ou de outros cultos).
 */

export interface Egito {
  group: THREE.Group;
  terrain: THREE.Mesh;
  water: THREE.Mesh;
  portal: { x: number; y: number; z: number; sp: Sparkles };
  update(dt: number, t: number): void;
}

/** lugares do Egito (centro de cada construção) */
export const EGITO_PORTAL = { x: EGITO.x, z: EGITO.z + 46 };
export const EGITO_ARRIVE = { x: EGITO.x, z: EGITO.z + 33, ry: Math.PI };
/** palácio de Faraó, ao norte, no fim da avenida de palmeiras */
export const PALACE = { x: EGITO.x, z: EGITO.z - 42 };
/** casa de Potifar, a leste, com jardim murado */
export const POTIFAR_HOUSE = { x: EGITO.x + 44, z: EGITO.z - 4 };
/** celeiros, a sudeste */
export const GRANARY = { x: EGITO.x + 38, z: EGITO.z + 30 };
/** mercado, a oeste da rua principal */
export const MARKET = { x: EGITO.x - 22, z: EGITO.z - 8 };
/** pirâmides do outro lado do Nilo: centro, meia base e degraus */
export const PYRAMIDS = [
  { x: EGITO.x - 128, z: EGITO.z - 40, half: 30, steps: 15 },
  { x: EGITO.x - 122, z: EGITO.z - 100, half: 22, steps: 11 },
  { x: EGITO.x - 134, z: EGITO.z + 22, half: 16, steps: 8 },
];

const SAND = [0xe6cf98, 0xeed9a6];
const MUD = [0xc9a36c, 0xd4b07a, 0xbf9762, 0xd9bb88];
const LIME = 0xf1e6c8;
const PAINT = { blue: 0x2f6fb0, red: 0xb83a2e, yellow: 0xe8b83a, green: 0x3f8a5a, turq: 0x3aa6a0 };

function buildTerrain(parent: THREE.Object3D) {
  const X0 = EGITO.x - 200,
    X1 = EGITO.x + 110,
    Z0 = EGITO.z - 130,
    Z1 = EGITO.z + 100,
    dens = MOBILE ? 0.7 : 1.0,
    g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, Math.round((X1 - X0) * dens), Math.round((Z1 - Z0) * dens));
  g.rotateX(-Math.PI / 2);
  g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = g.attributes.position,
    cl = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    S1 = new THREE.Color(SAND[0]),
    S2 = new THREE.Color(SAND[1]),
    MUDC = new THREE.Color(0x8a6a44),
    GREEN = new THREE.Color(0x6a9a48),
    STREET = new THREE.Color(0xd2b37c);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = H(x, z);
    p.setY(i, y);
    const checker = (Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? 0.02 : -0.02;
    c.copy(S1).lerp(S2, Math.sin(x * 0.5) * Math.cos(z * 0.45) * 0.5 + 0.5).offsetHSL(0, 0, checker);
    // margens do Nilo: lama escura e uma faixa verde de plantações
    const dn = Math.abs(x - nileX(z));
    if (dn < 30) c.lerp(GREEN, (1 - sm(12, 30, dn)) * 0.75);
    if (dn < 13) c.lerp(MUDC, (1 - sm(7, 13, dn)) * 0.8);
    // rua principal (portal ao palácio) e a rua que cruza a cidade
    const street = Math.min(Math.abs(x - EGITO.x) + Math.max(0, z - EGITO.z - 44) + Math.max(0, EGITO.z - 30 - z), Math.abs(z - (EGITO.z + 10)) + Math.max(0, x - EGITO.x - 40) + Math.max(0, EGITO.x - 30 - x));
    if (street < 3) c.lerp(STREET, (1 - sm(2, 3, street)) * 0.8);
    cl.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** o Nilo: faixa de água larga e calma, de norte a sul, a oeste da cidade */
function buildNile(parent: THREE.Object3D) {
  const Z0 = EGITO.z - 140,
    Z1 = EGITO.z + 80,
    n = 80,
    pos: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const z = Z0 + ((Z1 - Z0) * i) / n,
      x = nileX(z);
    pos.push(x - 16, WY, z, x + 16, WY, z);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3f8fb0, transparent: true, opacity: 0.85, roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 2;
  parent.add(m);
  return m;
}

/** palmeira de tâmaras */
function palm(B: Batch, x: number, z: number, s = 1) {
  const y = H(x, z);
  for (let i = 0; i < 7; i++) B.box(0.5 * s, 0.8 * s, 0.5 * s, i % 2 ? 0x8a6238 : 0x7a5232, x + i * 0.06 * s, y + (0.4 + i * 0.78) * s, z, { r: 0.08 });
  const top = y + 5.6 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    B.box(0.5 * s, 0.14 * s, 2.6 * s, i % 2 ? 0x4f8a3a : 0x5f9a44, x + 0.4 * s + Math.sin(a) * 1.2 * s, top - 0.3 * s, z + Math.cos(a) * 1.2 * s, { ry: a, rx: 0.35 });
  }
  B.box(0.5 * s, 0.4 * s, 0.5 * s, 0xb5652e, x + 0.4 * s, top - 0.6 * s, z + 0.3 * s, { r: 0.1 }); // tâmaras
}

/** coluna de pedra pintada com capitel de papiro aberto (blocos) */
function column(B: Batch, x: number, y: number, z: number, h: number, s = 1) {
  B.box(1.2 * s, 0.3, 1.2 * s, LIME, x, y + 0.15, z, { r: 0.05 });
  B.box(0.85 * s, h - 1.2, 0.85 * s, LIME, x, y + 0.3 + (h - 1.2) / 2, z, { r: 0.08 });
  for (const [k, c] of [[0.2, PAINT.blue], [0.28, PAINT.red], [0.36, PAINT.blue]] as const) B.box(0.9 * s, 0.14, 0.9 * s, c, x, y + h * k, z);
  // capitel: abre como uma flor de papiro, em verde e azul
  B.box(1.0 * s, 0.3, 1.0 * s, PAINT.green, x, y + h - 0.75, z, { r: 0.06 });
  B.box(1.35 * s, 0.35, 1.35 * s, PAINT.turq, x, y + h - 0.45, z, { r: 0.08 });
  B.box(1.5 * s, 0.25, 1.5 * s, PAINT.yellow, x, y + h - 0.12, z, { r: 0.04 });
}

/** faixa pintada (friso) ao longo de uma parede: quadrados alternados */
function frieze(B: Batch, x0: number, x1: number, y: number, z: number, d = 0.06, size = 0.5) {
  const n = Math.floor(Math.abs(x1 - x0) / size);
  for (let i = 0; i < n; i++) {
    const c = [PAINT.blue, PAINT.yellow, PAINT.red, PAINT.yellow][i % 4];
    B.box(size * 0.9, size * 0.9, d, c, x0 + (i + 0.5) * size * Math.sign(x1 - x0), y, z);
  }
}

/** casa de tijolo cru: cubo com teto plano, mureta, porta escura, janelinhas e escada para o terraço */
function house(B: Batch, col: Colliders, x: number, z: number, w: number, d: number, h: number, face: 1 | -1, c: number) {
  const y = H(x, z);
  B.box(w, h, d, c, x, y + h / 2, z, { r: 0.08, j: 0.04 });
  B.box(w + 0.2, 0.25, d + 0.2, 0xb08a58, x, y + h + 0.12, z);
  for (const s of [-1, 1]) B.box(w, 0.45, 0.2, c, x, y + h + 0.45, z + s * (d / 2 - 0.1));
  B.box(1.1, 1.9, 0.1, 0x3a2a1c, x, y + 0.95, z + face * (d / 2 + 0.02)); // porta
  B.box(1.3, 0.2, 0.14, LIME, x, y + 2.0, z + face * (d / 2 + 0.03)); // verga clara
  for (const dx of [-w / 3, w / 3]) B.box(0.5, 0.4, 0.1, 0x3a2a1c, x + dx, y + h - 1.0, z + face * (d / 2 + 0.02));
  // escada externa até o terraço
  for (let i = 0; i < 4; i++) B.box(0.9, 0.5 + i * (h / 4), 0.7, c, x + w / 2 + 0.45, y + (0.5 + i * (h / 4)) / 2, z - face * (d / 2 - 0.5 - i * 0.7), { j: 0.03 });
  // toldo de pano listrado sobre a porta
  B.box(2.2, 0.08, 1.2, rnd() < 0.5 ? PAINT.blue : PAINT.red, x, y + 2.4, z + face * (d / 2 + 0.6), { rx: face * 0.15 });
  col.solid(x, z, w, d, y + h + 0.5);
}

/** celeiro de barro: cilindro de blocos com cúpula e a portinhola no alto */
function silo(B: Batch, col: Colliders, x: number, z: number, r = 2.2, h = 4.4) {
  const y = H(x, z),
    n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    B.box(1.5, h, 0.6, MUD[i % 2], x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, { ry: -a + Math.PI / 2, r: 0.1 });
  }
  for (let k = 0; k < 4; k++) {
    const rr2 = r * (1 - k * 0.24);
    B.box(rr2 * 2, 0.5, rr2 * 2, MUD[(k + 1) % 4], x, y + h + 0.25 + k * 0.45, z, { r: 0.4 });
  }
  B.box(0.8, 0.8, 0.12, 0x3a2a1c, x, y + h - 0.8, z + r + 0.32);
  B.box(0.4, h + 0.4, 0.15, WOOD_DARK, x + 0.7, y + h / 2, z + r + 0.45, { rz: 0.08 }); // escada encostada
  col.circle(x, z, r + 0.4, y + h + 2);
}

/** pirâmide de degraus de calcário claro, com a ponta mais clara (vista de longe, do outro lado do Nilo) */
function pyramid(B: Batch, p: (typeof PYRAMIDS)[number]) {
  const y = H(p.x, p.z) - 0.5,
    step = p.half / p.steps,
    rise = step * 1.25;
  for (let i = 0; i < p.steps; i++) {
    const s = (p.half - i * step) * 2;
    B.box(s, rise, s, i % 2 ? 0xe4cc98 : 0xdcc290, p.x, y + rise / 2 + i * rise, p.z);
  }
  B.box(step * 1.6, rise * 1.2, step * 1.6, 0xf6ecd0, p.x, y + p.steps * rise + rise * 0.4, p.z);
}

/** barco de junco (papiro) com vela, no Nilo */
function reedBoat(x: number, z: number, ry: number) {
  const g = new THREE.Group(),
    M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 6), M(0xc9a85a));
  hull.position.y = 0.1;
  g.add(hull);
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 1.4), M(0xb8963e));
    tip.position.set(0, 0.6, s * 3.3);
    tip.rotation.x = s * -0.6;
    g.add(tip);
  }
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4, 0.16), M(0x7a5232));
  mast.position.y = 2.2;
  g.add(mast);
  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 2.4), M(0xf4ecd8));
  sail.position.y = 2.6;
  g.add(sail);
  g.position.set(x, WY, z);
  g.rotation.y = ry;
  g.traverse((o) => (o.castShadow = true));
  return g;
}

function buildPortal(B: Batch, col: Colliders, fx: Fx, parent: THREE.Object3D) {
  const { x, z } = EGITO_PORTAL,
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

export function buildEgito(scene: THREE.Scene, fx: Fx, col: Colliders): Egito {
  setSeed(4141);
  const group = new THREE.Group();
  group.name = 'egito';
  scene.add(group);
  const B = new Batch(),
    kit: Kit = { B, GLOW: new Batch(), col },
    animated: ((dt: number, t: number) => void)[] = [];
  const terrain = buildTerrain(group);
  const water = buildNile(group);

  /* ---------- pirâmides do outro lado do Nilo ---------- */
  for (const p of PYRAMIDS) pyramid(B, p);

  /* ---------- palácio de Faraó: terraço, escadaria, pórtico de colunas pintadas e salão ---------- */
  {
    const { x, z } = PALACE,
      y = H(x, z + 12);
    // terraço e escadaria larga
    B.box(40, 1.4, 20, 0xe9dcb8, x, y + 0.7, z, { j: 0.02 });
    col.solid(x, z, 40, 20, y + 1.4);
    for (let i = 0; i < 4; i++) {
      B.box(12, 0.35 * (i + 1), 0.9, LIME, x, y + 0.175 * (i + 1), z + 10 + 3.6 - i * 0.9);
      col.solid(x, z + 10 + 3.6 - i * 0.9, 12, 0.9, y + 0.35 * (i + 1));
    }
    const top = y + 1.4;
    // salão: paredes claras com frisos pintados e a janela de aparições no meio
    B.box(30, 8, 9, 0xf3e8cc, x, top + 4, z - 4.5, { j: 0.02 });
    col.solid(x, z - 4.5, 30, 9, top + 8);
    frieze(B, x - 15, x + 15, top + 7.2, z + 0.03);
    frieze(B, x - 15, x + 15, top + 0.9, z + 0.03);
    B.box(4.4, 3.2, 0.2, 0x3a2a1c, x, top + 1.6, z + 0.05); // porta grande
    B.box(5.2, 0.5, 0.3, PAINT.yellow, x, top + 3.45, z + 0.1);
    B.box(3.2, 1.6, 0.2, 0x3a2a1c, x, top + 5.4, z + 0.05); // janela de aparições
    B.box(4.2, 0.3, 1.4, LIME, x, top + 4.5, z + 0.6); // sacada
    for (const s of [-1, 1]) B.box(2.4, 3, 0.15, 0x3a2a1c, x + s * 9, top + 4, z + 0.05);
    // parapeito no teto
    for (let i = 0; i < 15; i++) B.box(1.2, 0.7, 1.0, i % 2 ? 0xe9dcb8 : PAINT.blue, x - 14 + i * 2, top + 8.35, z, { r: 0.05 });
    // alas laterais mais baixas
    for (const s of [-1, 1]) {
      B.box(8, 5.5, 14, 0xeadfc2, x + s * 19, top + 2.75, z - 2, { j: 0.02 });
      col.solid(x + s * 19, z - 2, 8, 14, top + 5.5);
      frieze(B, x + s * 15, x + s * 23, top + 4.9, z + 5.03);
      B.box(1.4, 2.2, 0.15, 0x3a2a1c, x + s * 19, top + 1.1, z + 5.05);
    }
    // pórtico: duas fileiras de colunas na frente do salão, com teto
    for (let i = 0; i < 8; i++) {
      const cx = x - 12.25 + i * 3.5;
      column(B, cx, top, z + 6.5, 6.4);
      col.solid(cx, z + 6.5, 0.9, 0.9, top + 6.4);
      if (i === 3 || i === 4) continue;
      column(B, cx, top, z + 2.6, 6.4);
      col.solid(cx, z + 2.6, 0.9, 0.9, top + 6.4);
    }
    B.box(28.5, 0.6, 6, LIME, x, top + 6.7, z + 4.5);
    frieze(B, x - 14, x + 14, top + 6.7, z + 7.53, 0.06, 0.6);
    // estandartes de pano nas laterais da escadaria (sem símbolos)
    for (const s of [-1, 1]) {
      B.box(0.25, 7, 0.25, WOOD_DARK, x + s * 8, top + 3.5, z + 9.2);
      B.box(1.4, 3, 0.08, s < 0 ? PAINT.blue : PAINT.red, x + s * 8 + s * 0.8, top + 5.2, z + 9.2);
      B.box(1.4, 0.3, 0.09, PAINT.yellow, x + s * 8 + s * 0.8, top + 3.8, z + 9.2);
    }
    plate('Palácio de Faraó', 4.6, 0.7, '#172D49', '#ffe9b0', x, y + 2.3, z + 15.2, 0, { parent: group, border: '#D7A64D' });
    // avenida de palmeiras até o palácio
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) palm(B, x + s * 6, z + 18 + k * 7, rr(0.95, 1.1));
    // espelho d'água na frente do palácio
    for (const s of [-1, 1]) {
      const px = x + s * 13,
        pz = z + 17;
      B.box(8, 0.4, 5, LIME, px, H(px, pz) + 0.2, pz);
      B.box(7, 0.1, 4, 0x3f8fb0, px, H(px, pz) + 0.42, pz);
      for (let i = 0; i < 4; i++) B.box(0.7, 0.06, 0.7, 0x4f8a3a, px + rr(-2.5, 2.5), H(px, pz) + 0.5, pz + rr(-1.4, 1.4));
      col.solid(px, pz, 8, 5, H(px, pz) + 0.45);
    }
  }

  /* ---------- casa de Potifar: muro, portão, casa com varanda de colunas, jardim e piscina ---------- */
  {
    const { x, z } = POTIFAR_HOUSE,
      y = H(x, z),
      W = 24,
      D = 20,
      wallH = 2.2;
    for (const [wx, wz, ww, wd] of [
      [x, z - D / 2, W, 0.6],
      [x, z + D / 2, W, 0.6],
      [x + W / 2, z, 0.6, D],
      [x - W / 2, z - 6.5, 0.6, D / 2 - 3],
      [x - W / 2, z + 6.5, 0.6, D / 2 - 3],
    ] as const) {
      B.box(ww, wallH, wd, 0xe6d3a8, wx, y + wallH / 2, wz, { j: 0.02 });
      col.solid(wx, wz, ww, wd, y + wallH);
    }
    // portão do lado da cidade (oeste), com pilares pintados
    for (const s of [-1, 1]) {
      B.box(1.2, 3.2, 1.2, LIME, x - W / 2, y + 1.6, z + s * 3.2, { r: 0.06 });
      B.box(1.3, 0.4, 1.3, PAINT.red, x - W / 2, y + 3.0, z + s * 3.2);
    }
    B.box(1, 0.4, 7.6, PAINT.blue, x - W / 2, y + 3.4, z);
    // a casa: dois andares, varanda de colunas virada para o jardim
    const hx = x + 5,
      hz = z - 3;
    B.box(11, 6, 9, 0xf0e2c0, hx, y + 3, hz, { j: 0.02 });
    col.solid(hx, hz, 11, 9, y + 6);
    frieze(B, hx - 5.5, hx + 5.5, y + 5.4, hz + 4.53);
    B.box(1.6, 2.4, 0.12, 0x3a2a1c, hx, y + 1.2, hz + 4.55);
    for (const dx of [-3.5, 3.5]) B.box(1.0, 0.8, 0.12, 0x3a2a1c, hx + dx, y + 3.8, hz + 4.55);
    B.box(12, 0.35, 3.6, LIME, hx, y + 3.6, hz + 6.2); // teto da varanda
    for (const dx of [-5, -1.7, 1.7, 5]) {
      column(B, hx + dx, y, hz + 7.6, 3.6, 0.7);
      col.solid(hx + dx, hz + 7.6, 0.6, 0.6, y + 3.6);
    }
    for (let i = 0; i < 6; i++) B.box(1.1, 0.5, 0.9, i % 2 ? 0xf0e2c0 : PAINT.red, hx - 4.6 + i * 1.84, y + 6.25, hz - 4.1, { r: 0.04 });
    // jardim: piscina retangular com flores de lótus, sicômoros e canteiros
    const px = x - 3,
      pz = z + 5;
    B.box(8, 0.4, 5, LIME, px, y + 0.2, pz);
    B.box(7, 0.1, 4, 0x3f8fb0, px, y + 0.42, pz);
    col.solid(px, pz, 8, 5, y + 0.45);
    for (let i = 0; i < 6; i++) {
      const lx = px + rr(-3, 3),
        lz = pz + rr(-1.6, 1.6);
      B.box(0.7, 0.06, 0.7, 0x4f8a3a, lx, y + 0.5, lz);
      if (i % 2) B.box(0.3, 0.3, 0.3, 0xf2f0ff, lx, y + 0.65, lz, { r: 0.1 });
    }
    for (const [tx, tz] of [[x - 9, z - 6], [x - 9, z + 7], [x + 9, z + 7]] as const) {
      const ty = H(tx, tz);
      B.box(0.6, 3, 0.6, 0x7a5232, tx, ty + 1.5, tz);
      B.box(4, 2.2, 4, 0x4f8a3a, tx, ty + 3.8, tz, { r: 0.5 });
      B.box(3, 1.4, 3, 0x5f9a44, tx, ty + 5.2, tz, { r: 0.4 });
      col.circle(tx, tz, 0.5, ty + 3);
    }
    for (let i = 0; i < 5; i++) B.box(1.2, 0.3, 1.2, 0x8a6a44, x + 2 + i * 1.8, y + 0.15, z + 7.5);
    for (let i = 0; i < 5; i++) B.box(0.6, 0.5, 0.6, i % 2 ? 0xe8b83a : 0xc8322e, x + 2 + i * 1.8, y + 0.55, z + 7.5, { r: 0.2 });
    plate('Casa de Potifar', 4.2, 0.62, '#172D49', '#ffe9b0', x - W / 2 - 1.2, y + 2.2, z + 5.5, -Math.PI / 2, { parent: group, border: '#D7A64D' });
    B.box(0.16, 1.6, 0.16, WOOD_DARK, x - W / 2 - 1.2, y + 0.8, z + 5.5);
  }

  /* ---------- celeiros: pátio murado com a fileira de silos de barro ---------- */
  {
    const { x, z } = GRANARY,
      y = H(x, z);
    for (let i = 0; i < 5; i++) silo(B, col, x - 10 + i * 5, z - 2);
    for (let i = 0; i < 3; i++) silo(B, col, x - 5 + i * 5, z + 4, 1.8, 3.4);
    B.box(26, 1.4, 0.6, 0xd4b07a, x, y + 0.7, z - 6.5);
    col.solid(x, z - 6.5, 26, 0.6, y + 1.4);
    for (let i = 0; i < 6; i++) B.box(0.9, 0.7, 0.9, 0xc9a36c, x - 12 + i * 1.3, y + 0.35, z + 8.5, { r: 0.25 }); // sacos de grão
    plate('Celeiros', 3, 0.6, '#7a5232', '#ffe9b0', x - 13, y + 1.8, z + 2, -Math.PI / 2, { parent: group, border: '#D7A64D' });
    B.box(0.16, 1.5, 0.16, WOOD_DARK, x - 13, y + 0.75, z + 2);
  }

  /* ---------- cidade: casas de tijolo cru dos dois lados da rua principal ---------- */
  const lots: [number, number, number, number, number, 1 | -1][] = [];
  for (let k = 0; k < 4; k++)
    for (const s of [-1, 1]) {
      const zz = EGITO.z + 32 - k * 9.5;
      lots.push([EGITO.x + s * 9, zz, rr(5, 6.5), rr(4.5, 5.5), rr(3, 4.4), 1]);
      if (k < 3) lots.push([EGITO.x + s * 18, zz - 1, rr(5, 6.5), rr(4.5, 5.5), rr(3, 4.4), 1]);
    }
  for (const [hx, hz, w, d, h, f] of lots) {
    if (Math.abs(hz - (EGITO.z + 10)) < 4) continue; // a rua que cruza
    house(B, col, hx, hz, w, d, h, f, MUD[Math.floor(rnd() * MUD.length)]);
  }
  /* ---------- mercado: barracas com toldo, cestos, jarros e frutas ---------- */
  {
    const { x, z } = MARKET;
    for (let i = 0; i < 6; i++) {
      const sx = x - 8 + (i % 3) * 6,
        sz = z + (i < 3 ? -3 : 4),
        y = H(sx, sz),
        c = [PAINT.blue, PAINT.red, PAINT.yellow, PAINT.green, PAINT.turq, PAINT.red][i];
      B.box(3.6, 0.9, 1.6, 0x8a6238, sx, y + 0.45, sz);
      for (const [dx, dz] of [[-1.7, -0.7], [1.7, -0.7], [-1.7, 0.7], [1.7, 0.7]]) B.box(0.14, 2.6, 0.14, WOOD_DARK, sx + dx, y + 1.3, sz + dz);
      B.box(4.2, 0.1, 2.4, c, sx, y + 2.65, sz);
      B.box(4.2, 0.5, 0.08, 0xf4ecd8, sx, y + 2.4, sz + 1.2);
      for (let k = 0; k < 4; k++) {
        const fc = [0xc8622e, 0xe0b24a, 0x6a9a48, 0x8a3b6a, 0xf2d27a][(i + k) % 5];
        B.box(0.6, 0.4, 0.6, fc, sx - 1.2 + k * 0.8, y + 1.1, sz, { r: 0.2 });
      }
      col.solid(sx, sz, 3.6, 1.6, y + 0.9);
    }
    for (let i = 0; i < 6; i++) B.box(0.6, 0.9, 0.6, 0xc27a4a, x - 11 + i * 1.1, H(x - 11, z + 8) + 0.45, z + 8, { r: 0.25 }); // jarros
    plate('Mercado', 2.6, 0.56, '#7a5232', '#ffe9b0', x + 9, H(x + 9, z) + 1.7, z, Math.PI / 2, { parent: group, border: '#D7A64D' });
  }

  /* ---------- margem do Nilo: palmeiras, papiros, barcos de junco ---------- */
  for (let i = 0; i < 18; i++) {
    const z = EGITO.z - 60 + i * 7 + rr(-2, 2),
      x = nileX(z) + 22 + rr(-2, 3);
    if (ellD(x, z, EGITO_E) > -1) continue;
    palm(B, x, z, rr(0.9, 1.15));
  }
  for (let i = 0; i < 60; i++) {
    const z = EGITO.z - 120 + i * 3.4,
      s = i % 2 ? 1 : -1,
      x = nileX(z) + s * rr(15, 18);
    const y = H(x, z);
    for (let k = 0; k < 3; k++) B.box(0.14, rr(1.4, 2.4), 0.14, 0x5f9a44, x + k * 0.3, y + 0.9, z + k * 0.2, { rz: rr(-0.2, 0.2) });
    B.box(0.5, 0.3, 0.5, 0x7fb04a, x + 0.3, y + 2.1, z + 0.2, { r: 0.1 });
  }
  // palmeiras e plantações na outra margem, perto das pirâmides
  for (let i = 0; i < 14; i++) {
    const z = EGITO.z - 80 + i * 11,
      x = nileX(z) - 22 - rr(0, 6);
    palm(B, x, z, rr(0.9, 1.2));
  }
  const boats = [reedBoat(nileX(EGITO.z - 30), EGITO.z - 30, 0), reedBoat(nileX(EGITO.z + 20) + 5, EGITO.z + 20, 0.1)];
  boats.forEach((b, i) => {
    group.add(b);
    const z0 = b.position.z;
    animated.push((_dt, t) => {
      b.position.z = z0 + Math.sin(t * 0.05 + i * 2) * 25;
      b.position.x = nileX(b.position.z) + (i ? 5 : -4);
      b.position.y = WY + Math.sin(t * 1.3 + i) * 0.05;
    });
  });

  /* ---------- palmeiras, arbustos e pedras soltas na areia ---------- */
  const busy = (x: number, z: number) =>
    (Math.abs(x - PALACE.x) < 26 && Math.abs(z - PALACE.z) < 26) ||
    (Math.abs(x - POTIFAR_HOUSE.x) < 15 && Math.abs(z - POTIFAR_HOUSE.z) < 13) ||
    (Math.abs(x - GRANARY.x) < 16 && Math.abs(z - GRANARY.z) < 11) ||
    (Math.abs(x - MARKET.x) < 13 && Math.abs(z - MARKET.z) < 10) ||
    (Math.abs(x - EGITO.x) < 24 && z > EGITO.z - 12 && z < EGITO.z + 40) ||
    Math.hypot(x - EGITO_PORTAL.x, z - EGITO_PORTAL.z) < 8 ||
    x - nileX(z) < 26;
  for (let i = 0, n = 0; i < 400 && n < 22; i++) {
    const x = EGITO.x + rr(-66, 66),
      z = EGITO.z + rr(-54, 54);
    if (ellD(x, z, EGITO_E) > -4 || busy(x, z)) continue;
    palm(B, x, z, rr(0.85, 1.15));
    col.circle(x, z, 0.5, H(x, z) + 4);
    n++;
  }
  for (let i = 0, n = 0; i < 300 && n < 26; i++) {
    const x = EGITO.x + rr(-66, 66),
      z = EGITO.z + rr(-54, 54);
    if (ellD(x, z, EGITO_E) > -3 || busy(x, z)) continue;
    if (rnd() < 0.5) bush(kit, x, z, rr(0.6, 0.9));
    else rock(kit, x, z, rr(0.5, 0.9), false);
    n++;
  }

  const portal = buildPortal(B, col, fx, group);
  B.mesh(group, staticMaterial());

  return {
    group,
    terrain,
    water,
    portal,
    update(dt, t) {
      for (const f of animated) f(dt, t);
    },
  };
}

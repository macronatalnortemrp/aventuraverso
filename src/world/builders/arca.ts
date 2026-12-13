import * as THREE from 'three';
import { Look, Rig, makeKid, mat, part } from './kid';

/*
 * Noé e a família (Mundo 2, A Arca de Noé). Pessoas da Bíblia, decididas pelo responsável em 11/12/2026:
 * túnicas longas de cores simples, sandálias, sem lenço nem uniforme do Clube. A Bíblia não dá o nome das
 * esposas: no jogo elas são "esposa de Noé", "esposa de Sem" e assim por diante, nunca com nome inventado.
 */

const SANDAL = 0x7a5232;

/** Túnica até o tornozelo, cinto de pano e sandálias no lugar das meias e sapatos do uniforme. */
export function robed(look: Look, robe: number, sash: number): Rig {
  const r = makeKid({ ...look, bare: true, skirt: true, shirt: robe, pants: robe });
  for (const l of r.legs) {
    const [, sock, shoe] = l.children as THREE.Mesh[];
    sock.material = mat(look.skin);
    shoe.material = mat(SANDAL, 0.8);
    shoe.scale.set(1, 0.6, 1);
    shoe.position.y -= 0.04;
  }
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.74, 1.0, 8), mat(robe));
  m.position.y = 0.6;
  m.rotation.y = Math.PI / 8;
  m.castShadow = true;
  r.body.add(m);
  part(r.torso, 1.02, 0.16, 0.62, sash, 0, 0.05, 0, 0.05); // cinto de pano por cima do cinto do uniforme
  part(r.torso, 0.14, 0.34, 0.06, sash, 0.24, -0.12, 0.31, 0.03); // ponta do cinto
  return r;
}

export function beard(r: Rig, c: number, long = false) {
  part(r.head, 0.96, long ? 0.62 : 0.32, 0.24, c, 0, long ? -0.56 : -0.42, 0.42, 0.12);
  part(r.head, 0.54, 0.12, 0.08, c, 0, -0.18, 0.5, 0.04); // bigode
  for (const s of [-1, 1]) part(r.head, 0.14, 0.5, 0.3, c, s * 0.5, -0.22, 0.28, 0.05); // costeletas
}

/** Lenço de cabeça (véu) que cai até os ombros. */
export function veil(r: Rig, c: number, band?: number) {
  part(r.head, 1.18, 0.3, 1.1, c, 0, 0.5, -0.02, 0.14);
  part(r.head, 1.16, 1.0, 0.3, c, 0, 0.02, -0.46, 0.12);
  for (const s of [-1, 1]) part(r.head, 0.14, 0.96, 0.7, c, s * 0.6, 0.02, -0.12, 0.06);
  part(r.head, 1.2, 0.26, 0.2, c, 0, 0.3, 0.47, 0.08); // borda da frente, sobre a franja
  if (band) part(r.head, 1.22, 0.1, 0.22, band, 0, 0.22, 0.48, 0.04);
}

/** Noé: idoso, barba branca longa, túnica marrom e cajado. */
export const NOE_LOOK: Look = { n: 'Noé', skin: 0xc68a62, hair: 0xefefef, style: 'long', brow: 0xe0e0e0, eye: '#3a2a1a', scale: 1.3 };
export function makeNoe(): Rig {
  const r = robed(NOE_LOOK, 0x7a5232, 0xe8d6a8);
  beard(r, 0xf4f4f4, true);
  part(r.torso, 1.08, 0.9, 0.66, 0xe8d6a8, 0, 0.36, -0.02, 0.12).scale.set(1, 1, 0.98); // manto claro sobre os ombros
  part(r.torso, 0.4, 0.9, 0.04, 0x7a5232, 0, 0.36, 0.33, 0.02); // abertura do manto
  const staff = part(r.arms[1], 0.14, 2.9, 0.14, 0x8a6238, 0, -0.5, 0.18, 0.06);
  part(staff, 0.26, 0.3, 0.26, 0x6e4a2a, 0, 1.4, 0, 0.1); // ponta curva do cajado
  return r;
}

/** Esposa de Noé: cabelo grisalho sob o véu, túnica terracota. */
export const ESPOSA_NOE_LOOK: Look = { n: 'Esposa de Noé', skin: 0xc68a62, hair: 0xb8b8b8, style: 'long', brow: 0xa0a0a0, eye: '#3a2a1a', scale: 1.22 };
export function makeEsposaNoe(): Rig {
  const r = robed(ESPOSA_NOE_LOOK, 0xb5523b, 0xe9c46a);
  veil(r, 0xf1e6cc, 0xe9c46a);
  const jar = part(r.arms[0], 0.36, 0.44, 0.36, 0xc27a4a, 0, -0.9, 0.12, 0.14); // jarro de barro
  part(jar, 0.22, 0.12, 0.22, 0xa0603a, 0, 0.26, 0, 0.05);
  return r;
}

/** Sem, Cam e Jafé: os três filhos, adultos jovens, cada um com uma cor e uma ferramenta da obra. */
export const SEM_LOOK: Look = { n: 'Sem', skin: 0xb97a52, hair: 0x2a1a10, style: 'short', eye: '#2a1a12', scale: 1.24 };
export function makeSem(): Rig {
  const r = robed(SEM_LOOK, 0x5f7f3c, 0xd9c27a);
  beard(r, 0x2a1a10);
  const h = part(r.arms[1], 0.1, 0.7, 0.1, 0x8a6238, 0, -0.9, 0.24, 0.04); // martelo
  part(h, 0.36, 0.18, 0.18, 0x7c7c84, 0, 0.32, 0, 0.04, 0.4);
  return r;
}

export const CAM_LOOK: Look = { n: 'Cam', skin: 0x7a4a2e, hair: 0x141414, style: 'curly', eye: '#1e120a', scale: 1.24 };
export function makeCam(): Rig {
  const r = robed(CAM_LOOK, 0xd39b34, 0x8a3b2a);
  beard(r, 0x141414);
  const plank = part(r.arms[1], 0.44, 1.7, 0.12, 0xc8955a, 0, -0.5, 0.26, 0.04); // tábua em pé, segura pela mão
  for (const y of [-0.5, 0.2]) part(plank, 0.46, 0.04, 0.14, 0xa87a44, 0, y, 0, 0.01);
  return r;
}

export const JAFE_LOOK: Look = { n: 'Jafé', skin: 0xe6bc94, hair: 0x7a4a24, style: 'short', eye: '#3a5a7a', scale: 1.24 };
export function makeJafe(): Rig {
  const r = robed(JAFE_LOOK, 0x3f6aa0, 0xf1e6cc);
  beard(r, 0x7a4a24);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 12), mat(0xcfb27a)); // rolo de corda
  coil.position.set(0, -0.86, 0.22);
  coil.castShadow = true;
  r.arms[0].add(coil);
  return r;
}

/** As esposas dos filhos: véu e túnica nas cores da família de cada marido. */
export const NORA_SEM_LOOK: Look = { n: 'Esposa de Sem', skin: 0xb97a52, hair: 0x2a1a10, style: 'long', eye: '#2a1a12', scale: 1.16 };
export function makeNoraSem(): Rig {
  const r = robed(NORA_SEM_LOOK, 0x8fb35a, 0x5f7f3c);
  veil(r, 0xe4ecc8);
  const basket = part(r.arms[0], 0.5, 0.3, 0.4, 0xb58a4a, 0, -0.92, 0.18, 0.08); // cesto de frutas
  for (const [x, c] of [[-0.12, 0xd9534f], [0.12, 0xf2b134]] as const) part(basket, 0.18, 0.18, 0.18, c, x, 0.2, 0, 0.08);
  return r;
}

export const NORA_CAM_LOOK: Look = { n: 'Esposa de Cam', skin: 0x7a4a2e, hair: 0x141414, style: 'long', eye: '#1e120a', scale: 1.16 };
export function makeNoraCam(): Rig {
  const r = robed(NORA_CAM_LOOK, 0xe07a3a, 0xd39b34);
  veil(r, 0xf6d6a8, 0x8a3b2a);
  part(r.arms[1], 0.5, 0.34, 0.42, 0xe3c565, 0, -0.92, 0.18, 0.12); // feixe de feno
  return r;
}

export const NORA_JAFE_LOOK: Look = { n: 'Esposa de Jafé', skin: 0xe6bc94, hair: 0xc9963c, style: 'long', eye: '#4a7a3a', scale: 1.16 };
export function makeNoraJafe(): Rig {
  const r = robed(NORA_JAFE_LOOK, 0x7fb0d8, 0x3f6aa0);
  veil(r, 0xf4f4f4);
  const lamp = part(r.arms[1], 0.3, 0.22, 0.3, 0xc27a4a, 0, -0.92, 0.2, 0.1); // lamparina de barro
  part(lamp, 0.1, 0.16, 0.1, 0xffc94a, 0.1, 0.16, 0, 0.04);
  return r;
}

/** Os oito da arca (Gn 7:13), na ordem em que entram. */
export const FAMILIA_NOE = [
  { id: 'noe', nome: 'Noé', make: makeNoe },
  { id: 'esposaNoe', nome: 'Esposa de Noé', make: makeEsposaNoe },
  { id: 'sem', nome: 'Sem', make: makeSem },
  { id: 'esposaSem', nome: 'Esposa de Sem', make: makeNoraSem },
  { id: 'cam', nome: 'Cam', make: makeCam },
  { id: 'esposaCam', nome: 'Esposa de Cam', make: makeNoraCam },
  { id: 'jafe', nome: 'Jafé', make: makeJafe },
  { id: 'esposaJafe', nome: 'Esposa de Jafé', make: makeNoraJafe },
] as const;

import * as THREE from 'three';
import { Look, Rig, mat, part } from './kid';
import { beard, robed, veil } from './arca';

/*
 * José e as pessoas da sua história (Mundo 3, José do Egito, Gn 37 a 50). Mesmo estilo da família de Noé:
 * túnicas longas, sandálias, sem lenço nem uniforme do Clube. Nomes como na ACF. Os egípcios usam linho
 * branco (Gn 41:42) e nenhum símbolo religioso egípcio (sem serpente na coroa, sem cajado e mangual).
 */

const RED = 0xc8322e,
  BLUE = 0x2f6fc0,
  GOLD = 0xe8b83a;

/**
 * A túnica de várias cores (Gn 37:3), como na referência escolhida pelo responsável em 13/12/2026: manto
 * aberto na frente, com listras verticais vermelhas e azuis separadas sempre por um filete dourado,
 * bordas douradas, sobre a túnica branca (ajustes do responsável em 13/12/2026).
 */
function coat(r: Rig) {
  // saia do manto: cilindro aberto na frente (theta 0 = +z), em fatias verticais com filete dourado entre as cores
  const gap = 0.55,
    len = Math.PI * 2 - gap * 2,
    n = 10,
    fil = 0.07,
    step = (len - fil * (n - 1)) / n;
  const slice = (c: number, t0: number, tl: number, rough?: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 1.24, 4, 1, true, t0, tl), mat(c, rough));
    m.material.side = THREE.DoubleSide;
    m.position.y = 0.7;
    m.castShadow = true;
    r.body.add(m);
  };
  for (let i = 0, t = gap; i < n; i++) {
    slice(i % 2 ? BLUE : RED, t, step);
    t += step;
    if (i < n - 1) slice(GOLD, t, fil, 0.4);
    t += fil;
  }
  for (const s of [-1, 1]) {
    // bordas douradas na abertura da frente
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 0.08), mat(GOLD, 0.4));
    e.position.set(Math.sin(gap) * 0.71 * s, 0.7, Math.cos(gap) * 0.71);
    e.rotation.x = -0.15;
    r.body.add(e);
  }
  // corpo do manto: costas e lados por trás da túnica branca, painéis abertos na frente
  part(r.torso, 1.06, 0.88, 0.5, RED, 0, 0.36, -0.07, 0.1);
  for (const s of [-1, 1]) {
    part(r.torso, 0.14, 0.88, 0.06, RED, s * 0.43, 0.36, 0.3, 0.03);
    part(r.torso, 0.04, 0.88, 0.07, GOLD, s * 0.35, 0.36, 0.305, 0.015, 0.4);
    part(r.torso, 0.1, 0.88, 0.06, BLUE, s * 0.28, 0.36, 0.3, 0.03);
    part(r.torso, 0.07, 0.9, 0.08, GOLD, s * 0.2, 0.36, 0.32, 0.03, 0.4); // borda dourada
  }
  for (const x of [-0.3, 0, 0.3]) {
    part(r.torso, 0.12, 0.88, 0.06, BLUE, x, 0.36, -0.33, 0.03);
    for (const s of [-1, 1]) part(r.torso, 0.035, 0.88, 0.07, GOLD, x + s * 0.075, 0.36, -0.335, 0.015, 0.4);
  }
  // mangas compridas listradas, com filetes e punho dourados
  for (const a of r.arms) {
    part(a, 0.34, 0.38, 0.36, RED, 0, -0.17, 0, 0.08);
    for (const y of [-0.255, -0.385]) part(a, 0.33, 0.035, 0.35, GOLD, 0, y, 0, 0.015, 0.4);
    part(a, 0.32, 0.1, 0.34, BLUE, 0, -0.32, 0, 0.04);
    part(a, 0.3, 0.2, 0.32, RED, 0, -0.48, 0, 0.06);
    part(a, 0.32, 0.08, 0.34, GOLD, 0, -0.6, 0, 0.03, 0.4);
  }
  // cinto vermelho com faixa dourada, por cima da túnica branca
  part(r.torso, 1.04, 0.18, 0.62, RED, 0, 0.05, 0, 0.05);
  part(r.torso, 1.06, 0.06, 0.64, GOLD, 0, 0.05, 0, 0.02, 0.4);
}

/** Gola larga de ouro e contas, no peito e nas costas. */
function collar(r: Rig, c = 0xe2b33c, bead = 0x2f7fbf) {
  part(r.torso, 1.06, 0.2, 0.66, c, 0, 0.78, 0, 0.08, 0.35);
  part(r.torso, 0.8, 0.16, 0.06, c, 0, 0.62, 0.3, 0.06, 0.35);
  part(r.torso, 0.6, 0.06, 0.06, bead, 0, 0.7, 0.32, 0.02);
}

const FAMILY_SKIN = 0xc68a62;

/** José jovem, 17 anos (Gn 37:2): sem barba, cabelo curto e a túnica de várias cores. */
export const JOSE_LOOK: Look = { n: 'José', skin: FAMILY_SKIN, hair: 0x3a2414, style: 'short', eye: '#3a2a1a', scale: 1.12 };
export function makeJose(): Rig {
  const r = robed(JOSE_LOOK, 0xf6f1e4, RED);
  coat(r);
  part(r.torso, 0.4, 0.08, 0.04, GOLD, 0, 0.8, 0.31, 0.02, 0.4); // gola dourada da túnica branca
  return r;
}

/** José sem a túnica de várias cores, que os irmãos tiraram (Gn 37:23): só a túnica branca e o cinto vermelho. */
export function makeJoseSemTunica(): Rig {
  const r = robed(JOSE_LOOK, 0xf6f1e4, RED);
  part(r.torso, 0.4, 0.08, 0.04, GOLD, 0, 0.8, 0.31, 0.02, 0.4);
  return r;
}

/** José governador do Egito (Gn 41:14, 42): barbeado, linho fino, colar de ouro e o anel de Faraó. */
export const JOSE_GOV_LOOK: Look = { n: 'José governador', skin: FAMILY_SKIN, hair: 0x1a120c, style: 'short', eye: '#3a2a1a', scale: 1.26 };
export function makeJoseGovernador(): Rig {
  const r = robed(JOSE_GOV_LOOK, 0xfaf7ee, 0xe2b33c);
  collar(r);
  part(r.head, 1.14, 0.12, 1.08, 0xe2b33c, 0, 0.36, 0, 0.04, 0.35); // tiara simples de ouro
  part(r.arms[1], 0.12, 0.1, 0.12, 0xe2b33c, 0.12, -0.78, 0.12, 0.03, 0.3); // o anel
  for (const a of r.arms) part(a, 0.3, 0.1, 0.32, 0xe2b33c, 0, -0.38, 0, 0.03, 0.35); // braceletes
  return r;
}

/** Jacó (Israel), já idoso: barba grisalha, manto escuro, lenço de cabeça e cajado. */
export const JACO_LOOK: Look = { n: 'Jacó', skin: 0xc08058, hair: 0xd8d8d8, style: 'long', brow: 0xc8c8c8, eye: '#3a2a1a', scale: 1.28 };
export function makeJaco(): Rig {
  const r = robed(JACO_LOOK, 0x5a3a6a, 0xd9c27a);
  beard(r, 0xdedede, true);
  veil(r, 0xe8dcc0, 0x5a3a6a);
  part(r.torso, 1.08, 0.9, 0.66, 0x7a5232, 0, 0.36, -0.02, 0.12).scale.set(1, 1, 0.98); // manto
  part(r.torso, 0.4, 0.9, 0.04, 0x5a3a6a, 0, 0.36, 0.33, 0.02);
  const staff = part(r.arms[1], 0.14, 2.9, 0.14, 0x8a6238, 0, -0.5, 0.18, 0.06);
  part(staff, 0.26, 0.3, 0.26, 0x6e4a2a, 0, 1.4, 0, 0.1);
  return r;
}

/** Os dez irmãos mais velhos, pastores (Gn 37:12): cada um com uma cor; Rúben e Judá têm nome no jogo. */
const IRMAOS: { n: string; skin: number; hair: number; robe: number; sash: number; style: 'short' | 'curly' | 'long' }[] = [
  { n: 'Rúben', skin: 0xc68a62, hair: 0x4a2a16, robe: 0x3f6aa0, sash: 0xe8d6a8, style: 'short' },
  { n: 'Simeão', skin: 0xb97a52, hair: 0x2a1a10, robe: 0x8a3b2a, sash: 0xd9c27a, style: 'curly' },
  { n: 'Levi', skin: 0xc68a62, hair: 0x2a1a10, robe: 0x4f7a3a, sash: 0xe8d6a8, style: 'short' },
  { n: 'Judá', skin: 0xb07048, hair: 0x1a120c, robe: 0xb5523b, sash: 0xe9c46a, style: 'curly' },
  { n: 'Issacar', skin: 0xd09a70, hair: 0x5a3a22, robe: 0x7a6a3a, sash: 0xf1e6cc, style: 'short' },
  { n: 'Zebulom', skin: 0xc68a62, hair: 0x3a2414, robe: 0x2f7f7a, sash: 0xe8d6a8, style: 'short' },
  { n: 'Dã', skin: 0xa86a44, hair: 0x1a120c, robe: 0x6a5a8a, sash: 0xd9c27a, style: 'curly' },
  { n: 'Naftali', skin: 0xc68a62, hair: 0x4a2a16, robe: 0xa07a3a, sash: 0x5a3a22, style: 'short' },
  { n: 'Gade', skin: 0xb97a52, hair: 0x2a1a10, robe: 0x5a6a7a, sash: 0xe9c46a, style: 'short' },
  { n: 'Aser', skin: 0xd09a70, hair: 0x6a4224, robe: 0x9a5a7a, sash: 0xf1e6cc, style: 'curly' },
];
export const IRMAOS_NOMES = IRMAOS.map((i) => i.n);
export function makeIrmao(i: number): Rig {
  const d = IRMAOS[i % IRMAOS.length];
  const r = robed({ n: d.n, skin: d.skin, hair: d.hair, style: d.style, eye: '#2a1a12', scale: 1.2 + (i % 3) * 0.03 }, d.robe, d.sash);
  beard(r, d.hair);
  if (i % 2 === 0) {
    const staff = part(r.arms[1], 0.12, 2.6, 0.12, 0x8a6238, 0, -0.4, 0.18, 0.05); // cajado de pastor
    part(staff, 0.24, 0.26, 0.24, 0x6e4a2a, 0, 1.26, 0, 0.1);
  } else part(r.torso, 0.5, 0.42, 0.3, 0xb58a4a, 0.36, 0.2, -0.34, 0.08); // bolsa de pastor
  return r;
}

/** Benjamim, o irmão mais novo, filho de Raquel como José: o menor dos irmãos, sem barba. */
export const BENJAMIM_LOOK: Look = { n: 'Benjamim', skin: FAMILY_SKIN, hair: 0x4a2a16, style: 'curly', eye: '#3a2a1a', scale: 1.02 };
export function makeBenjamim(): Rig {
  const r = robed(BENJAMIM_LOOK, 0x7fb0d8, 0xf2b134);
  part(r.torso, 0.46, 0.4, 0.28, 0xc8955a, -0.36, 0.2, -0.34, 0.08); // saco de viagem
  return r;
}

/** O homem que acha José andando pelo campo (Gn 37:15): pastor simples, sem nome na Bíblia. */
export const HOMEM_LOOK: Look = { n: 'Homem no campo', skin: 0xb07048, hair: 0x6a6a6a, style: 'short', eye: '#2a1a12', scale: 1.22 };
export function makeHomemCampo(): Rig {
  const r = robed(HOMEM_LOOK, 0x8a7a5a, 0x5a3a22);
  beard(r, 0x7a7a7a);
  veil(r, 0xd8c8a0);
  const staff = part(r.arms[1], 0.12, 2.6, 0.12, 0x8a6238, 0, -0.4, 0.18, 0.05);
  part(staff, 0.24, 0.26, 0.24, 0x6e4a2a, 0, 1.26, 0, 0.1);
  return r;
}

/** Mercadores da caravana de Gileade (Gn 37:25): turbante, manto listrado de viagem, sem nome. */
const MERCADORES = [
  { skin: 0x9a6038, robe: 0xd8b878, band: 0x8a3b2a, turban: 0xf1e6cc },
  { skin: 0x8a5432, robe: 0x6a5a8a, band: 0xe9c46a, turban: 0xc8322e },
  { skin: 0xa86a44, robe: 0x4f7a6a, band: 0xd9c27a, turban: 0xe8dcc0 },
];
export function makeMercador(i: number): Rig {
  const d = MERCADORES[i % MERCADORES.length];
  const r = robed({ n: 'Mercador', skin: d.skin, hair: 0x141414, style: 'short', eye: '#1e120a', scale: 1.22 }, d.robe, d.band);
  beard(r, 0x1a120c);
  part(r.head, 1.16, 0.42, 1.1, d.turban, 0, 0.5, -0.02, 0.18); // turbante
  part(r.head, 1.2, 0.12, 1.14, d.band, 0, 0.4, -0.02, 0.05);
  for (const x of [-0.3, 0.3]) part(r.torso, 0.08, 0.88, 0.64, d.band, x, 0.36, 0, 0.02); // listras do manto
  return r;
}

/** Potifar, oficial de Faraó, capitão da guarda (Gn 39:1): linho branco, faixa vermelha e bastão de comando. */
export const POTIFAR_LOOK: Look = { n: 'Potifar', skin: 0x9a6038, hair: 0x141414, style: 'long', eye: '#1e120a', scale: 1.3 };
export function makePotifar(): Rig {
  const r = robed(POTIFAR_LOOK, 0xf6f1e4, 0xb83a2e);
  collar(r, 0xc9a24a, 0xb83a2e);
  part(r.torso, 0.2, 1.0, 0.62, 0xb83a2e, 0.2, 0.4, 0, 0.04).rotation.z = -0.55; // faixa transversal
  const rod = part(r.arms[1], 0.14, 2.2, 0.14, 0x3a2a1e, 0, -0.5, 0.18, 0.05); // bastão do capitão
  part(rod, 0.24, 0.24, 0.24, 0xc9a24a, 0, 1.1, 0, 0.08, 0.35);
  return r;
}

/** Faraó: lenço real listrado de azul e ouro, linho branco e colar largo. Sem serpente nem barba postiça. */
export const FARAO_LOOK: Look = { n: 'Faraó', skin: 0x9a6038, hair: 0x141414, style: 'short', eye: '#1e120a', scale: 1.34 };
export function makeFarao(): Rig {
  const r = robed(FARAO_LOOK, 0xfaf7ee, 0xe2b33c);
  collar(r, 0xe2b33c, 0x2f5fa8);
  for (const a of r.arms) part(a, 0.3, 0.12, 0.32, 0xe2b33c, 0, -0.38, 0, 0.03, 0.35);
  // lenço real (nemes): topo, faixa da testa e abas que caem ao lado do rosto até o peito
  const BLUE = 0x2f5fa8,
    GOLD = 0xe2b33c;
  part(r.head, 1.2, 0.4, 1.12, GOLD, 0, 0.48, -0.02, 0.14, 0.4);
  for (const x of [-0.36, 0, 0.36]) part(r.head, 0.14, 0.42, 1.14, BLUE, x, 0.48, -0.02, 0.04); // listras de cima
  part(r.head, 1.24, 0.12, 0.2, BLUE, 0, 0.3, 0.48, 0.04);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) part(r.head, 0.24, 0.16, 0.5, i % 2 ? BLUE : GOLD, s * 0.62, 0.18 - i * 0.16, 0, 0.04, 0.4);
    for (let i = 0; i < 4; i++) part(r.head, 0.28, 0.16, 0.24, i % 2 ? BLUE : GOLD, s * 0.44, -0.56 - i * 0.16, 0.26, 0.04, 0.4);
  }
  part(r.head, 1.16, 0.9, 0.3, GOLD, 0, -0.1, -0.46, 0.1, 0.4); // parte de trás
  return r;
}

/** Personagens do Mundo 3, na ordem em que aparecem na história. */
export const PERSONAGENS_JOSE = [
  { id: 'jose', nome: 'José', make: makeJose },
  { id: 'jaco', nome: 'Jacó', make: makeJaco },
  { id: 'ruben', nome: 'Rúben', make: () => makeIrmao(0) },
  { id: 'juda', nome: 'Judá', make: () => makeIrmao(3) },
  { id: 'benjamim', nome: 'Benjamim', make: makeBenjamim },
  { id: 'potifar', nome: 'Potifar', make: makePotifar },
  { id: 'farao', nome: 'Faraó', make: makeFarao },
  { id: 'joseGov', nome: 'José governador', make: makeJoseGovernador },
] as const;

/** retratos dos balões de fala (pelo nome que aparece no balão) */
export const RETRATOS_JOSE = [
  { nome: 'José', make: makeJose },
  { nome: 'Jacó', make: makeJaco },
  { nome: 'Rúben', make: () => makeIrmao(0) },
  { nome: 'Simeão', make: () => makeIrmao(1) },
  { nome: 'Judá', make: () => makeIrmao(3) },
  { nome: 'Benjamim', make: makeBenjamim },
  { nome: 'Homem no campo', make: makeHomemCampo },
];

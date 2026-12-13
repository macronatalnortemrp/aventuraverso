import { CANAA, COVA, MOUND, TENTS, WHEAT } from './terrain';

/*
 * Lugares fixos dos Campos de Canaã (Mundo 3, José do Egito), dados puros testados em tests/jose.test.ts.
 * O acampamento de tendas de Jacó fica no meio; o campo de trigo ao norte; o poço a leste; o morro a oeste.
 */

export interface Spot {
  x: number;
  z: number;
  ry?: number;
}

/** portal de volta ao acampamento e onde a criança chega */
export const CANAA_PORTAL: Spot = { x: CANAA.x, z: CANAA.z + 46 };
export const CANAA_ARRIVE: Spot = { x: CANAA.x, z: CANAA.z + 32, ry: Math.PI };

/** Jacó espera na frente da tenda dele, ao lado do cavalete onde a túnica é montada */
export const JACO_SPOT: Spot = { x: TENTS.x + 3, z: TENTS.z + 6, ry: 0 };
/** cavalete da túnica (marca amarela de entrega dos panos) */
export const STAND: Spot = { x: TENTS.x - 3, z: TENTS.z + 7 };
/** José aparece com a túnica nova ao lado do pai */
export const JOSE_SPOT: Spot = { x: TENTS.x - 0.2, z: TENTS.z + 9.4, ry: 0 };
/** Benjamim brinca perto das tendas */
export const BENJAMIM_SPOT: Spot = { x: TENTS.x + 9, z: TENTS.z + 2, ry: -0.8 };

/** os três panos da túnica: vermelho no varal das tendas, azul no poço e dourado no alto do morro */
export const CLOTH_COLORS = [0xc8322e, 0x2f6fc0, 0xe8b83a] as const;
export const CLOTH_NAMES = ['vermelho', 'azul', 'dourado'] as const;
export const WELL: Spot = { x: CANAA.x + 30, z: CANAA.z + 10 };
export const CLOTHS: Spot[] = [
  { x: TENTS.x - 13, z: TENTS.z - 5 },
  { x: WELL.x - 2.6, z: WELL.z + 1.6 },
  { x: MOUND.x, z: MOUND.z },
];
/** pedras para subir no morro: cada uma sobe um pulo */
export const MOUND_STEPS: { x: number; z: number; top: number }[] = [
  { x: MOUND.x + 11, z: MOUND.z + 8, top: 1.2 },
  { x: MOUND.x + 8.6, z: MOUND.z + 5.8, top: 2.4 },
  { x: MOUND.x + 6.4, z: MOUND.z + 3.6, top: 3.6 },
];

/** Pedrito espera na beira do campo de trigo */
export const PED_SPOT: Spot = { x: WHEAT.x + 7, z: WHEAT.z + WHEAT.hz + 3 };
/** o molho de José, em pé no meio do campo, e os molhos soltos que a criança leva até ele (Gn 37:7) */
export const SHEAF_CENTER: Spot = { x: WHEAT.x, z: WHEAT.z };
export const SHEAVES: Spot[] = [
  { x: WHEAT.x - 17, z: WHEAT.z - 6 },
  { x: WHEAT.x - 10, z: WHEAT.z + 7 },
  { x: WHEAT.x + 6, z: WHEAT.z - 8 },
  { x: WHEAT.x + 16, z: WHEAT.z + 5 },
  { x: WHEAT.x + 19, z: WHEAT.z - 6 },
  { x: WHEAT.x - 19, z: WHEAT.z + 4 },
];
/** onde cada molho fica, em roda do molho de José */
export const RING_R = 3.2;
export const ringSpot = (i: number, n = SHEAVES.length): Spot => {
  const a = (i / n) * Math.PI * 2 + Math.PI / 2;
  return { x: SHEAF_CENTER.x + Math.cos(a) * RING_R, z: SHEAF_CENTER.z + Math.sin(a) * RING_R, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) };
};

/** os irmãos pastoreiam a leste do campo, perto do curral; Rúben e Judá conversam */
export const PEN = { x: CANAA.x + 32, z: CANAA.z - 12 };
export const BROTHER_SPOTS: Spot[] = [
  { x: PEN.x - 8, z: PEN.z + 7, ry: -2.6 },
  { x: PEN.x - 10, z: PEN.z - 2, ry: 1.6 },
  { x: PEN.x - 4, z: PEN.z - 9, ry: 0.4 },
  { x: PEN.x - 12, z: PEN.z + 3, ry: 2.2 },
  { x: PEN.x + 8, z: PEN.z + 7, ry: -2.8 },
  { x: PEN.x + 9, z: PEN.z - 6, ry: -1.2 },
  { x: PEN.x + 2, z: PEN.z + 9, ry: 3.0 },
  { x: PEN.x - 14, z: PEN.z - 7, ry: 1.0 },
  { x: PEN.x + 12, z: PEN.z, ry: -1.6 },
  { x: PEN.x + 4, z: PEN.z - 11, ry: 0 },
];

/* ---------- Missão 2: Dotã, a cova e a caravana (Gn 37:12-28) ---------- */

/** o homem que acha José andando pelo campo (Gn 37:15), perto do curral vazio */
export const MAN_SPOT: Spot = { x: PEN.x - 9, z: PEN.z + 9, ry: -2.4 };
/** Dotã: onde os irmãos se assentam a comer pão (Gn 37:25), a sudeste das tendas */
export const DOTA: Spot = { x: CANAA.x + 28, z: CANAA.z + 22 };
/** os dez irmãos em roda, em Dotã; o primeiro é Rúben, virado para quem chega */
export const DOTA_SPOTS: Spot[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + Math.PI * 0.75,
    r = i === 0 ? 4.6 : 4.2;
  return { x: DOTA.x + Math.cos(a) * r, z: DOTA.z + Math.sin(a) * r, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) };
});
/** a túnica tirada de José fica numa pedra perto dos irmãos (Gn 37:23) */
export const TUNIC_ROCK: Spot = { x: DOTA.x + 4.2, z: DOTA.z - 3.6 };
export { COVA };
/** a beira da cova, do lado de Dotã: marca amarela de onde se desce o cesto */
export const COVA_EDGE: Spot = { x: COVA.x - 2.5, z: COVA.z - 1.4, ry: 1.05 };
/** Pedrito espera na beira do caminho, entre Dotã e a cova */
export const PED2_SPOT: Spot = { x: CANAA.x + 30, z: CANAA.z + 32 };

/**
 * Caminho da caravana: vem de Gileade (nordeste) e vai para o Egito (sudoeste), passando por Dotã (Gn 37:25).
 * Pontos do caminho, do começo ao fim.
 */
export const ROAD: Spot[] = [
  { x: CANAA.x + 56, z: CANAA.z + 12 },
  { x: CANAA.x + 46, z: CANAA.z + 22 },
  { x: CANAA.x + 34, z: CANAA.z + 34 },
  { x: CANAA.x + 18, z: CANAA.z + 38 },
  { x: CANAA.x, z: CANAA.z + 37 },
  { x: CANAA.x - 18, z: CANAA.z + 36 },
  { x: CANAA.x - 34, z: CANAA.z + 33 },
  { x: CANAA.x - 50, z: CANAA.z + 26 },
];
/** comprimento acumulado do caminho em cada ponto */
export const ROAD_S: number[] = ROAD.reduce<number[]>((acc, p, i) => {
  acc.push(i ? acc[i - 1] + Math.hypot(p.x - ROAD[i - 1].x, p.z - ROAD[i - 1].z) : 0);
  return acc;
}, []);
export const ROAD_LEN = ROAD_S[ROAD_S.length - 1];
/** ponto do caminho à distância s do começo, com a direção (ry) */
export function roadAt(s: number): Spot {
  const c = Math.max(0, Math.min(ROAD_LEN, s));
  let i = 1;
  while (i < ROAD.length - 1 && ROAD_S[i] < c) i++;
  const a = ROAD[i - 1],
    b = ROAD[i],
    k = (c - ROAD_S[i - 1]) / (ROAD_S[i] - ROAD_S[i - 1] || 1);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, ry: Math.atan2(b.x - a.x, b.z - a.z) };
}
/** distância do ponto até o caminho */
export function roadD(x: number, z: number) {
  let d = Infinity;
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1],
      b = ROAD[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return d;
}
/** onde a caravana para, no caminho ao lado da cova (Gn 37:28) */
export const CARAVAN_STOP = 26;
/** os seis marcos de pedra do caminho (distância s), que a criança acende pulando em cima */
export const MARKS_S = [40, 54, 74, 88, 100, 110];
export const MARK_TOP = 1.15;
/** cada marco fica na beira do caminho, à esquerda de quem vai para o Egito (o lado das tendas, longe do portal) */
export const MARKS: Spot[] = MARKS_S.map((s) => {
  const p = roadAt(s),
    a = p.ry ?? 0;
  return { x: p.x - Math.cos(a) * 2.6, z: p.z + Math.sin(a) * 2.6 };
});
/** fim do caminho, na beira do deserto: a caravana some rumo ao Egito */
export const ROAD_END: Spot = ROAD[ROAD.length - 1];

import { CANAA, MOUND, TENTS, WHEAT } from './terrain';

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

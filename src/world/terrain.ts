import { clamp, lerp, sm } from '../engine/math';

/** Lago, Colina do Globo, nível da água e limite do acampamento (unidades = metros). */
export const LAKE = { x: -27, z: 6, r: 10 };
export const HILL = { x: 0, z: -31 };
/** altura da superfície da água */
export const WY = -0.32;
/** abaixo desta altura do fundo o personagem nada */
export const SURF = -1.25;
/** raio do acampamento */
export const EDGE = 40;

/** Elipse: centro e raios (metros). */
export interface Ell {
  x: number;
  z: number;
  rx: number;
  rz: number;
}
/** Lago Grande, a oeste do acampamento: a enseada da ilha suspensa (LAKE) se abre para ele. */
export const BIG: Ell = { x: -70, z: 4, rx: 40, rz: 37 };
/** limite do mundo em volta do Lago Grande: praia e mata na margem */
export const SHORE: Ell = { x: -70, z: 4, rx: 49, rz: 46 };
/** ilhas do Lago Grande: r = raio do topo, h = altura do topo */
export const PALM_ISLE = { x: -62, z: -15, r: 6.5, h: 1.1 };
export const LIGHT_ISLE = { x: -92, z: 16, r: 5.5, h: 1.6 };
export const ISLES = [PALM_ISLE, LIGHT_ISLE];
/** recife de coral: fundo raso e água clara, para ver do barco e mergulhar */
export const REEF = { x: -50, z: 20, r: 8 };
/** paredão da cachoeira, na margem oeste */
export const FALLS = { x: -112, z: 2 };

/*
 * Mundo 2, o Vale da Arca (docs/MUNDO_2.md): fica na mesma cena, longe a leste, e só se chega pelo portal.
 * A neblina e a visibilidade escondem um lugar do outro.
 */
export const VALE = { x: 400, z: 0 };
/** área de jogo do vale */
export const VALE_E: Ell = { x: VALE.x, z: VALE.z, rx: 74, rz: 58 };
/** pátio plano da arca (centro e meias medidas) */
export const ARK_YARD = { x: VALE.x, z: VALE.z - 4, hx: 58, hz: 16 };
/** platô da pedreira, a leste (as tábuas mais altas) */
export const LEDGE = { x: VALE.x + 46, z: VALE.z - 26, r: 8, h: 4.6 };
/** riacho raso que corta o norte do vale: z do leito em cada x */
export const creekZ = (x: number) => VALE.z - 34 + 5 * Math.sin((x - VALE.x) * 0.045);
/** o vale começa depois desta coordenada x */
const VALE_X0 = 250;

/*
 * Mundo 3, os Campos de Canaã (docs/MUNDO_3.md): na mesma cena, longe ao sul, e só se chega pelo portal.
 * Morros suaves, o acampamento de tendas de Jacó no meio, um campo de trigo ao norte e um morro a oeste.
 */
export const CANAA = { x: 0, z: 400 };
/** área de jogo dos campos */
export const CANAA_E: Ell = { x: CANAA.x, z: CANAA.z, rx: 70, rz: 56 };
/** acampamento de tendas de Jacó (plano) */
export const TENTS = { x: CANAA.x, z: CANAA.z + 8, r: 15 };
/** campo de trigo, ao norte (plano): centro e meias medidas */
export const WHEAT = { x: CANAA.x, z: CANAA.z - 26, hx: 22, hz: 10 };
/** morro a oeste, com o pano dourado no alto */
export const MOUND = { x: CANAA.x - 42, z: CANAA.z - 14, r: 7, h: 4.6 };
/** a cova vazia de Dotã (Gn 37:24), a sudeste das tendas: buraco fundo e estreito, com anel de pedras */
export const COVA = { x: CANAA.x + 42, z: CANAA.z + 32, r: 1.45, depth: 2.1 };
/** os campos começam depois desta coordenada z */
const CANAA_Z0 = 250;

/*
 * Mundo 3, o Egito (docs/MUNDO_3.md): na mesma cena, longe ao norte. Areia dourada, o rio Nilo a oeste
 * (fora da área de jogo, com as pirâmides na outra margem), o palácio ao norte, a casa de Potifar a leste,
 * os celeiros a sudeste e a cidade de casas de tijolo cru no meio. Nada de templos ou estátuas de deuses.
 */
export const EGITO = { x: 0, z: -400 };
/** área de jogo do Egito (a margem leste do Nilo é a borda oeste) */
export const EGITO_E: Ell = { x: EGITO.x, z: EGITO.z, rx: 72, rz: 58 };
/** leito do Nilo: x do meio do rio em cada z */
export const nileX = (z: number) => EGITO.x - 84 + 4 * Math.sin((z - EGITO.z) * 0.04);
/** o Egito começa antes desta coordenada z */
const EGITO_Z0 = -250;

/** distância aproximada (m) até a borda da elipse: negativa dentro */
export function ellD(x: number, z: number, e: Ell) {
  return (Math.hypot((x - e.x) / e.rx, (z - e.z) / e.rz) - 1) * Math.min(e.rx, e.rz);
}

/** distância (m) para fora da área de jogo (acampamento + margem do Lago Grande): negativa dentro */
export function worldOut(x: number, z: number) {
  if (x > VALE_X0) return ellD(x, z, VALE_E);
  if (z > CANAA_Z0) return ellD(x, z, CANAA_E);
  if (z < EGITO_Z0) return ellD(x, z, EGITO_E);
  return Math.min(Math.hypot(x, z) - EDGE, ellD(x, z, SHORE));
}

/** Altura do Vale da Arca: campo ondulado, pátio plano da arca, riacho raso, platô da pedreira e morros na borda. */
function valeH(x: number, z: number) {
  // campo sempre acima da água (só o riacho fica molhado)
  let h =
    0.5 + 0.4 * Math.sin(x * 0.13 + 0.7) * Math.cos(z * 0.11) + 0.25 * Math.sin(x * 0.05 - z * 0.08) + 0.1 * Math.sin(x * 0.47 + z * 0.39);
  const yard = Math.max(Math.abs(x - ARK_YARD.x) - ARK_YARD.hx, Math.abs(z - ARK_YARD.z) - ARK_YARD.hz);
  h *= sm(-4, 6, yard);
  // riacho: leito raso (dá para atravessar andando, sem nadar)
  const dc = Math.abs(z - creekZ(x));
  h = lerp(h, -0.95, 1 - sm(1.6, 3.6, dc));
  // platô da pedreira, com paredão
  const dl = Math.hypot(x - LEDGE.x, z - LEDGE.z);
  if (dl < LEDGE.r + 0.6) h = Math.max(h, LEDGE.h * (1 - sm(LEDGE.r - 0.6, LEDGE.r + 0.6, dl)));
  return h + sm(-3, 12, ellD(x, z, VALE_E)) * 8;
}

/** Altura dos Campos de Canaã: morros suaves, tendas e trigo no plano, o morro do pano dourado e morros na borda. */
function canaaH(x: number, z: number) {
  let h = 0.7 + 0.55 * Math.sin(x * 0.09 + 0.4) * Math.cos(z * 0.08) + 0.3 * Math.sin(x * 0.04 + z * 0.05) + 0.08 * Math.sin(x * 0.5 - z * 0.41);
  h *= sm(TENTS.r - 2, TENTS.r + 6, Math.hypot(x - TENTS.x, z - TENTS.z));
  const field = Math.max(Math.abs(x - WHEAT.x) - WHEAT.hx, Math.abs(z - WHEAT.z) - WHEAT.hz);
  h *= sm(-1, 6, field);
  const dm = Math.hypot(x - MOUND.x, z - MOUND.z);
  if (dm < MOUND.r + 0.6) h = Math.max(h, MOUND.h * (1 - sm(MOUND.r - 0.6, MOUND.r + 0.6, dm)));
  const dc = Math.hypot(x - COVA.x, z - COVA.z);
  if (dc < COVA.r + 0.4) h -= COVA.depth * (1 - sm(COVA.r - 0.3, COVA.r + 0.4, dc));
  return h + sm(-3, 12, ellD(x, z, CANAA_E)) * 8;
}

/** Altura do Egito: areia quase plana, dunas na borda leste e sul, e o vale do Nilo a oeste. */
function egitoH(x: number, z: number) {
  let h = 0.35 + 0.25 * Math.sin(x * 0.07 + 0.3) * Math.cos(z * 0.06) + 0.08 * Math.sin(x * 0.4 - z * 0.33);
  // a cidade é plana
  h *= sm(30, 46, Math.hypot(x - EGITO.x, z - EGITO.z));
  const out = ellD(x, z, EGITO_E);
  // a oeste a margem desce até o Nilo; nos outros lados sobem dunas
  const dn = x - nileX(z);
  if (dn < 26) {
    const bank = lerp(-2.6, h, sm(4, 22, Math.abs(dn)));
    return dn < 0 ? lerp(bank, 1.2 + 0.6 * Math.sin(z * 0.05), sm(-6, -30, dn)) : bank;
  }
  return h + sm(-3, 14, out) * (6 + 2 * Math.sin(x * 0.11 + z * 0.07));
}

/** Trilhas de terra: [x1, z1, x2, z2] */
export const PATHS: [number, number, number, number][] = [
  [0, 40, 0, 6],
  [0, -5, 0, -26],
  [-5, 3, -16, 6],
  [5, 3, 18, 7],
  [6, -7, 21, -19],
  [-12, -1, -30, -11],
];

export function segD(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax,
    dz = bz - az,
    t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/** distância até a trilha mais próxima */
export function pathD(x: number, z: number) {
  let d = 1e9;
  for (const p of PATHS) d = Math.min(d, segD(x, z, ...p));
  return d;
}

/** Altura do terreno: ondulação suave, clareira plana, colina, bacia do lago e borda elevada. */
export function H(x: number, z: number) {
  if (x > VALE_X0) return valeH(x, z);
  if (z > CANAA_Z0) return canaaH(x, z);
  if (z < EGITO_Z0) return egitoH(x, z);
  let n =
    0.32 * Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17) +
    0.22 * Math.sin(x * 0.07 - z * 0.11 + 0.5) +
    0.12 * Math.sin(x * 0.5 + z * 0.43);
  n *= sm(9, 19, Math.hypot(x, z - 1)) * sm(1, 3.5, pathD(x, z));
  let h = n + 3.3 * (1 - sm(8, 14, Math.hypot(x - HILL.x, z - HILL.z)));
  const dl = Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.12);
  h = lerp(h, -3.1, 1 - sm(LAKE.r - 4.5, LAKE.r + 1.2, dl));
  // Lago Grande: fundo que desce longe da margem e sobe no recife
  const inBig = -ellD(x, z, BIG);
  if (inBig > -2) {
    let floor = lerp(-3.1, -4.4, sm(6, 18, inBig));
    const dr = Math.hypot(x - REEF.x, z - REEF.z);
    floor = lerp(floor, -2.35 + 0.18 * Math.sin(x * 0.8) * Math.cos(z * 0.7), 1 - sm(REEF.r - 2, REEF.r + 5, dr));
    h = lerp(h, floor, sm(-1.5, 6, inBig));
  }
  // ilhas: topo baixo de grama e praia em volta
  for (const i of ISLES) {
    const di = Math.hypot(x - i.x, z - i.z);
    if (di > i.r + 4) continue;
    const top = i.h + 0.7 * (1 - sm(0, i.r - 1, di));
    h = lerp(h, top, 1 - sm(i.r - 1.5, i.r + 3.5, di));
  }
  h += sm(-2, 10, worldOut(x, z)) * 6;
  // paredão da cachoeira, a oeste
  const cz = Math.abs(z - FALLS.z);
  if (x < FALLS.x + 4 && cz < 34) h += 9 * sm(FALLS.x + 3, FALLS.x - 2, x) * (1 - sm(16, 32, cz));
  return h;
}

/** água funda o bastante para nadar */
export const isDeep = (x: number, z: number) => H(x, z) < SURF;

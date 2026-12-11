import { ARK_YARD, LEDGE, VALE, creekZ } from './terrain';

/*
 * Lugares fixos do Vale da Arca (Mundo 2), dados puros testados em tests/arca.test.ts.
 * A arca segue Gn 6:15 (300 x 50 x 30 côvados) na escala de 0,3 m de jogo por côvado: 90 x 15 x 9.
 */

export interface Spot {
  x: number;
  z: number;
  ry?: number;
}

export const COVADO = 0.3;
export const ARK = { x: ARK_YARD.x, z: ARK_YARD.z, len: 300 * COVADO, wid: 50 * COVADO, hgt: 30 * COVADO };
/** fileiras de tábuas do casco (uma por tábua entregue na Missão 1) */
export const ARK_ROWS = 3;
/** altura do casco com n fileiras prontas (a quilha fica sempre) */
export const hullTop = (n: number) => 0.8 + (ARK.hgt - 0.8) * (Math.min(ARK_ROWS, Math.max(0, n)) / ARK_ROWS);

/** portal de volta ao acampamento e onde a criança chega */
export const VALE_PORTAL: Spot = { x: VALE.x, z: VALE.z + 47 };
export const VALE_ARRIVE: Spot = { x: VALE.x, z: VALE.z + 32, ry: Math.PI };

/** Noé espera do lado sul da arca, perto do ponto de entrega das tábuas */
export const NOE_SPOT: Spot = { x: ARK.x + 6, z: ARK.z + ARK.wid / 2 + 4, ry: Math.PI * 0.95 };
export const DELIVERY: Spot = { x: ARK.x - 4, z: ARK.z + ARK.wid / 2 + 2.6 };

/** pilhas de tábuas: no bosque (oeste), do outro lado do riacho (norte) e no alto da pedreira (leste) */
export const STACKS: Spot[] = [
  { x: VALE.x - 54, z: VALE.z + 12 },
  { x: VALE.x - 14, z: creekZ(VALE.x - 14) - 9 },
  { x: LEDGE.x, z: LEDGE.z },
];
/** pedras para subir na pedreira: cada uma sobe um pulo */
export const LEDGE_STEPS: { x: number; z: number; top: number }[] = [
  { x: LEDGE.x - 13, z: LEDGE.z + 9, top: 1.2 },
  { x: LEDGE.x - 11, z: LEDGE.z + 6.2, top: 2.4 },
  { x: LEDGE.x - 8.6, z: LEDGE.z + 3.6, top: 3.6 },
];
/** pedras do riacho */
export const CREEK_STONES: Spot[] = [-3, 0, 3].map((d, i) => ({ x: VALE.x - 14 + (i - 1) * 1.2, z: creekZ(VALE.x - 14) + d }));

/** Pedrito: perto da proa (oeste), onde começam as medidas */
export const PED_SPOT: Spot = { x: ARK.x - ARK.len / 2 - 4, z: ARK.z + ARK.wid / 2 + 5 };
/** estacas das medidas: comprimento (proa a popa, lado sul) e largura (na popa) */
export const STAKES = {
  len: [
    { x: ARK.x - ARK.len / 2, z: ARK.z + ARK.wid / 2 + 1.5 },
    { x: ARK.x + ARK.len / 2, z: ARK.z + ARK.wid / 2 + 1.5 },
  ],
  wid: [
    { x: ARK.x + ARK.len / 2 + 1.5, z: ARK.z + ARK.wid / 2 },
    { x: ARK.x + ARK.len / 2 + 1.5, z: ARK.z - ARK.wid / 2 },
  ],
} as const;
/** andaime da altura, na proa: plataformas que sobem um pulo cada (a última na altura da arca) */
export const SCAFFOLD: { x: number; z: number; top: number }[] = Array.from({ length: 6 }, (_, i) => ({
  x: ARK.x - ARK.len / 2 - 3 - (i % 2) * 2.4,
  z: ARK.z + ARK.wid / 2 - 1.6 - i * 2.2,
  top: 1.5 * (i + 1),
}));

/** a família, cada um num canto da obra (só conversa; a Missão 1 é com Noé) */
export const FAMILY_SPOTS: Record<string, Spot> = {
  esposaNoe: { x: VALE.x + 30, z: VALE.z + 22, ry: -2.4 },
  sem: { x: ARK.x - 18, z: ARK.z + ARK.wid / 2 + 2.4, ry: Math.PI },
  esposaSem: { x: VALE.x + 34, z: VALE.z + 19, ry: -2.1 },
  cam: { x: VALE.x - 46, z: VALE.z + 16, ry: 2.2 },
  esposaCam: { x: VALE.x + 27, z: VALE.z + 26, ry: -2.8 },
  jafe: { x: ARK.x + ARK.len / 2 + 4, z: ARK.z + 3, ry: -1.6 },
  esposaJafe: { x: VALE.x + 37, z: VALE.z + 24, ry: -2.5 },
};
/** casa da família (tendas e forno), a sudeste */
export const HOME = { x: VALE.x + 33, z: VALE.z + 27 };

/* ---------- Missão 2: a arca fica pronta (Gn 6:14-16, 21) ---------- */

/** faixas do lado sul do casco que a criança cobre de betume andando com o balde (de proa a popa) */
export const PITCH_SEGS: { x: number; len: number }[] = Array.from({ length: 6 }, (_, i) => {
  const len = (ARK.len - 6) / 6;
  return { x: ARK.x - ARK.len / 2 + 3 + len * (i + 0.5), len };
});
/** a faixa só pinta com a criança encostada no casco (entre o casco e esta distância) */
export const PITCH_REACH = 3.6;
/** panela de betume, no fogo, perto da proa */
export const BUCKET: Spot = { x: ARK.x - ARK.len / 2 + 2, z: ARK.z + ARK.wid / 2 + 7 };
/** a porta fica "ao seu lado" (Gn 6:16): no lado sul, perto da popa; e onde ela espera pronta na oficina */
export const DOOR: Spot = { x: ARK.x + 18, z: ARK.z + ARK.wid / 2 + 1.8 };
export const DOOR_PICK: Spot = { x: ARK.x - 22, z: ARK.z + ARK.wid / 2 + 7 };
/** a janela de um côvado fica entre a parede e o telhado (Gn 6:16) */
export const ROOF_EAVE = ARK.hgt + COVADO;
/** Pedrito espera perto da porta (a comida entra por ela) */
export const PED2_SPOT: Spot = { x: ARK.x + 22, z: ARK.z + ARK.wid / 2 + 4.5 };
/** quem dá cada comida (Gn 6:21): feno, frutas e pão */
export const FOOD_FROM = ['esposaCam', 'esposaSem', 'esposaNoe'] as const;

/* ---------- Missão 3: os animais chegam (Gn 6:20, 7:9) ---------- */

/** com a porta aberta e deitada no chão, os animais entram por ela */
export const RAMP: Spot = { x: DOOR.x, z: ARK.z + ARK.wid / 2 + 3 };
/** o casal entra quando os dois estão perto da porta aberta */
export const RAMP_R = 4;
/** casais que a criança traz devagar até a porta: espécie e onde pastam (no campo ao sul) */
export const PAIRS: { id: 'sheep' | 'elephant' | 'giraffe'; x: number; z: number }[] = [
  { id: 'sheep', x: ARK.x - 28, z: ARK.z + 32 },
  { id: 'giraffe', x: ARK.x + 6, z: ARK.z + 40 },
  { id: 'elephant', x: ARK.x + 44, z: ARK.z + 22 },
];
/** a criança espanta os animais devagar: dentro deste raio eles se afastam dela */
export const SHOO_R = 5.5;
/** Pedrito espera no campo, perto dos animais */
export const PED3_SPOT: Spot = { x: ARK.x - 10, z: ARK.z + ARK.wid / 2 + 9 };

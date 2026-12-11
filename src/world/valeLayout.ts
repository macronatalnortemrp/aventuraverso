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

/* ---------- Missão 4: dentro da arca (Gn 7) ---------- */

/**
 * O interior da arca fica no alto, sobre o pátio (fora da vista do vale, que se esconde quando a criança entra).
 * Três andares (Gn 6:16: baixo, segundo e terceiro), ligados por escadas de degraus de um pulo pequeno.
 */
export const INSIDE = { x: ARK.x, z: ARK.z, y0: 60, len: 48, wid: 12, deckH: 4.4 };
export const deckY = (i: number) => INSIDE.y0 + i * INSIDE.deckH;
/** degraus por escada (cada um sobe menos que o passo automático do personagem) */
export const STAIR_STEPS = 11;
export const STAIR_RUN = 0.5;
export const STAIR_W = 2;
/** escada do andar i para o i+1: começa em x0 e sobe no sentido dir, encostada na parede norte */
export const stair = (i: number) => {
  const dir = i % 2 === 0 ? 1 : -1,
    end = INSIDE.x + dir * (INSIDE.len / 2 - 1.2);
  return { dir, x0: end - dir * STAIR_STEPS * STAIR_RUN, z: INSIDE.z - INSIDE.wid / 2 + 0.3 + STAIR_W / 2 };
};
/** onde a criança aparece ao entrar (andar de baixo, perto da porta) */
export const INSIDE_ARRIVE: Spot = { x: INSIDE.x + 6, z: INSIDE.z + 3.6, ry: Math.PI };
/** tarefas de cada andar: água (baixo), feno (segundo) e lamparinas (terceiro) */
export const BARREL: Spot = { x: INSIDE.x + 14, z: INSIDE.z + 4.4 };
export const TROUGH: Spot = { x: INSIDE.x - 10, z: INSIDE.z + 3.4 };
export const HAY: Spot = { x: INSIDE.x - 4, z: INSIDE.z + 4.4 };
export const MANGER: Spot = { x: INSIDE.x + 10, z: INSIDE.z + 3.4 };
export const LANTERNS: Spot[] = [-14, 0, 14].map((dx) => ({ x: INSIDE.x + dx, z: INSIDE.z + 1.5 }));
/** animais de cada andar (os grandes embaixo), encostados na parede sul */
export const STALLS: { id: 'elephant' | 'giraffe' | 'cow' | 'sheep' | 'goat' | 'rabbit'; deck: number; x: number }[] = [
  { id: 'elephant', deck: 0, x: -16 },
  { id: 'giraffe', deck: 0, x: -4 },
  { id: 'cow', deck: 0, x: 4 },
  { id: 'sheep', deck: 1, x: -16 },
  { id: 'goat', deck: 1, x: -10 },
  { id: 'rabbit', deck: 1, x: 2 },
];
/** no andar de cima: Noé perto da janela, a família e o Pedrito */
export const NOE_INSIDE: Spot = { x: INSIDE.x - 4, z: INSIDE.z - 2.4, ry: 0.4 };
export const PED4_SPOT: Spot = { x: INSIDE.x + 8, z: INSIDE.z - 1.5 };
export const FAMILY_INSIDE: Spot[] = [-18, -15.5, -13, -10.5, -8, -20, -21].map((dx, i) => ({ x: INSIDE.x + dx, z: INSIDE.z + (i % 2 ? 3.4 : 2.2), ry: Math.PI * 0.9 }));

/* ---------- Missões 5 a 7: depois da chuva, a pomba e a saída da arca (Gn 8 e 9) ---------- */

/** chegada no andar de cima, perto de Noé (Missões 5 a 7 começam dentro da arca) */
export const INSIDE_TOP_ARRIVE: Spot = { x: INSIDE.x + 2, z: INSIDE.z + 1.2, ry: Math.PI };
/** Missão 5: o que caiu na tempestade, dois por andar (onde caiu e para onde volta) */
export const FALLEN: { deck: number; kind: 'sack' | 'jar' | 'basket'; x: number; z: number; tx: number; tz: number }[] = [
  { deck: 0, kind: 'sack', x: INSIDE.x - 8, z: INSIDE.z - 0.5, tx: INSIDE.x - 9, tz: INSIDE.z - 4.9 },
  { deck: 0, kind: 'jar', x: INSIDE.x + 10, z: INSIDE.z + 0.8, tx: INSIDE.x + 12, tz: INSIDE.z - 4.9 },
  { deck: 1, kind: 'basket', x: INSIDE.x - 2, z: INSIDE.z + 0.2, tx: INSIDE.x - 3, tz: INSIDE.z - 4.9 },
  { deck: 1, kind: 'sack', x: INSIDE.x + 12, z: INSIDE.z - 1, tx: INSIDE.x + 9, tz: INSIDE.z - 4.9 },
  { deck: 2, kind: 'jar', x: INSIDE.x + 16, z: INSIDE.z + 2.6, tx: INSIDE.x + 20, tz: INSIDE.z + 4.9 },
  { deck: 2, kind: 'basket', x: INSIDE.x - 2, z: INSIDE.z + 3.4, tx: INSIDE.x + 1, tz: INSIDE.z + 4.9 },
];
/** Missão 6: a janela que Noé abre (Gn 8:6), na parede norte do andar de cima, e o poleiro da pomba */
export const WINDOW: Spot = { x: INSIDE.x + 16, z: INSIDE.z - INSIDE.wid / 2 + 1.2 };
export const PERCH: Spot = { x: INSIDE.x + 11, z: INSIDE.z - INSIDE.wid / 2 + 1.4 };
/** Missão 7: a porta, vista de dentro (andar de baixo, parede sul) */
export const DOOR_IN: Spot = { x: INSIDE.x + 18, z: INSIDE.z + INSIDE.wid / 2 - 1.2 };
/** Missão 7: o altar de pedras (Gn 8:20), o monte de pedras e onde cada casal vai pastar */
export const ALTAR: Spot = { x: ARK.x - 14, z: ARK.z + 26 };
export const STONES: Spot = { x: ARK.x - 40, z: ARK.z + 16 };
export const ALTAR_STONES = 3;
export const PASTURE_R = 4.5;
export const NOE_ALTAR: Spot = { x: ALTAR.x + 3, z: ALTAR.z - 2.4, ry: -0.9 };
export const PED7_SPOT: Spot = { x: ARK.x + 4, z: ARK.z + 30 };

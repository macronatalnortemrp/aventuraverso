import { describe, expect, test } from 'vitest';
import { ARK, ARK_ROWS, BUCKET, COVADO, DOOR, DOOR_PICK, FAMILY_SPOTS, FOOD_FROM, PAIRS, PED2_SPOT, PED3_SPOT, RAMP, RAMP_R, SHOO_R, PITCH_SEGS, ROOF_EAVE, CREEK_STONES, DELIVERY, LEDGE_STEPS, NOE_SPOT, PED_SPOT, SCAFFOLD, STACKS, STAKES, VALE_ARRIVE, VALE_PORTAL, hullTop } from '../src/world/valeLayout';
import { H, LEDGE, SURF, VALE_E, WY, creekZ, ellD, isDeep, worldOut } from '../src/world/terrain';
import { MOVE } from '../src/game/player';
import { COUNTS, newDay, complete, foundPiece } from '../src/game/days/state';
import { migrate } from '../src/persistence/save';
import { SPEAKERS } from '../src/engine/voiceText';
import { FAMILIA_NOE } from '../src/world/builders/arca';
import a1 from '../public/data/days/arca01.json';
import a2 from '../public/data/days/arca02.json';
import a3 from '../public/data/days/arca03.json';
import a4 from '../public/data/days/arca04.json';
import a5 from '../public/data/days/arca05.json';
import a6 from '../public/data/days/arca06.json';
import a7 from '../public/data/days/arca07.json';
import { BARREL, HAY, INSIDE, INSIDE_ARRIVE, LANTERNS, MANGER, NOE_INSIDE, PED4_SPOT, STAIR_RUN, STAIR_STEPS, STAIR_W, TROUGH, deckY, stair } from '../src/world/valeLayout';
import { STEP_UP } from '../src/world/colliders';
import { ALTAR, DOOR_IN, FALLEN, INSIDE_TOP_ARRIVE, NOE_ALTAR, PED7_SPOT, PERCH, STONES, WINDOW } from '../src/world/valeLayout';
import bibleData from '../public/data/content/bible-acf2007.json';

const bible: { verses: Record<string, string> } = bibleData;
/** altura que um pulo alcança (v² / 2g) */
const reach = (v: number) => (v * v) / (2 * MOVE.gravityUp);
const norm = (s: string) => s.toLowerCase().replace(/[.\s]+$/, '');

describe('Mundo 2: Vale da Arca', () => {
  test('a arca tem as medidas de Gn 6:15 (300 x 50 x 30 côvados)', () => {
    expect([ARK.len, ARK.wid, ARK.hgt].map((v) => Math.round(v / COVADO))).toEqual([300, 50, 30]);
    expect(hullTop(0)).toBeLessThan(hullTop(1));
    expect(hullTop(ARK_ROWS)).toBeCloseTo(ARK.hgt);
  });
  test('o vale fica longe do acampamento e tudo o que importa está dentro dele, em terra firme', () => {
    expect(worldOut(0, 0)).toBeLessThan(0);
    for (const s of [VALE_ARRIVE, VALE_PORTAL, NOE_SPOT, DELIVERY, PED_SPOT, ...STACKS, ...STAKES.len, ...STAKES.wid]) {
      expect(ellD(s.x, s.z, VALE_E)).toBeLessThan(-4);
      expect(H(s.x, s.z)).toBeGreaterThan(WY);
    }
    // o pátio da arca é plano
    for (const dx of [-ARK.len / 2, 0, ARK.len / 2]) expect(Math.abs(H(ARK.x + dx, ARK.z))).toBeLessThan(0.05);
  });
  test('o riacho é raso: atravessa andando, sem nadar', () => {
    for (let x = VALE_E.x - 60; x < VALE_E.x + 30; x += 5) expect(isDeep(x, creekZ(x))).toBe(false);
    expect(H(STACKS[1].x, creekZ(STACKS[1].x))).toBeLessThan(WY);
    expect(H(STACKS[1].x, creekZ(STACKS[1].x))).toBeGreaterThan(SURF);
    expect(CREEK_STONES).toHaveLength(3);
  });
  test('a pedreira e o andaime se sobem com pulos normais', () => {
    const jump = reach(MOVE.jump);
    let from = H(LEDGE_STEPS[0].x, LEDGE_STEPS[0].z);
    for (const s of LEDGE_STEPS) {
      expect(s.top - from).toBeLessThan(jump - 0.3);
      from = s.top;
    }
    expect(LEDGE.h - from).toBeLessThan(jump - 0.3);
    expect(H(STACKS[2].x, STACKS[2].z)).toBeCloseTo(LEDGE.h, 1);
    from = 0;
    for (const s of SCAFFOLD) {
      expect(s.top - from).toBeLessThan(jump - 0.3);
      from = s.top;
    }
    expect(from).toBeGreaterThanOrEqual(ARK.hgt);
  });
});

describe('Mundo 2, Missão 1: Deus avisa Noé', () => {
  test('mesmo molde de etapas, com 3 tábuas e 3 medidas', () => {
    expect(COUNTS.arca01).toEqual({ pieces: 3, ped: 3 });
    let d = complete(newDay(), 'start');
    for (const i of [2, 0, 1]) d = foundPiece(d, i, 3);
    expect(d.step).toBe('pedrito');
  });
  test('leituras curtas, do arquivo conferido, e a Voz é um trecho exato de Gn 6:18', () => {
    for (const r of Object.values(a1.readings)) {
      expect(r.keys.length).toBeLessThanOrEqual(2); // pouca leitura (pedido de 11/12/2026)
      for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    }
    expect(norm(bible.verses['Gn 6:18'])).toContain(norm(a1.globe.voice));
    for (const q of Object.values(a1.questions)) expect(q.answer).toBeLessThan(q.options.length);
  });
  test('a família toda tem fala com voz própria e o filho do meio se chama Cam', () => {
    const fam = a1.family as Record<string, { who: string; lines: string[] }>;
    for (const f of FAMILIA_NOE) {
      expect(SPEAKERS[f.nome]).toBeTruthy();
      if (f.id !== 'noe') expect(fam[f.id].who).toBe(f.nome);
    }
    expect(SPEAKERS[a1.npc.who]).toBe('noe');
    expect(JSON.stringify(a1, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a missão e aceita saves antigos', () => {
    expect(migrate({ v: 6 }).arca01).toBeNull();
    expect(migrate({ v: 7, arca01: { step: 'pedrito', got: [], ped: [1, 9] } }).arca01).toMatchObject({ step: 'pedrito', got: [0, 1, 2], ped: [1] });
  });
});

describe('Mundo 2, Missão 2: a arca fica pronta', () => {
  test('as faixas de betume cobrem o lado sul de ponta a ponta, e a janela tem um côvado', () => {
    expect(PITCH_SEGS).toHaveLength(6);
    const total = PITCH_SEGS.reduce((n, s) => n + s.len, 0);
    expect(total).toBeCloseTo(ARK.len - 6);
    expect(PITCH_SEGS[0].x - PITCH_SEGS[0].len / 2).toBeCloseTo(ARK.x - ARK.len / 2 + 3);
    expect(Math.round((ROOF_EAVE - ARK.hgt) / COVADO)).toBe(1);
  });
  test('panela, porta e Pedrito ficam no vale, em terra firme, e a porta fica do lado da arca', () => {
    for (const s of [BUCKET, DOOR, DOOR_PICK, PED2_SPOT]) {
      expect(ellD(s.x, s.z, VALE_E)).toBeLessThan(-4);
      expect(H(s.x, s.z)).toBeGreaterThan(WY);
    }
    expect(Math.abs(DOOR.x - ARK.x)).toBeLessThan(ARK.len / 2 - 3);
    expect(DOOR.z).toBeGreaterThan(ARK.z + ARK.wid / 2);
    for (const id of FOOD_FROM) expect(FAMILY_SPOTS[id]).toBeTruthy();
  });
  test('mesmo molde de etapas, com 3 tarefas e 3 comidas', () => {
    expect(COUNTS.arca02).toEqual({ pieces: 3, ped: 3 });
    expect(a2.food.give).toHaveLength(3);
    expect(a2.food.give.map((g) => g.who)).toEqual(FOOD_FROM.map((id) => (a1.family as Record<string, { who: string }>)[id].who));
    for (const g of a2.food.give) expect(SPEAKERS[g.who]).toBeTruthy();
  });
  test('leituras curtas, do arquivo conferido, e a Voz é um trecho exato de Gn 6:16', () => {
    for (const r of Object.values(a2.readings)) {
      expect(r.keys.length).toBeLessThanOrEqual(2);
      for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    }
    expect(norm(bible.verses['Gn 6:16'])).toContain(norm(a2.globe.voice));
    for (const q of Object.values(a2.questions)) expect(q.answer).toBeLessThan(q.options.length);
    expect(SPEAKERS[a2.npc.who]).toBe('noe');
    expect(JSON.stringify(a2, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a Missão 2 e aceita saves antigos', () => {
    expect(migrate({ v: 7 }).arca02).toBeNull();
    expect(migrate({ v: 8, arca02: { step: 'globe', got: [], ped: [] } }).arca02).toMatchObject({ step: 'globe', got: [0, 1, 2], ped: [0, 1, 2] });
  });
});

describe('Mundo 2, Missão 3: os animais chegam', () => {
  test('os casais pastam no campo, longe da porta, e a porta aberta fica em terra firme', () => {
    expect(PAIRS).toHaveLength(3);
    for (const s of [...PAIRS, RAMP, PED3_SPOT]) {
      expect(ellD(s.x, s.z, VALE_E)).toBeLessThan(-4);
      expect(H(s.x, s.z)).toBeGreaterThan(WY);
    }
    // nenhum casal começa perto o bastante para entrar sozinho, nem dentro do raio de quem chega pelo portal
    for (const p of PAIRS) expect(Math.hypot(p.x - RAMP.x, p.z - RAMP.z)).toBeGreaterThan(RAMP_R + SHOO_R + 4);
    expect(RAMP.z).toBeGreaterThan(ARK.z + ARK.wid / 2);
  });
  test('mesmo molde de etapas, com 3 casais e o jogo da memória (6 pares de bichos que existem no jogo)', () => {
    expect(COUNTS.arca03).toEqual({ pieces: 3, ped: 0 });
    expect(a3.memory.cards).toHaveLength(6);
    expect(new Set(a3.memory.cards.map((c) => c.id)).size).toBe(6);
  });
  test('leituras curtas, do arquivo conferido, e a Voz é um trecho exato de Gn 7:1', () => {
    for (const r of Object.values(a3.readings)) {
      expect(r.keys.length).toBeLessThanOrEqual(2);
      for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    }
    expect(norm(bible.verses['Gn 7:1'])).toContain(norm(a3.globe.voice));
    for (const q of Object.values(a3.questions)) expect(q.answer).toBeLessThan(q.options.length);
    expect(SPEAKERS[a3.npc.who]).toBe('noe');
  });
  test('o save guarda a Missão 3 e aceita saves antigos', () => {
    expect(migrate({ v: 8 }).arca03).toBeNull();
    expect(migrate({ v: 9, arca03: { step: 'globe', got: [], ped: [] } }).arca03).toMatchObject({ step: 'globe', got: [0, 1, 2], ped: [] });
  });
});

describe('Mundo 2, Missão 4: dentro da arca', () => {
  test('três andares ligados por escadas de degraus que o personagem sobe andando', () => {
    expect(deckY(2) - deckY(0)).toBeCloseTo(2 * INSIDE.deckH);
    expect(INSIDE.deckH / STAIR_STEPS).toBeLessThan(STEP_UP);
    for (const i of [0, 1]) {
      const s = stair(i),
        end = s.x0 + s.dir * STAIR_STEPS * STAIR_RUN;
      // a escada cabe dentro da arca, encostada na parede norte
      for (const x of [s.x0, end]) expect(Math.abs(x - INSIDE.x)).toBeLessThanOrEqual(INSIDE.len / 2);
      expect(s.z - STAIR_W / 2).toBeGreaterThanOrEqual(INSIDE.z - INSIDE.wid / 2);
    }
    // as duas escadas ficam em pontas opostas
    expect(stair(0).dir).toBe(-stair(1).dir);
  });
  test('tudo da missão fica dentro da arca e longe das escadas', () => {
    const inBox = (s: { x: number; z: number }) => Math.abs(s.x - INSIDE.x) < INSIDE.len / 2 - 0.5 && Math.abs(s.z - INSIDE.z) < INSIDE.wid / 2 - 0.5;
    for (const s of [INSIDE_ARRIVE, BARREL, TROUGH, HAY, MANGER, NOE_INSIDE, PED4_SPOT, ...LANTERNS]) expect(inBox(s)).toBe(true);
    for (const [s, d] of [[BARREL, 0], [TROUGH, 0], [HAY, 1], [MANGER, 1], [PED4_SPOT, 2], [NOE_INSIDE, 2]] as const) {
      for (const k of [d - 1, d]) {
        if (k < 0 || k > 1) continue;
        const st = stair(k),
          lo = Math.min(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) - 1,
          hi = Math.max(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) + 1;
        expect(s.x > lo && s.x < hi && Math.abs(s.z - st.z) < STAIR_W).toBe(false);
      }
    }
    // o interior fica bem acima do vale
    expect(INSIDE.y0).toBeGreaterThan(40);
  });
  test('mesmo molde de etapas, leituras do arquivo conferido e a Voz é um trecho exato de Gn 7:16', () => {
    expect(COUNTS.arca04).toEqual({ pieces: 3, ped: 0 });
    for (const r of Object.values(a4.readings)) {
      expect(r.keys.length).toBeLessThanOrEqual(2);
      for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    }
    expect(norm(bible.verses['Gn 7:16'])).toContain(norm(a4.globe.voice));
    for (const q of Object.values(a4.questions)) expect(q.answer).toBeLessThan(q.options.length);
    expect(SPEAKERS[a4.npc.who]).toBe('noe');
    expect(JSON.stringify(a4, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a Missão 4 e aceita saves antigos', () => {
    expect(migrate({ v: 9 }).arca04).toBeNull();
    expect(migrate({ v: 10, arca04: { step: 'pedrito', got: [1], ped: [] } }).arca04).toMatchObject({ step: 'pedrito', got: [0, 1, 2] });
  });
});

describe('Mundo 2, Missão 5: Deus se lembra de Noé', () => {
  const inBox = (s: { x: number; z: number }) => Math.abs(s.x - INSIDE.x) < INSIDE.len / 2 - 0.5 && Math.abs(s.z - INSIDE.z) < INSIDE.wid / 2 - 0.5;
  const onStairs = (s: { x: number; z: number }, d: number) =>
    [d - 1, d].some((k) => {
      if (k < 0 || k > 1) return false;
      const st = stair(k),
        lo = Math.min(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) - 1,
        hi = Math.max(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) + 1;
      return s.x > lo && s.x < hi && Math.abs(s.z - st.z) < STAIR_W;
    });
  test('duas coisas caídas em cada andar, dentro da arca e fora das escadas', () => {
    for (const d of [0, 1, 2]) expect(FALLEN.filter((f) => f.deck === d)).toHaveLength(2);
    for (const f of FALLEN) {
      expect(inBox(f)).toBe(true);
      expect(inBox({ x: f.tx, z: f.tz })).toBe(true);
      expect(onStairs(f, f.deck)).toBe(false);
    }
    expect(inBox(INSIDE_TOP_ARRIVE)).toBe(true);
  });
  test('mesmo molde de etapas, leituras do arquivo e a Voz é um trecho exato de Gn 8:1', () => {
    expect(COUNTS.arca05).toEqual({ pieces: 3, ped: 0 });
    for (const r of Object.values(a5.readings)) {
      expect(r.keys.length).toBeLessThanOrEqual(2);
      for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    }
    expect(norm(bible.verses['Gn 8:1'])).toContain(norm(a5.globe.voice));
    for (const q of Object.values(a5.questions)) expect(q.answer).toBeLessThan(q.options.length);
    expect(SPEAKERS[a5.npc.who]).toBe('noe');
    expect(JSON.stringify(a5, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a Missão 5 e aceita saves antigos', () => {
    expect(migrate({ v: 10 }).arca05).toBeNull();
    expect(migrate({ v: 11, arca05: { step: 'globe', got: [], ped: [] } }).arca05).toMatchObject({ step: 'globe', got: [0, 1, 2] });
  });
});

describe('Mundo 2, Missão 6: o corvo e a pomba', () => {
  test('a janela e o poleiro ficam no andar de cima, longe da escada que chega nele', () => {
    const st = stair(1),
      lo = Math.min(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) - 1,
      hi = Math.max(st.x0, st.x0 + st.dir * STAIR_STEPS * STAIR_RUN) + 1;
    for (const s of [WINDOW, PERCH]) {
      expect(Math.abs(s.x - INSIDE.x)).toBeLessThan(INSIDE.len / 2 - 0.5);
      expect(Math.abs(s.z - INSIDE.z)).toBeLessThan(INSIDE.wid / 2);
      expect(s.x > lo && s.x < hi).toBe(false);
    }
  });
  test('mesmo molde de etapas, leituras do arquivo e a Voz é um trecho exato de Gn 8:11', () => {
    expect(COUNTS.arca06).toEqual({ pieces: 3, ped: 0 });
    for (const r of Object.values(a6.readings)) for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    expect(norm(bible.verses['Gn 8:11'])).toContain(norm(a6.globe.voice));
    for (const q of Object.values(a6.questions)) expect(q.answer).toBeLessThan(q.options.length);
    // os fatos em ordem, cada um diferente
    expect(new Set(a6.pedrito.order).size).toBe(a6.pedrito.order.length);
    expect(SPEAKERS[a6.npc.who]).toBe('noe');
    expect(JSON.stringify(a6, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a Missão 6 e aceita saves antigos', () => {
    expect(migrate({ v: 11 }).arca06).toBeNull();
    expect(migrate({ v: 12, arca06: { step: 'skill', got: [0], ped: [] } }).arca06).toMatchObject({ step: 'skill', got: [0] });
  });
});

describe('Mundo 2, Missão 7: o arco-íris', () => {
  test('altar, pedras, Pedrito e Noé no vale, em terra firme e longe da arca e da casa', () => {
    for (const s of [ALTAR, STONES, PED7_SPOT, NOE_ALTAR]) {
      expect(ellD(s.x, s.z, VALE_E)).toBeLessThan(-4);
      expect(H(s.x, s.z)).toBeGreaterThan(WY);
      expect(Math.abs(s.z - ARK.z) > ARK.wid / 2 + 3 || Math.abs(s.x - ARK.x) > ARK.len / 2 + 3).toBe(true);
    }
    // a porta de dentro fica no andar de baixo, na parede sul, do lado da porta do vale
    expect(DOOR_IN.x).toBe(DOOR.x);
    expect(DOOR_IN.z).toBeGreaterThan(INSIDE.z);
  });
  test('mesmo molde de etapas, leituras do arquivo e a Voz é Gn 9:13', () => {
    expect(COUNTS.arca07).toEqual({ pieces: 3, ped: 0 });
    for (const r of Object.values(a7.readings)) for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    expect(norm(bible.verses['Gn 9:13'])).toContain(norm(a7.globe.voice));
    for (const q of Object.values(a7.questions)) expect(q.answer).toBeLessThan(q.options.length);
    expect(a7.pedrito.colors.map((c) => c.name)).toEqual(['vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'anil', 'violeta']);
    expect(SPEAKERS[a7.npc.who]).toBe('noe');
    expect(JSON.stringify(a7, (k, v) => (k.startsWith('_') ? undefined : v))).not.toMatch(/\bCão\b/);
  });
  test('o save guarda a Missão 7 e aceita saves antigos', () => {
    expect(migrate({ v: 12 }).arca07).toBeNull();
    expect(migrate({ v: 13, arca07: { step: 'done', got: [], ped: [] } }).arca07).toMatchObject({ step: 'done', got: [0, 1, 2] });
  });
});

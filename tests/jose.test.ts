import { describe, expect, test } from 'vitest';
import { BENJAMIM_SPOT, BROTHER_SPOTS, CANAA_ARRIVE, CANAA_PORTAL, CLOTHS, JACO_SPOT, JOSE_SPOT, MOUND_STEPS, PED_SPOT, RING_R, SHEAF_CENTER, SHEAVES, STAND, WELL, ringSpot } from '../src/world/canaaLayout';
import { CANAA_E, H, MOUND, VALE_E, WHEAT, WY, ellD, worldOut } from '../src/world/terrain';
import { MOVE } from '../src/game/player';
import { COUNTS, complete, foundPiece, newDay, pedPart } from '../src/game/days/state';
import { migrate } from '../src/persistence/save';
import { SPEAKERS } from '../src/engine/voiceText';
import { IRMAOS_NOMES, PERSONAGENS_JOSE, RETRATOS_JOSE } from '../src/world/builders/jose';
import voices from '../scripts/voices/voices.json';
import j1 from '../public/data/days/jose01.json';
import bibleData from '../public/data/content/bible-acf2007.json';

const bible: { verses: Record<string, string> } = bibleData;
/** altura que um pulo alcança (v² / 2g) */
const reach = (v: number) => (v * v) / (2 * MOVE.gravityUp);

describe('Mundo 3: Campos de Canaã', () => {
  test('os campos ficam longe do acampamento e do vale, e tudo o que importa está dentro deles, em terra firme', () => {
    expect(worldOut(0, 0)).toBeLessThan(0);
    expect(ellD(CANAA_E.x, CANAA_E.z, VALE_E)).toBeGreaterThan(100);
    for (const s of [CANAA_ARRIVE, CANAA_PORTAL, JACO_SPOT, JOSE_SPOT, STAND, BENJAMIM_SPOT, WELL, PED_SPOT, SHEAF_CENTER, ...CLOTHS, ...SHEAVES, ...BROTHER_SPOTS]) {
      expect(ellD(s.x, s.z, CANAA_E)).toBeLessThan(-4);
      expect(H(s.x, s.z)).toBeGreaterThan(WY);
    }
    // as tendas e o campo de trigo são planos
    expect(Math.abs(H(JACO_SPOT.x, JACO_SPOT.z))).toBeLessThan(0.05);
    for (const s of SHEAVES) expect(Math.abs(H(s.x, s.z))).toBeLessThan(0.05);
    expect(Math.abs(H(WHEAT.x, WHEAT.z))).toBeLessThan(0.05);
  });
  test('o morro do pano dourado se sobe com pulos normais', () => {
    const jump = reach(MOVE.jump);
    let from = H(MOUND_STEPS[0].x, MOUND_STEPS[0].z);
    for (const s of MOUND_STEPS) {
      expect(s.top - from).toBeLessThan(jump - 0.3);
      from = s.top;
    }
    expect(MOUND.h - from).toBeLessThan(jump - 0.3);
    expect(H(CLOTHS[2].x, CLOTHS[2].z)).toBeCloseTo(MOUND.h, 1);
  });
  test('os molhos ficam em roda do molho de José, cada um no seu lugar, virados para ele', () => {
    const ring = SHEAVES.map((_, i) => ringSpot(i));
    for (const r of ring) {
      expect(Math.hypot(r.x - SHEAF_CENTER.x, r.z - SHEAF_CENTER.z)).toBeCloseTo(RING_R);
      // a frente do molho (+z girado por ry) aponta para o centro
      const fx = Math.sin(r.ry ?? 0),
        fz = Math.cos(r.ry ?? 0);
      expect(fx * (SHEAF_CENTER.x - r.x) + fz * (SHEAF_CENTER.z - r.z)).toBeGreaterThan(RING_R * 0.99);
    }
    for (let i = 0; i < ring.length; i++) for (let k = i + 1; k < ring.length; k++) expect(Math.hypot(ring[i].x - ring[k].x, ring[i].z - ring[k].z)).toBeGreaterThan(2);
    // os molhos soltos ficam espalhados pelo campo, longe da roda
    for (const s of SHEAVES) expect(Math.hypot(s.x - SHEAF_CENTER.x, s.z - SHEAF_CENTER.z)).toBeGreaterThan(8);
  });
});

describe('Mundo 3, Missão 1: a túnica e os sonhos', () => {
  test('mesmo molde de etapas, com 3 panos e 6 molhos', () => {
    expect(COUNTS.jose01).toEqual({ pieces: CLOTHS.length, ped: SHEAVES.length });
    let d = complete(newDay(), 'start');
    for (const i of [1, 2, 0]) d = foundPiece(d, i, 3);
    expect(d.step).toBe('pedrito');
    for (let i = 0; i < SHEAVES.length; i++) d = pedPart(d, i, SHEAVES.length);
    expect(d.ped).toHaveLength(6);
  });
  test('o save guarda e migra a missão', () => {
    expect(migrate({}).jose01).toBeNull();
    expect(migrate({ v: 13, jose01: { step: 'done', got: [], ped: [] } }).jose01).toMatchObject({ step: 'done', got: [0, 1, 2] });
  });
  test('as leituras e o sonho vêm da ACF conferida: o sonho das estrelas é um trecho exato de Gn 37:9', () => {
    for (const r of Object.values(j1.readings)) for (const k of r.keys) expect(bible.verses[k]).toBeTruthy();
    expect(bible.verses['Gn 37:3']).toMatch(/túnica de várias cores/);
    expect(bible.verses['Gn 37:7']).toMatch(/se inclinavam ao meu molho/);
    const line = j1.dream.lines[j1.dream.lines.length - 1].replace(/^Eis/, 'eis').replace(/\.$/, '');
    expect(bible.verses['Gn 37:9']).toContain(line);
    // em Gn 37 Deus não fala: a cena final não põe palavras na boca da Voz
    expect(j1.globe.voice).toBe('');
  });
  test('cada pessoa que fala tem voz e retrato, e os nomes são os da ACF', () => {
    for (const who of ['Jacó', 'José', j1.dream.who, ...Object.values(j1.people).map((p) => p.who)]) {
      const v = SPEAKERS[who];
      expect(v, who).toBeTruthy();
      expect((voices as Record<string, unknown>)[v], who).toBeTruthy();
    }
    for (const p of Object.values(j1.people)) expect(RETRATOS_JOSE.some((r) => r.nome === p.who), p.who).toBe(true);
    // Gn 35:23-26: os dez irmãos mais velhos
    expect(IRMAOS_NOMES).toEqual(['Rúben', 'Simeão', 'Levi', 'Judá', 'Issacar', 'Zebulom', 'Dã', 'Naftali', 'Gade', 'Aser']);
    for (const n of IRMAOS_NOMES) expect(SPEAKERS[n]).toBe('irmaos');
    expect(PERSONAGENS_JOSE.map((p) => p.nome)).toContain('Benjamim');
  });
  test('as falas são curtas (pouca leitura) e as perguntas têm a resposta certa entre as opções', () => {
    const lines = [...j1.start.lines, ...j1.npc.hello, ...j1.pedrito.call, ...j1.pedrito.after, ...j1.dream.lines, ...j1.globe.after];
    for (const l of lines) expect(l.length, l).toBeLessThan(110);
    for (const q of Object.values(j1.questions)) {
      expect(q.options[q.answer]).toBeTruthy();
      expect(q.options).toHaveLength(3);
    }
  });
});

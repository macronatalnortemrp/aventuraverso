import { describe, expect, test } from 'vitest';
import bible from '../public/data/content/bible-acf2007.json';
import day01 from '../public/data/days/day01.json';

/* O texto bíblico vem de arquivo, nunca escrito à mão: aqui só se confere a forma do arquivo. */
const verses: Record<string, string> = bible.verses;

describe('texto bíblico (ACF 2007)', () => {
  test('tem os 34 versículos de Gn 1:1 a 2:3 e os dos Mundos 2 e 3, com a fonte registrada', () => {
    const eden = [...Array.from({ length: 31 }, (_, i) => `Gn 1:${i + 1}`), 'Gn 2:1', 'Gn 2:2', 'Gn 2:3'];
    const arca = ['Gn 6:14', 'Gn 6:15', 'Gn 6:16', 'Gn 6:18', 'Gn 6:20', 'Gn 6:21', 'Gn 6:22', 'Gn 7:1', 'Gn 7:7', 'Gn 7:9', 'Gn 7:16', 'Gn 7:17', 'Gn 8:1', 'Gn 8:2', 'Gn 8:4', 'Gn 8:5', 'Gn 8:9', 'Gn 8:11', 'Gn 8:12', 'Gn 8:16', 'Gn 9:13', 'Gn 9:15'];
    const jose = ['Gn 37:3', 'Gn 37:7', 'Gn 37:9', 'Gn 37:13', 'Gn 37:15', 'Gn 37:16', 'Gn 37:17', 'Gn 37:24', 'Gn 37:28', 'Gn 39:2'];
    const keys = [...eden, ...arca, ...jose];
    expect(Object.keys(verses)).toEqual(keys);
    expect(bible.status).toMatch(/Gn 6:14, 6:15, 6:16, 6:18, 6:20, 6:21, 6:22, 7:1, 7:7, 7:9, 7:16 e 7:17/); // conferidos pelo responsável em 11/12/2026
    for (const k of keys) expect(verses[k].trim().length).toBeGreaterThan(10);
    expect(bible.translation).toMatch(/Corrigida Fiel/);
    expect(bible.source).toMatch(/sha256 [0-9a-f]{64}/);
  });
  test('toda leitura do Dia 1 encontra os seus versículos', () => {
    for (const r of Object.values<{ keys: string[] }>(day01.readings)) for (const k of r.keys) expect(verses[k]).toBeTruthy();
  });
});

import type { CanvasGame } from './task';
import { sfx } from '../engine/audio';

/*
 * Minijogos de canvas do Mundo 2 (Arca de Noé). Desenho simples, sem tempo limite e sem perder:
 * - windGame (Missão 5): a criança sopra o vento (Gn 8:1), a água baixa e ela marca os cumes dos montes (Gn 8:5);
 *   no fim a arca repousa sobre o monte mais alto (Gn 8:4).
 * - doveGame (Missão 6): voo planado da pomba sobre as águas; na primeira saída não há onde pousar (Gn 8:9),
 *   na segunda ela traz a folha de oliveira (Gn 8:11).
 */

const W = 480,
  H = 270;

export interface WindText {
  start: string;
  blow: string;
  peak: string;
  more: string;
  rest: string;
  button: string;
}

function ark(g: CanvasRenderingContext2D, x: number, y: number, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#7a4a26';
  g.beginPath();
  g.moveTo(-34, -10);
  g.lineTo(34, -10);
  g.lineTo(26, 6);
  g.lineTo(-26, 6);
  g.closePath();
  g.fill();
  g.fillStyle = '#9a6234';
  g.fillRect(-22, -22, 44, 12);
  g.fillStyle = '#5a3418';
  g.beginPath();
  g.moveTo(-26, -22);
  g.lineTo(0, -30);
  g.lineTo(26, -22);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffd27a';
  g.fillRect(-16, -19, 32, 3);
  g.restore();
}

function cloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, 18 * s, 0, Math.PI * 2);
  g.arc(x + 20 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
  g.arc(x + 42 * s, y, 17 * s, 0, Math.PI * 2);
  g.fill();
}

function sea(g: CanvasRenderingContext2D, y: number, t: number, c1 = '#3f86c4', c2 = '#2a5f96') {
  const gr = g.createLinearGradient(0, y, 0, H);
  gr.addColorStop(0, c1);
  gr.addColorStop(1, c2);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x * 0.05 + t * 2) * 3);
  g.lineTo(W, H);
  g.closePath();
  g.fill();
}

/** Missão 5: soprar o vento e achar os cumes dos montes */
export function windGame(tx: WindText): CanvasGame {
  // montes: x do pico, altura do pico (y menor = mais alto) e largura
  const peaks = [
    { x: 110, top: 150, w: 120, marked: false },
    { x: 360, top: 128, w: 140, marked: false },
    { x: 240, top: 92, w: 170, marked: false },
  ];
  const clouds = [0, 1, 2, 3, 4].map((i) => ({ x: i * 100 - 20, y: 30 + (i % 2) * 16, s: 1 + (i % 3) * 0.2 }));
  let level = 0, // 0 = tudo coberto; 1 = águas baixas
    want = 0,
    swipe = 0,
    lastX = 0,
    gusts = 0,
    t = 0,
    msg = tx.start,
    good = false,
    rest = 0, // 0 a 1: a arca vai até o monte mais alto
    finished = false,
    sparks: { x: number; y: number; life: number }[] = [];
  const waterY = () => 88 + level * 120; // a água começa acima de todos os montes
  const emerged = () => peaks.filter((p) => p.top < waterY() - 6);
  const gust = () => {
    if (want >= 1) return;
    gusts++;
    want = Math.min(1, want + 0.22);
    sfx('whoosh');
    for (const c of clouds) c.x += 60;
    msg = tx.blow;
  };
  const allMarked = () => peaks.every((p) => p.marked);
  return {
    size: [W, H],
    button: tx.button,
    press: gust,
    down(x, y) {
      lastX = x;
      swipe = 0;
      // tocar num cume que apareceu
      for (const p of emerged()) {
        if (!p.marked && Math.abs(x - p.x) < 36 && y > p.top - 30 && y < waterY()) {
          p.marked = true;
          sfx('coin');
          sparks.push({ x: p.x, y: p.top - 8, life: 1 });
          msg = allMarked() ? tx.rest : tx.peak;
          good = allMarked();
          return;
        }
      }
    },
    move(x) {
      swipe += Math.abs(x - lastX);
      lastX = x;
      if (swipe > W * 0.45) {
        swipe = 0;
        gust();
      }
    },
    step(dt) {
      t += dt;
      level += (want - level) * Math.min(1, dt * 1.2);
      for (const c of clouds) c.x += dt * (8 + gusts * 4);
      for (const s of sparks) s.life -= dt * 0.8;
      sparks = sparks.filter((s) => s.life > 0);
      const unmarked = emerged().filter((p) => !p.marked).length;
      if (!good && unmarked > 0 && msg === tx.blow && level > want - 0.05) msg = tx.more;
      if (allMarked() && level > 0.75) {
        if (want < 1) want = 1;
        rest = Math.min(1, rest + dt * 0.5);
        if (rest >= 1 && !finished) {
          finished = true;
          sfx('yay');
        }
      }
    },
    draw(g) {
      const k = level;
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `rgb(${90 + k * 60},${104 + k * 90},${122 + k * 110})`);
      sky.addColorStop(1, `rgb(${150 + k * 60},${160 + k * 70},${170 + k * 70})`);
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      // o sol aparece quando as nuvens vão embora
      g.globalAlpha = Math.max(0, k - 0.3);
      g.fillStyle = '#ffe28a';
      g.beginPath();
      g.arc(420, 46, 22, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      // montes
      for (const p of peaks) {
        g.fillStyle = '#6f7d5a';
        g.beginPath();
        g.moveTo(p.x - p.w, H);
        g.lineTo(p.x, p.top);
        g.lineTo(p.x + p.w, H);
        g.closePath();
        g.fill();
        g.fillStyle = '#8a9a6e';
        g.beginPath();
        g.moveTo(p.x - 18, p.top + 14);
        g.lineTo(p.x, p.top);
        g.lineTo(p.x + 18, p.top + 14);
        g.closePath();
        g.fill();
        if (p.marked) {
          g.fillStyle = '#5a3418';
          g.fillRect(p.x - 1, p.top - 22, 3, 22);
          g.fillStyle = '#ffd23f';
          g.beginPath();
          g.moveTo(p.x + 2, p.top - 22);
          g.lineTo(p.x + 18, p.top - 16);
          g.lineTo(p.x + 2, p.top - 10);
          g.fill();
        } else if (p.top < waterY() - 6) {
          // brilho para chamar o toque
          g.strokeStyle = `rgba(255,240,170,${0.5 + Math.sin(t * 5) * 0.4})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(p.x, p.top + 6, 20, 0, Math.PI * 2);
          g.stroke();
        }
      }
      const wy = waterY();
      // a arca boia e, no fim, repousa sobre o monte mais alto
      const top = peaks[2],
        bx = 300 + (top.x - 300) * rest,
        by = (1 - rest) * (wy - 4 + Math.sin(t * 1.6) * 2) + rest * (top.top - 4);
      sea(g, wy, t);
      ark(g, bx, by, 0.9);
      for (const c of clouds) cloud(g, ((c.x % (W + 140)) + W + 140) % (W + 140) - 100, c.y, c.s, `rgba(${110 + k * 120},${118 + k * 120},${128 + k * 120},${0.95 - k * 0.5})`);
      for (const s of sparks) {
        g.fillStyle = `rgba(255,236,150,${s.life})`;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + t * 2,
            r = (1 - s.life) * 26;
          g.beginPath();
          g.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    },
    msg: () => msg,
    good: () => good,
    done: () => finished,
    peek: () => ({ level, want, rest, finished, t, marked: peaks.filter((p) => p.marked).length }),
  };
}

export interface DoveText {
  start: string;
  splash: string;
  breeze: string;
  end: string;
  button: string;
  leaf?: string;
}

/** Missão 6: voo da pomba. mode 'search': não acha onde pousar e volta; 'leaf': pega a folha de oliveira. */
export function doveGame(mode: 'search' | 'leaf', tx: DoveText): CanvasGame {
  const sea0 = mode === 'leaf' ? 214 : 206;
  const LEN = mode === 'leaf' ? 1900 : 1700; // distância do voo (cerca de 20 s)
  const SPEED = 92;
  let y = 120,
    vy = 0,
    flapHold = false,
    flapT = 0,
    wing = 0,
    dist = 0,
    t = 0,
    msg = tx.start,
    good = false,
    got = 0,
    hasLeaf = false,
    finished = false,
    endT = 0,
    splashT = 0;
  // brisas para pegar (só diversão)
  const breezes = Array.from({ length: 9 }, (_, i) => ({ x: 380 + i * 160, y: 70 + ((i * 53) % 110), got: false }));
  // na segunda saída: o monte com a oliveira, no fim do caminho
  const tree = { x: LEN + 260, top: sea0 - 46 };
  const leaf = () => ({ x: tree.x - dist + 4, y: tree.top - 34 });
  const flap = () => {
    if (finished) return;
    vy = -128;
    wing = 1;
    sfx('whoosh');
  };
  return {
    size: [W, H],
    button: tx.button,
    press() {
      flapHold = true;
      flapT = 0.3;
      flap();
    },
    release() {
      flapHold = false;
    },
    down() {
      flapHold = true;
      flapT = 0.3;
      flap();
    },
    up() {
      flapHold = false;
    },
    step(dt) {
      t += dt;
      if (finished) {
        endT += dt;
        return;
      }
      // voo planado: cai devagar; cada batida de asas sobe
      if (flapHold) {
        flapT -= dt;
        if (flapT <= 0) {
          flapT = 0.32;
          flap();
        }
      }
      vy = Math.min(70, vy + 150 * dt);
      y += vy * dt;
      wing = Math.max(0, wing - dt * 3);
      if (y < 34) {
        y = 34;
        vy = Math.max(vy, 20);
      }
      if (y > sea0 - 12) {
        // encostou na água: pula de volta, sem perder nada
        y = sea0 - 12;
        vy = -120;
        splashT = 1;
        msg = tx.splash;
        sfx('splash');
      }
      splashT = Math.max(0, splashT - dt);
      const stop = mode === 'leaf' && !hasLeaf ? tree.x - 120 : LEN;
      if (dist < stop) dist = Math.min(stop, dist + SPEED * dt);
      for (const b of breezes) {
        const bx = b.x - dist;
        if (!b.got && Math.abs(bx - 120) < 20 && Math.abs(b.y - y) < 22) {
          b.got = true;
          got++;
          sfx('coin');
          msg = tx.breeze;
        }
      }
      if (mode === 'leaf' && !hasLeaf) {
        const l = leaf();
        if (Math.abs(l.x - 120) < 26 && Math.abs(l.y - y) < 26) {
          hasLeaf = true;
          good = true;
          msg = tx.end;
          sfx('yay');
          finished = true;
        } else if (dist >= stop) msg = tx.leaf ?? msg;
      }
      if (mode === 'search' && dist >= LEN) {
        good = true;
        msg = tx.end;
        finished = true;
      }
    },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, 0, H);
      if (mode === 'leaf') {
        sky.addColorStop(0, '#7fb8ea');
        sky.addColorStop(1, '#d8ecf8');
      } else {
        sky.addColorStop(0, '#8fa3b8');
        sky.addColorStop(1, '#cdd8e2');
      }
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      if (mode === 'leaf') {
        g.fillStyle = '#ffe28a';
        g.beginPath();
        g.arc(400, 50, 20, 0, Math.PI * 2);
        g.fill();
      }
      // nuvens ao longe (andam mais devagar)
      for (let i = 0; i < 6; i++) cloud(g, ((i * 140 - dist * 0.3) % (W + 160) + W + 160) % (W + 160) - 100, 30 + (i % 3) * 14, 0.8, 'rgba(255,255,255,0.75)');
      // a arca fica para trás
      ark(g, 60 - dist, sea0 - 6 + Math.sin(t * 1.6) * 2, 1.1);
      // o monte com a oliveira
      if (mode === 'leaf') {
        const tx0 = tree.x - dist;
        if (tx0 < W + 140) {
          g.fillStyle = '#6f8a52';
          g.beginPath();
          g.moveTo(tx0 - 120, sea0 + 10);
          g.lineTo(tx0, tree.top);
          g.lineTo(tx0 + 120, sea0 + 10);
          g.closePath();
          g.fill();
          g.fillStyle = '#6a4a2a';
          g.fillRect(tx0 - 3, tree.top - 26, 6, 26);
          g.fillStyle = '#7a9a4a';
          g.beginPath();
          g.arc(tx0, tree.top - 30, 18, 0, Math.PI * 2);
          g.arc(tx0 - 14, tree.top - 22, 12, 0, Math.PI * 2);
          g.arc(tx0 + 14, tree.top - 22, 12, 0, Math.PI * 2);
          g.fill();
          if (!hasLeaf) {
            const l = leaf();
            g.save();
            g.translate(l.x, l.y + Math.sin(t * 3) * 3);
            g.rotate(-0.5);
            g.fillStyle = '#4f8a2a';
            g.beginPath();
            g.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
            g.fill();
            g.restore();
            g.strokeStyle = `rgba(255,240,170,${0.5 + Math.sin(t * 5) * 0.4})`;
            g.lineWidth = 3;
            g.beginPath();
            g.arc(l.x, l.y, 20, 0, Math.PI * 2);
            g.stroke();
          }
        }
      }
      sea(g, sea0, t, mode === 'leaf' ? '#4a94cf' : '#3f7fb4', '#285f92');
      // brisas
      for (const b of breezes) {
        const bx = b.x - dist;
        if (b.got || bx < -20 || bx > W + 20) continue;
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(bx, b.y, 9, 0.2, Math.PI * 1.6);
        g.stroke();
        g.beginPath();
        g.arc(bx + 6, b.y + 3, 5, 0.2, Math.PI * 1.6);
        g.stroke();
      }
      // a pomba
      const dy = finished ? y - Math.sin(Math.min(1, endT) * Math.PI) * 6 : y;
      g.save();
      g.translate(120 + (finished && mode === 'search' ? -endT * 60 : 0), dy);
      if (finished && mode === 'search') g.scale(-1, 1); // volta para a arca
      g.rotate(Math.max(-0.4, Math.min(0.4, vy / 300)));
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#2a3a4a';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(14, -6, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#f2a93b';
      g.beginPath();
      g.moveTo(19, -6);
      g.lineTo(26, -4);
      g.lineTo(19, -2);
      g.fill();
      g.fillStyle = '#2a3a4a';
      g.beginPath();
      g.arc(16, -8, 1.5, 0, Math.PI * 2);
      g.fill();
      // asa (bate quando a criança toca)
      g.fillStyle = '#eef3f8';
      g.beginPath();
      g.moveTo(-4, -2);
      g.lineTo(6, -2);
      g.lineTo(-6, -2 - 16 * (0.3 + wing * 0.7) * (Math.sin(t * 18) * 0.5 + 0.5 + wing));
      g.closePath();
      g.fill();
      g.stroke();
      if (hasLeaf) {
        g.fillStyle = '#4f8a2a';
        g.beginPath();
        g.ellipse(28, -2, 8, 3.5, 0.4, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      if (splashT > 0) {
        g.fillStyle = `rgba(255,255,255,${splashT})`;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.arc(120 + (i - 2) * 8, sea0 - 4 - splashT * 10 * (1 - Math.abs(i - 2) / 3), 3, 0, Math.PI * 2);
          g.fill();
        }
      }
      // brisas pegas e quanto falta
      g.fillStyle = 'rgba(23,45,73,0.75)';
      g.fillRect(8, 8, 128, 20);
      g.fillStyle = '#ffffff';
      g.font = 'bold 13px sans-serif';
      g.fillText(`Brisas: ${got}`, 16, 23);
      const k = Math.min(1, dist / (mode === 'leaf' ? tree.x - 120 : LEN));
      g.fillStyle = 'rgba(23,45,73,0.5)';
      g.fillRect(W - 128, 12, 116, 10);
      g.fillStyle = '#ffd23f';
      g.fillRect(W - 128, 12, 116 * k, 10);
    },
    msg: () => msg,
    good: () => good,
    done: () => finished && endT > (mode === 'search' ? 1.2 : 0.6),
    peek: () => ({ y, leafY: tree.top - 34, dist, hasLeaf }),
  };
}

/* ---------- Mundo 3, Missão 1: montar a túnica de José (Gn 37:3) ---------- */

export interface TunicText {
  start: string;
  /** a cor arrastada não é a da faixa (texto com {cor}) */
  wrong: string;
  sewn: string;
  done: string;
  button: string;
}

const TUNIC_RED = '#c8322e',
  TUNIC_BLUE = '#2f6fc0',
  TUNIC_GOLD = '#e8b83a';

/**
 * A criança arrasta as cores (vermelho e azul) para as faixas da túnica, de cima a baixo; o filete dourado
 * aparece sozinho entre duas cores costuradas (pedido do responsável, 13/12/2026). Também dá para tocar
 * numa cor e depois na faixa, ou usar o botão, que costura a próxima faixa. Sem tempo e sem perder.
 */
export function tunicGame(tx: TunicText): CanvasGame {
  const N = 6,
    x0 = 165,
    sw = 30,
    top = 54,
    bot = 236;
  const slots = Array.from({ length: N }, (_, i) => ({ x: x0 + i * (sw + 4), color: i % 2 ? TUNIC_BLUE : TUNIC_RED, sewn: false, pop: 0 }));
  const chips = [
    { x: 52, y: 120, color: TUNIC_RED, name: 'vermelho' },
    { x: 52, y: 190, color: TUNIC_BLUE, name: 'azul' },
  ];
  let held: (typeof chips)[number] | null = null,
    hx = 0,
    hy = 0,
    moved = false,
    msg = tx.start,
    good = false,
    t = 0,
    endT = 0;
  const count = () => slots.filter((s) => s.sewn).length;
  const sew = (s: (typeof slots)[number]) => {
    s.sewn = true;
    s.pop = 1;
    sfx('coin');
    good = count() === N;
    msg = good ? tx.done : tx.sewn;
  };
  const slotAt = (x: number, y: number) => slots.find((s) => x > s.x - 8 && x < s.x + sw + 8 && y > top - 10 && y < bot + 10 && !s.sewn) ?? null;
  const tryDrop = (x: number, y: number) => {
    const s = slotAt(x, y);
    if (!s || !held) return false;
    if (s.color === held.color) sew(s);
    else {
      sfx('ui');
      msg = tx.wrong.replace('{cor}', held.name);
    }
    return true;
  };
  return {
    size: [W, H],
    button: tx.button,
    press() {
      const s = slots.find((x) => !x.sewn);
      if (s) sew(s);
    },
    down(x, y) {
      moved = false;
      const c = chips.find((c) => Math.hypot(x - c.x, y - c.y) < 34);
      if (c) {
        held = c;
        hx = x;
        hy = y;
        return;
      }
      // tocou numa cor antes e agora toca na faixa
      if (held && tryDrop(x, y)) held = null;
    },
    move(x, y) {
      if (!held) return;
      moved = true;
      hx = x;
      hy = y;
    },
    up() {
      if (held && moved) {
        tryDrop(hx, hy);
        held = null;
      }
    },
    step(dt) {
      t += dt;
      for (const s of slots) s.pop = Math.max(0, s.pop - dt * 2.5);
      if (good) endT += dt;
    },
    draw(g) {
      g.fillStyle = '#f3e6c8';
      g.fillRect(0, 0, W, H);
      // a túnica: mangas e corpo brancos
      g.fillStyle = '#fbf7ec';
      g.strokeStyle = '#b89a6a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x0 - 70, top + 6);
      g.lineTo(x0 - 6, top - 8);
      g.lineTo(x0 + N * (sw + 4) + 2, top - 8);
      g.lineTo(x0 + N * (sw + 4) + 66, top + 6);
      g.lineTo(x0 + N * (sw + 4) + 60, top + 52);
      g.lineTo(x0 + N * (sw + 4) + 6, top + 44);
      g.lineTo(x0 + N * (sw + 4) + 16, bot + 6);
      g.lineTo(x0 - 20, bot + 6);
      g.lineTo(x0 - 10, top + 44);
      g.lineTo(x0 - 64, top + 52);
      g.closePath();
      g.fill();
      g.stroke();
      // faixas: tracejadas até serem costuradas
      for (const s of slots) {
        const grow = 1 + s.pop * 0.12;
        if (s.sewn) {
          g.fillStyle = s.color;
          g.fillRect(s.x - (sw * (grow - 1)) / 2, top - 4, sw * grow, bot - top + 8);
        } else {
          g.save();
          g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4);
          g.setLineDash([6, 5]);
          g.strokeStyle = s.color;
          g.lineWidth = 3;
          g.strokeRect(s.x + 2, top, sw - 4, bot - top);
          g.restore();
        }
      }
      // filete dourado sempre entre duas cores costuradas, e nas bordas
      for (let i = 0; i < N - 1; i++)
        if (slots[i].sewn && slots[i + 1].sewn) {
          g.fillStyle = TUNIC_GOLD;
          g.fillRect(slots[i].x + sw - 1, top - 4, 6, bot - top + 8);
        }
      if (slots[0].sewn) {
        g.fillStyle = TUNIC_GOLD;
        g.fillRect(slots[0].x - 6, top - 4, 6, bot - top + 8);
      }
      if (slots[N - 1].sewn) {
        g.fillStyle = TUNIC_GOLD;
        g.fillRect(slots[N - 1].x + sw, top - 4, 6, bot - top + 8);
      }
      // mangas ganham as cores quando tudo fica pronto
      if (good) {
        for (const [x, c] of [[x0 - 54, TUNIC_RED], [x0 + N * (sw + 4) + 30, TUNIC_RED]] as const) {
          g.fillStyle = c;
          g.fillRect(x, top + 8, 24, 36);
          g.fillStyle = TUNIC_GOLD;
          g.fillRect(x, top + 40, 24, 6);
        }
        g.fillStyle = 'rgba(255,240,170,' + Math.max(0, 0.5 - endT * 0.4) + ')';
        g.fillRect(0, 0, W, H);
      }
      // cores para arrastar
      for (const c of chips) {
        const lifted = held === c && moved;
        g.fillStyle = 'rgba(0,0,0,.15)';
        g.beginPath();
        g.arc(c.x + 3, c.y + 4, 30, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = c.color;
        g.beginPath();
        g.arc(c.x, c.y, held === c ? 33 : 30, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = TUNIC_GOLD;
        g.lineWidth = 4;
        g.stroke();
        if (lifted) {
          g.globalAlpha = 0.85;
          g.fillStyle = c.color;
          g.fillRect(hx - sw / 2, hy - 40, sw, 80);
          g.globalAlpha = 1;
        }
      }
      g.fillStyle = '#5a4630';
      g.font = 'bold 15px sans-serif';
      g.textAlign = 'center';
      g.fillText(`${count()} / ${N}`, x0 + (N * (sw + 4)) / 2, bot + 28);
    },
    msg: () => msg,
    good: () => good,
    done: () => good && endT > 0.9,
    peek: () => ({ sewn: count(), total: N }),
  };
}

export interface RopeText {
  start: string;
  /** o cesto balança demais enquanto desce */
  swing: string;
  /** bateu numa pedra da parede */
  bump: string;
  /** voltou a descer com calma */
  calm: string;
  done: string;
  button: string;
}

/**
 * Mundo 3, Missão 2: a criança desce pela corda um cesto com pão e água até José, no fundo da cova vazia
 * (Gn 37:24). Segurar o botão (ou o desenho) desce o cesto; descendo, ele balança; soltando, ele para de
 * balançar. Pedras saem das paredes: se o cesto bate, ele sobe um pouco e balança, sem perder nada.
 */
export function ropeGame(tx: RopeText): CanvasGame {
  const PX = 240,
    PY = 26,
    WL = 150,
    WR = 330,
    TOP = 44,
    BOT = 250,
    BW = 36,
    BH = 24,
    SWAY = 14,
    CALM = 22,
    END = 196; // comprimento da corda quando o cesto chega às mãos de José
  // pedras: lado, altura (y) e até onde entram na cova (x)
  const ledges = [
    { side: -1, y: 98, x: 208 },
    { side: 1, y: 150, x: 276 },
    { side: -1, y: 200, x: 204 },
  ];
  let L = 26,
    A = 4, // quanto o cesto balança (px)
    ph = 0,
    th = 0,
    t = 0,
    holding = false,
    bumps = 0,
    bumpT = 0,
    msg = tx.start,
    good = false,
    endT = 0;
  const bx = () => PX + L * Math.sin(th);
  const by = () => PY + L * Math.cos(th);
  const place = () => (th = Math.asin(Math.max(-0.9, Math.min(0.9, (A * Math.sin(ph)) / L))));
  const hit = () => {
    const x = bx(),
      y = by() + BH / 2;
    for (const l of ledges) {
      if (Math.abs(y - l.y) > 5) continue;
      if (l.side < 0 ? x - BW / 2 < l.x : x + BW / 2 > l.x) return l;
    }
    return null;
  };
  return {
    size: [W, H],
    button: tx.button,
    press: () => (holding = true),
    release: () => (holding = false),
    down: () => (holding = true),
    up: () => (holding = false),
    step(dt) {
      t += dt;
      bumpT = Math.max(0, bumpT - dt);
      ph += Math.sqrt(600 / Math.max(30, L)) * dt;
      if (good) {
        endT += dt;
        A *= 0.9;
        place();
        return;
      }
      // descendo, o cesto balança cada vez mais; parado, ele se acalma
      if (holding && bumpT <= 0) {
        L = Math.min(END, L + 40 * dt);
        A = Math.min(60, A + SWAY * dt);
      } else A = Math.max(3, A - CALM * dt);
      place();
      const l = hit();
      if (l) {
        bumps++;
        bumpT = 0.6;
        sfx('ui');
        L = Math.max(26, L - 16);
        A = Math.min(60, A + 8);
        msg = tx.bump;
      } else if (holding && A > 16 && bumpT <= 0) msg = tx.swing;
      else if (holding && bumpT <= 0 && msg !== tx.start) msg = tx.calm;
      if (L >= END) {
        good = true;
        sfx('yay');
        msg = tx.done;
      }
    },
    draw(g) {
      // chão de Canaã em volta da boca da cova
      g.fillStyle = '#e8d6a8';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#86b55c';
      g.fillRect(0, 0, W, 14);
      // paredes de terra e o fundo escuro da cova
      g.fillStyle = '#9a7a52';
      g.fillRect(WL - 40, TOP - 6, 40, BOT - TOP + 20);
      g.fillRect(WR, TOP - 6, 40, BOT - TOP + 20);
      const gr = g.createLinearGradient(0, TOP, 0, BOT);
      gr.addColorStop(0, '#5a4632');
      gr.addColorStop(1, '#2e2218');
      g.fillStyle = gr;
      g.fillRect(WL, TOP, WR - WL, BOT - TOP + 14);
      g.fillStyle = '#a9a59a';
      for (const x of [WL - 44, WR - 4]) for (let k = 0; k < 3; k++) g.fillRect(x + k * 16, TOP - 14, 14, 10);
      // pedras que saem das paredes
      for (const l of ledges) {
        g.fillStyle = '#8a857a';
        const x0 = l.side < 0 ? WL : l.x,
          x1 = l.side < 0 ? l.x : WR;
        g.fillRect(x0, l.y, x1 - x0, 14);
        g.fillStyle = '#a9a59a';
        g.fillRect(x0, l.y, x1 - x0, 4);
      }
      // José no fundo, com os braços para cima quando o cesto chega perto
      const jx = PX,
        jy = BOT - 2,
        near = L > END - 40;
      g.fillStyle = '#f6f1e4';
      g.fillRect(jx - 13, jy - 42, 26, 42);
      g.fillStyle = '#c8322e';
      g.fillRect(jx - 13, jy - 26, 26, 5);
      g.fillStyle = '#c68a62';
      g.beginPath();
      g.arc(jx, jy - 52, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a2414';
      g.fillRect(jx - 10, jy - 63, 20, 6);
      g.fillStyle = '#f6f1e4';
      for (const s of [-1, 1]) {
        g.save();
        g.translate(jx + s * 12, jy - 38);
        g.rotate(s * (near ? -2.6 : -0.3));
        g.fillRect(-3, 0, 6, 20);
        g.restore();
      }
      // a corda e o cesto
      const x = bx(),
        y = by();
      g.strokeStyle = '#d9c08a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(PX, PY);
      g.lineTo(x, y - BH / 2);
      g.stroke();
      g.save();
      g.translate(x, y);
      g.rotate(-th);
      g.fillStyle = '#d9a35a';
      g.fillRect(-10, -BH / 2 - 7, 11, 8);
      g.fillRect(2, -BH / 2 - 6, 10, 7);
      g.fillStyle = '#7a4a2a';
      g.beginPath();
      g.arc(10, -BH / 2 - 2, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#b5894a';
      g.beginPath();
      g.moveTo(-BW / 2, -BH / 2);
      g.lineTo(BW / 2, -BH / 2);
      g.lineTo(BW / 2 - 5, BH / 2);
      g.lineTo(-BW / 2 + 5, BH / 2);
      g.closePath();
      g.fill();
      g.strokeStyle = '#8a6238';
      g.lineWidth = 2;
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(-BW / 2 + 3, k * 6);
        g.lineTo(BW / 2 - 3, k * 6);
        g.stroke();
      }
      g.restore();
      // as mãos da criança segurando a corda
      g.fillStyle = '#e0a878';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(PX + s * 7, PY - 2, 7, 0, Math.PI * 2);
        g.fill();
      }
      if (bumpT > 0) {
        g.fillStyle = 'rgba(255,240,170,' + bumpT + ')';
        g.beginPath();
        g.arc(x, y, 26, 0, Math.PI * 2);
        g.fill();
      }
      if (good) {
        g.fillStyle = 'rgba(255,240,170,' + Math.max(0, 0.5 - endT * 0.4) + ')';
        g.fillRect(0, 0, W, H);
      }
      // quanto falta
      const k = (L - 26) / (END - 26);
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(420, 50, 14, 180);
      g.fillStyle = '#e8b83a';
      g.fillRect(420, 50, 14, 180 * k);
    },
    msg: () => msg,
    good: () => good,
    done: () => good && endT > 1.1,
    peek: () => ({ L: Math.round(L), swing: Math.round(L * Math.sin(th)), bumps, holding }),
  };
}

import * as THREE from 'three';
import { Batch, staticMaterial } from './batch';
import { Box, Colliders } from './colliders';
import { BARREL, DOOR_IN, HAY, INSIDE, LANTERNS, MANGER, STAIR_RUN, STAIR_STEPS, STAIR_W, STALLS, TROUGH, WINDOW, deckY, stair } from './valeLayout';
import { AnimalRig, makeAnimal } from './builders/animals';

/*
 * O interior da arca (Mundo 2, Missão 4): três andares de madeira, ligados por escadas, com os animais em baias,
 * a água, o feno e as lamparinas. Fica no alto, longe da vista, e só aparece com a criança dentro.
 * As paredes são planos virados para dentro: a câmera, quando passa para fora, enxerga através delas
 * (como numa casa de bonecas); os andares de cima somem quando a criança está embaixo.
 */

export interface ArkInside {
  group: THREE.Group;
  /** chãos para o toque na tela levar a criança até lá */
  floors: THREE.Object3D[];
  /** liga ou desliga as paredes e os chãos (só com a criança dentro) */
  setSolid(on: boolean): void;
  /** mostra até o andar d (os de cima somem para a câmera ver a criança) */
  showDeck(d: number): void;
  /** água no cocho, feno na manjedoura, lamparina i acesa */
  setWater(on: boolean): void;
  setHay(on: boolean): void;
  setLamp(i: number, on: boolean): void;
  /** 0 = céu nublado na janela; 1 = chuva forte */
  setRain(k: number): void;
  /** clarão do relâmpago na janela (0 a 1) */
  flash(k: number): void;
  /** 0 = céu nublado; 1 = céu azul de sol (depois da chuva, Missão 5 em diante) */
  setSun(k: number): void;
  /** janela grande de Noé (Gn 8:6): 0 fechada, 1 aberta */
  setWindow(k: number): void;
  /** porta da arca vista de dentro (Missão 7): 0 fechada, 1 aberta, com a luz de fora */
  setDoorIn(k: number): void;
  animals: AnimalRig[];
  /** os três andares (para pôr gente e coisas no andar certo) */
  decks: THREE.Group[];
  /** balde e feno que a criança carrega */
  bucket: THREE.Group;
  hay: THREE.Group;
  update(dt: number, t: number): void;
}

const WOOD_IN = 0x9a6a3e,
  WOOD_FLOOR = 0xb4824e,
  BEAM = 0x6b4426;

function rainTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(220,235,255,0.85)';
  g.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = (i * 37) % 128,
      y = (i * 53) % 128;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 4, y + 18);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(24, 1);
  return t;
}

export function buildArkInside(scene: THREE.Scene, col: Colliders): ArkInside {
  const group = new THREE.Group();
  group.name = 'arca-dentro';
  group.visible = false;
  scene.add(group);
  const { x: cx, z: cz, len: L, wid: W, deckH: DH } = INSIDE,
    x0 = cx - L / 2,
    x1 = cx + L / 2,
    z0 = cz - W / 2,
    z1 = cz + W / 2;
  const boxes: Box[] = [];
  const solid = (bx0: number, bx1: number, bz0: number, bz1: number, top: number, bottom: number, step = false) => boxes.push({ x0: bx0, x1: bx1, z0: bz0, z1: bz1, top, bottom, step });
  const decks: THREE.Group[] = [0, 1, 2].map(() => {
    const g = new THREE.Group();
    group.add(g);
    return g;
  });
  const floors: THREE.Object3D[] = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: WOOD_IN, roughness: 0.85 }),
    floorMat = new THREE.MeshStandardMaterial({ color: WOOD_FLOOR, roughness: 0.85 });

  for (let d = 0; d < 3; d++) {
    const y = deckY(d),
      g = decks[d],
      B = new Batch();
    // chão do andar (com o buraco da escada que vem de baixo)
    const hole = d > 0 ? stair(d - 1) : null;
    const rects: [number, number, number, number][] = [];
    if (!hole) rects.push([x0, x1, z0, z1]);
    else {
      // folga para a cabeça no pé da escada; no alto, o último degrau encosta no chão do andar
      const top = hole.x0 + hole.dir * STAIR_STEPS * STAIR_RUN,
        foot = hole.x0 - hole.dir * 0.6,
        hx0 = Math.min(foot, top),
        hx1 = Math.max(foot, top),
        hz1 = hole.z + STAIR_W / 2 + 0.4;
      rects.push([x0, x1, hz1, z1], [x0, hx0, z0, hz1], [hx1, x1, z0, hz1]);
    }
    for (const [a, b, c, e] of rects) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, e - c).rotateX(-Math.PI / 2), floorMat);
      m.position.set((a + b) / 2, y, (c + e) / 2);
      m.receiveShadow = true;
      g.add(m);
      floors.push(m);
      solid(a, b, c, e, y, y - 0.5);
      // tábuas do chão
      for (let k = c + 0.6; k < e; k += 1.2) B.box(b - a, 0.02, 0.05, 0x8a6238, (a + b) / 2, y + 0.01, k);
    }
    // paredes: planos virados para dentro
    const wall = (w: number, px: number, pz: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, DH), wallMat);
      m.position.set(px, y + DH / 2, pz);
      m.rotation.y = ry;
      g.add(m);
    };
    wall(L, cx, z0, 0);
    wall(L, cx, z1, Math.PI);
    wall(W, x0, cz, Math.PI / 2);
    wall(W, x1, cz, -Math.PI / 2);
    // vigas e colunas
    for (let i = 0; i <= 8; i++) {
      const bx = x0 + (L * i) / 8;
      for (const s of [-1, 1]) B.box(0.4, DH, 0.4, BEAM, bx, y + DH / 2, cz + s * (W / 2 - 0.2));
      B.box(0.35, 0.35, W, BEAM, bx, y + DH - 0.2, cz);
    }
    // a escada que sobe deste andar
    if (d < 2) {
      const s = stair(d);
      for (let k = 0; k < STAIR_STEPS; k++) {
        const top = y + (DH * (k + 1)) / STAIR_STEPS,
          sx = s.x0 + s.dir * (k * STAIR_RUN + STAIR_RUN / 2);
        B.box(STAIR_RUN, top - y, STAIR_W, k % 2 ? 0xa8743f : 0xb98549, sx, (top + y) / 2, s.z, { r: 0.03 });
        solid(sx - STAIR_RUN / 2, sx + STAIR_RUN / 2, s.z - STAIR_W / 2, s.z + STAIR_W / 2, top, y - 0.5, true);
      }
    }
    B.mesh(g, staticMaterial());
  }
  // paredes de fora (colisão), mais altas que os três andares
  const topAll = deckY(2) + DH + 2,
    bot = INSIDE.y0 - 0.5,
    T = 0.6;
  solid(x0 - T, x1 + T, z0 - T, z0, topAll, bot);
  solid(x0 - T, x1 + T, z1, z1 + T, topAll, bot);
  solid(x0 - T, x0, z0, z1, topAll, bot);
  solid(x1, x1 + T, z0, z1, topAll, bot);

  // janela do andar de cima: faixa no alto das paredes, com o céu (nublado e depois chuva)
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x8a97a6, fog: false }),
    rainTex = rainTexture(),
    rainMat = new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, opacity: 0, depthWrite: false, fog: false });
  {
    const wy = deckY(2) + DH - 0.55;
    const strip = (w: number, px: number, pz: number, ry: number) => {
      for (const [m, off] of [[skyMat, 0.01], [rainMat, 0.03]] as const) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 0.6), m);
        p.position.set(px, wy, pz);
        p.rotation.y = ry;
        p.translateZ(off);
        decks[2].add(p);
      }
    };
    strip(L, cx, z0, 0);
    strip(L, cx, z1, Math.PI);
    strip(W, x0, cz, Math.PI / 2);
    strip(W, x1, cz, -Math.PI / 2);
  }

  // animais nas baias, com cerquinha
  const animals: AnimalRig[] = [];
  const FB = new Batch();
  for (const s of STALLS) {
    const y = deckY(s.deck);
    for (const k of [0, 1]) {
      const a = makeAnimal(s.id, k ? 0.92 : 1);
      a.root.position.set(cx + s.x + (k ? 1.6 : -1.2) * (s.id === 'elephant' ? 1.6 : 1), y, z1 - 2.6 + k * 0.3);
      a.root.rotation.y = Math.PI + (k ? 0.3 : -0.3);
      decks[s.deck].add(a.root);
      animals.push(a);
    }
    const w = s.id === 'elephant' ? 9 : 5.6;
    FB.box(w, 0.12, 0.12, BEAM, cx + s.x, y + 0.9, z1 - 4.8);
    FB.box(w, 0.12, 0.12, BEAM, cx + s.x, y + 0.5, z1 - 4.8);
    for (const e of [-1, 1]) FB.box(0.16, 1.1, 0.16, BEAM, cx + s.x + (e * w) / 2, y + 0.55, z1 - 4.8);
  }
  // água: barril e cocho (andar de baixo)
  const y0 = deckY(0),
    y1 = deckY(1),
    y2 = deckY(2);
  FB.box(1.2, 1.4, 1.2, 0x7a5232, BARREL.x, y0 + 0.7, BARREL.z, { r: 0.4 });
  FB.box(1.24, 0.12, 1.24, 0x4a301b, BARREL.x, y0 + 0.5, BARREL.z, { r: 0.4 });
  FB.box(1.24, 0.12, 1.24, 0x4a301b, BARREL.x, y0 + 1.1, BARREL.z, { r: 0.4 });
  FB.box(4, 0.6, 1, 0x6b4426, TROUGH.x, y0 + 0.3, TROUGH.z, { r: 0.08 });
  const water = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 0.7), new THREE.MeshStandardMaterial({ color: 0x5fc0e0, roughness: 0.1 }));
  water.position.set(TROUGH.x, y0 + 0.56, TROUGH.z);
  water.visible = false;
  decks[0].add(water);
  // feno: monte e manjedoura (segundo andar)
  FB.box(2.2, 1, 1.6, 0xe8c35a, HAY.x, y1 + 0.5, HAY.z, { r: 0.3 });
  FB.box(3.6, 0.9, 1, 0x6b4426, MANGER.x, y1 + 0.45, MANGER.z, { r: 0.06 });
  const hayIn = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.7), new THREE.MeshStandardMaterial({ color: 0xe8c35a, roughness: 0.9 }));
  hayIn.position.set(MANGER.x, y1 + 0.92, MANGER.z);
  hayIn.visible = false;
  decks[1].add(hayIn);
  // lamparinas (andar de cima), penduradas na viga do meio
  const lampOff = new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: 0.6 }),
    lampOn = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const lamps = LANTERNS.map((s) => {
    FB.box(0.08, 1.2, 0.08, BEAM, s.x, y2 + DH - 0.8, s.z);
    const m: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), lampOff);
    m.position.set(s.x, y2 + DH - 1.6, s.z);
    decks[2].add(m);
    // brilho em volta (sem luz de verdade: acender luzes faz o iPhone recompilar os materiais)
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc870, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(m.position);
    halo.visible = false;
    decks[2].add(halo);
    return { m, halo };
  });
  // cantinho da família no andar de cima: esteiras e cestos
  for (let i = 0; i < 5; i++) FB.box(2, 0.08, 1.2, [0xd9c7a0, 0xc27a4a, 0xcdb48a][i % 3], cx - 20 + i * 2.6, y2 + 0.04, z1 - 1.2);
  for (let i = 0; i < 4; i++) FB.box(0.6, 0.5, 0.6, 0xa8743f, cx - 6 + i * 0.8, y2 + 0.25, z1 - 0.8, { r: 0.2 });
  FB.mesh(group, staticMaterial());

  // janela de Noé (Missão 6): uma abertura na parede norte do andar de cima, com a portinhola
  const outMat = new THREE.MeshBasicMaterial({ color: 0x8a97a6, fog: false });
  const winOut = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), outMat);
  winOut.position.set(WINDOW.x, y2 + 2.3, z0 + 0.02);
  decks[2].add(winOut);
  FB.box(3, 0.2, 0.3, BEAM, WINDOW.x, y2 + 1.3, z0 + 0.15);
  FB.box(3, 0.2, 0.3, BEAM, WINDOW.x, y2 + 3.3, z0 + 0.15);
  for (const e of [-1, 1]) FB.box(0.2, 2.2, 0.3, BEAM, WINDOW.x + e * 1.4, y2 + 2.3, z0 + 0.15);
  const shutter = new THREE.Group();
  shutter.position.set(WINDOW.x - 1.3, y2 + 2.3, z0 + 0.1);
  {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.1), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.85 }));
    m.position.x = 1.3;
    shutter.add(m);
  }
  decks[2].add(shutter);
  // porta da arca por dentro (Missão 7): na parede sul do andar de baixo
  const doorOut = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), new THREE.MeshBasicMaterial({ color: 0xfff4d0, fog: false }));
  doorOut.position.set(DOOR_IN.x, y0 + 1.7, z1 - 0.02);
  doorOut.rotation.y = Math.PI;
  decks[0].add(doorOut);
  const doorIn = new THREE.Group();
  doorIn.position.set(DOOR_IN.x, y0, z1 - 0.1);
  {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.14), new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85 }));
    m.position.y = 1.7;
    doorIn.add(m);
    for (const yy of [0.8, 2.6]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 0.2), new THREE.MeshStandardMaterial({ color: 0x4a301b }));
      b.position.set(0, yy, -0.1);
      doorIn.add(b);
    }
  }
  decks[0].add(doorIn);

  // o que a criança carrega
  const bucket = new THREE.Group();
  {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.32, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0x8a6238 }));
    b.position.y = 0.45;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x5fc0e0, roughness: 0.1 }));
    w.position.y = 0.7;
    bucket.add(b, w);
    bucket.visible = false;
    group.add(bucket);
  }
  const hay = new THREE.Group();
  {
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.7), new THREE.MeshStandardMaterial({ color: 0xe8c35a, roughness: 0.9 }));
    h.position.y = 0.5;
    hay.add(h);
    hay.visible = false;
    group.add(hay);
  }

  let on = false,
    rain = 0,
    sun = 0,
    flashK = 0;
  const sky0 = new THREE.Color(0x8a97a6),
    sky1 = new THREE.Color(0x4a5566),
    skySun = new THREE.Color(0x8fd0ff),
    white = new THREE.Color(0xf4f6ff);
  const paintSky = () => {
    skyMat.color.copy(sky0).lerp(sky1, rain).lerp(skySun, sun).lerp(white, flashK * 0.8);
    outMat.color.copy(skyMat.color);
  };
  return {
    group,
    floors,
    animals,
    decks,
    bucket,
    hay,
    setSolid(v) {
      if (v === on) return;
      on = v;
      if (v) col.boxes.push(...boxes);
      else col.removeBoxes(boxes);
    },
    showDeck(d) {
      decks.forEach((g, i) => (g.visible = i <= d));
    },
    setWater(v) {
      water.visible = v;
    },
    setHay(v) {
      hayIn.visible = v;
    },
    setLamp(i, v) {
      const l = lamps[i];
      if (!l) return;
      l.m.material = v ? lampOn : lampOff;
      l.halo.visible = v;
    },
    setRain(k) {
      rain = k;
      rainMat.opacity = k * 0.9;
      paintSky();
    },
    flash(k) {
      flashK = k;
      paintSky();
    },
    setSun(k) {
      sun = k;
      paintSky();
    },
    setWindow(k) {
      shutter.rotation.y = -k * 1.9;
    },
    setDoorIn(k) {
      // a porta desce para fora, como a rampa do vale
      doorIn.rotation.x = k * 1.45;
    },
    update(dt, t) {
      if (rain > 0) rainTex.offset.y = (rainTex.offset.y + dt * 3.2) % 1;
      animals.forEach((a, i) => (a.head.rotation.x = Math.sin(t * 0.8 + i * 1.3) * 0.12 + 0.05));
    },
  };
}

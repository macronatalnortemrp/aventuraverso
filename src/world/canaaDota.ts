import * as THREE from 'three';
import { Batch } from './batch';
import { Colliders } from './colliders';
import { Kit, WOOD_DARK, rock } from './builders/props';
import { animate, Rig } from './builders/kid';
import { makeMercador } from './builders/jose';
import { plate } from './textures';
import { COVA, H } from './terrain';
import { CLOTH_COLORS, DOTA, MARKS, MARK_TOP, ROAD, ROAD_END, TUNIC_ROCK, roadAt } from './canaaLayout';
import { rr } from '../engine/math';

/*
 * Mundo 3, Missão 2 (Gn 37:12-28): Dotã, a cova vazia e o caminho da caravana de Gileade para o Egito.
 * Tudo de blocos, dentro dos Campos de Canaã. A cova é funda e estreita, cercada de pedras; ninguém cai nela.
 * Os camelos levam especiarias, bálsamo e mirra em sacos coloridos (Gn 37:25).
 */

export interface Dota {
  /** a túnica de várias cores na pedra perto dos irmãos (Gn 37:23) */
  setTunicRock(on: boolean): void;
  /** o cesto com pão e água no fundo da cova, ao lado de José */
  setBasketInPit(on: boolean): void;
  /** o cesto que a criança leva (com ou sem o odre cheio) */
  carried: THREE.Group;
  carryOdre(on: boolean): void;
  /** a caravana: cabeça na distância s do caminho; walking anima as pernas; visível ou não */
  setCaravan(s: number, visible: boolean): void;
  caravanWalking: boolean;
  /** onde José anda na caravana (atrás do segundo camelo) */
  readonly joseGap: number;
  /** marco i aceso */
  setMark(i: number, lit: boolean): void;
  /** facho de luz no fim do caminho (0 a 1) */
  setBeam(k: number): void;
  update(dt: number, t: number): void;
}

/** camelo de blocos: corpo, corcova, pescoço comprido, cabeça e quatro pernas que balançam ao andar */
function camel(bags: number[]) {
  const root = new THREE.Group(),
    M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }),
    TAN = 0xc9a26a,
    LEG = 1.35;
  const box = (p: THREE.Object3D, w: number, h: number, d: number, c: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    p.add(m);
    return m;
  };
  box(root, 1.0, 0.85, 2.0, TAN, 0, LEG + 0.4, 0);
  box(root, 0.8, 0.6, 0.9, 0xbf955c, 0, LEG + 1.05, -0.1); // corcova
  const neck = new THREE.Group();
  neck.position.set(0, LEG + 0.6, 0.95);
  neck.rotation.x = 0.55;
  root.add(neck);
  box(neck, 0.42, 1.3, 0.42, TAN, 0, 0.6, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.25, 0.1);
  head.rotation.x = -0.55;
  neck.add(head);
  box(head, 0.48, 0.42, 0.85, TAN, 0, 0, 0.25);
  for (const s of [-1, 1]) {
    box(head, 0.06, 0.08, 0.04, 0x111111, s * 0.2, 0.08, 0.5);
    box(head, 0.12, 0.18, 0.1, 0xb08a54, s * 0.16, 0.26, -0.05);
  }
  // sacos de carga coloridos dos dois lados, com a manta por cima
  box(root, 1.3, 0.12, 1.2, 0x8a3b2a, 0, LEG + 0.86, 0.45);
  bags.forEach((c, i) => {
    for (const s of [-1, 1]) box(root, 0.36, 0.6, 0.5, c, s * 0.68, LEG + 0.45, 0.25 + i * 0.55 - 0.3);
  });
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.32, 0.72], [0.32, 0.72], [-0.32, -0.72], [0.32, -0.72]]) {
    const l = new THREE.Group();
    l.position.set(x, LEG, z);
    root.add(l);
    box(l, 0.24, LEG, 0.24, 0xb8915a, 0, -LEG / 2, 0);
    box(l, 0.3, 0.12, 0.34, 0x8a6a44, 0, -LEG + 0.06, 0.04);
    legs.push(l);
  }
  return { root, legs };
}

/** palmeira de blocos para a beira do deserto */
function palm(B: Batch, x: number, z: number, s = 1) {
  const y = H(x, z);
  for (let i = 0; i < 6; i++) B.box(0.5 * s, 0.8 * s, 0.5 * s, i % 2 ? 0x8a6238 : 0x7a5232, x + i * 0.08 * s, y + (0.4 + i * 0.78) * s, z, { r: 0.08 });
  const top = y + 4.8 * s;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    B.box(0.5 * s, 0.14 * s, 2.4 * s, i % 2 ? 0x4f8a3a : 0x5f9a44, x + 0.45 * s + Math.sin(a) * 1.1 * s, top - 0.25 * s, z + Math.cos(a) * 1.1 * s, { ry: a, rx: 0.35 });
  }
}

export function buildDota(group: THREE.Group, kit: Kit, col: Colliders): Dota {
  const { B } = kit;

  /* ---------- a cova: anel de pedras, paredes escuras e o fundo de terra seca ---------- */
  const gy = H(COVA.x + COVA.r + 0.6, COVA.z),
    floor = H(COVA.x, COVA.z);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    B.box(0.9, 0.7, 0.6, i % 2 ? 0x9a958a : 0xaaa498, COVA.x + Math.cos(a) * (COVA.r + 0.45), gy + 0.3, COVA.z + Math.sin(a) * (COVA.r + 0.45), { ry: -a, r: 0.12, j: 0.05 });
  }
  {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(COVA.r + 0.05, COVA.r + 0.05, gy - floor + 0.4, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1, side: THREE.BackSide }),
    );
    wall.position.set(COVA.x, (gy + floor) / 2, COVA.z);
    group.add(wall);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(COVA.r + 0.05, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: 1 }));
    ground.position.set(COVA.x, floor + 0.04, COVA.z);
    group.add(ground);
    // ninguém cai: parede invisível em volta da cova
    col.circle(COVA.x, COVA.z, COVA.r + 0.8, gy + 5);
  }
  plate('Dotã', 2.2, 0.56, '#7a5232', '#ffe9b0', DOTA.x - 5, H(DOTA.x - 5, DOTA.z + 4) + 1.7, DOTA.z + 4, Math.PI * 0.75, { parent: group, border: '#D7A64D' });
  B.box(0.16, 1.5, 0.16, WOOD_DARK, DOTA.x - 5, H(DOTA.x - 5, DOTA.z + 4) + 0.75, DOTA.z + 4);

  /* ---------- Dotã: a roda dos irmãos com pão, cântaros e uma fogueirinha ---------- */
  {
    const y = H(DOTA.x, DOTA.z);
    B.box(2.6, 0.08, 2.0, 0xb5523b, DOTA.x, y + 0.04, DOTA.z, { ry: 0.4 });
    for (const [dx, dz] of [[-0.6, 0.2], [0.5, -0.3], [0.1, 0.5]]) B.box(0.5, 0.22, 0.34, 0xd9a35a, DOTA.x + dx, y + 0.18, DOTA.z + dz, { r: 0.1 });
    for (const [dx, dz] of [[1.1, 0.6], [-1.2, -0.5]]) B.box(0.45, 0.7, 0.45, 0xc27a4a, DOTA.x + dx, y + 0.35, DOTA.z + dz, { r: 0.18 });
  }
  // a túnica de várias cores dobrada sobre a pedra
  const tunicRock = new THREE.Group();
  {
    const y = H(TUNIC_ROCK.x, TUNIC_ROCK.z);
    B.box(1.3, 0.7, 1.1, 0xa9a59a, TUNIC_ROCK.x, y + 0.35, TUNIC_ROCK.z, { r: 0.2, j: 0.1 });
    col.solid(TUNIC_ROCK.x, TUNIC_ROCK.z, 1.3, 1.1, y + 0.7);
    tunicRock.position.set(TUNIC_ROCK.x, y + 0.7, TUNIC_ROCK.z);
    tunicRock.rotation.y = 0.3;
    const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.8), M(i % 2 ? CLOTH_COLORS[1] : CLOTH_COLORS[0]));
      m.position.set(-0.4 + i * 0.2, 0.08, 0);
      tunicRock.add(m);
      if (i < 4) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.8), M(CLOTH_COLORS[2]));
        f.position.set(-0.3 + i * 0.2, 0.08, 0);
        tunicRock.add(f);
      }
    }
    tunicRock.visible = false;
    group.add(tunicRock);
  }

  /* ---------- o cesto com pão e o odre de água ---------- */
  const basket = () => {
    const g = new THREE.Group(),
      M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.4, 10), M(0xb5894a));
    b.position.y = 0.2;
    g.add(b);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 16, Math.PI), M(0x8a6238));
    handle.position.y = 0.4;
    g.add(handle);
    for (const [x, z] of [[-0.12, 0.05], [0.14, -0.06]]) {
      const bread = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.22), M(0xd9a35a));
      bread.position.set(x, 0.46, z);
      g.add(bread);
    }
    const odre = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M(0x7a4a2a));
    odre.scale.set(1, 0.8, 1.3);
    odre.position.set(0.08, 0.5, 0.18);
    odre.name = 'odre';
    g.add(odre);
    g.traverse((o) => (o.castShadow = true));
    return g;
  };
  const carried = basket();
  carried.scale.setScalar(1.3);
  carried.children.forEach((c) => (c.position.y += 0.15));
  carried.visible = false;
  group.add(carried);
  const odre = carried.getObjectByName('odre')!;
  const pitBasket = basket();
  pitBasket.position.set(COVA.x + 0.6, floor + 0.05, COVA.z - 0.4);
  pitBasket.visible = false;
  group.add(pitBasket);

  /* ---------- o caminho: pedras na beira, palmeiras no deserto e a placa do Egito ---------- */
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1],
      b = ROAD[i],
      n = Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / 6);
    for (let k = 0; k < n; k++) {
      if ((k + i) % 2) continue;
      const t = (k + 0.5) / n,
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t,
        nx = -(b.z - a.z) / Math.hypot(b.x - a.x, b.z - a.z),
        nz = (b.x - a.x) / Math.hypot(b.x - a.x, b.z - a.z),
        s = k % 2 ? 1 : -1;
      rock(kit, x + nx * 2.8 * s, z + nz * 2.8 * s, rr(0.4, 0.6), false);
    }
  }
  for (const [x, z, s] of [[-24, 446, 1], [-40, 438, 1.1], [-46, 418, 0.95], [-30, 424, 0.9], [-56, 431, 1.05]] as const) palm(B, x, z, s);
  {
    const e = ROAD_END,
      y = H(e.x + 2, e.z + 3);
    B.box(0.18, 1.6, 0.18, WOOD_DARK, e.x + 2, y + 0.8, e.z + 3);
    plate('Caminho do Egito', 3.6, 0.6, '#7a5232', '#ffe9b0', e.x + 2, y + 1.8, e.z + 3, Math.PI * 0.6, { parent: group, border: '#D7A64D' });
  }

  /* ---------- os seis marcos de pedra: a criança pula em cima e acende o fogo ---------- */
  const flames = MARKS.map(({ x, z }) => {
    const y = H(x, z);
    B.box(1.6, 0.55, 1.6, 0x9a958a, x, y + 0.27, z, { r: 0.14, j: 0.06 });
    B.box(1.25, MARK_TOP - 0.55, 1.25, 0xb3a58a, x, y + 0.55 + (MARK_TOP - 0.55) / 2, z, { r: 0.12, j: 0.06 });
    col.solid(x, z, 1.5, 1.5, y + MARK_TOP);
    const f = new THREE.Group();
    f.position.set(x, y + MARK_TOP, z);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshBasicMaterial({ color: 0xff9a3a }));
    a.position.y = 0.3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.24), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    b.position.y = 0.62;
    f.add(a, b);
    f.visible = false;
    group.add(f);
    // tigela de pedra em cima (sempre)
    B.box(0.7, 0.14, 0.7, 0x7a7468, x, y + MARK_TOP + 0.07, z, { r: 0.05 });
    return { f, x, z };
  });

  /* ---------- a caravana de Gileade: dois mercadores à frente e três camelos ---------- */
  const caravan = new THREE.Group();
  caravan.visible = false;
  group.add(caravan);
  const SPICE = [0xc8622e, 0xe0b24a, 0x8a3b6a, 0x4f7a3a];
  const camels = [camel([SPICE[0], SPICE[1]]), camel([SPICE[2], SPICE[3]]), camel([SPICE[1], SPICE[2]])];
  const men: Rig[] = [makeMercador(0), makeMercador(1), makeMercador(2)];
  // fila: mercador, camelo, camelo, (José), mercador, camelo
  const members: { o: THREE.Object3D; gap: number; legs?: THREE.Group[]; rig?: Rig }[] = [
    { o: men[0].root, gap: 0, rig: men[0] },
    { o: camels[0].root, gap: 2.6, legs: camels[0].legs },
    { o: camels[1].root, gap: 6.2, legs: camels[1].legs },
    { o: men[1].root, gap: 12.6, rig: men[1] },
    { o: camels[2].root, gap: 15.4, legs: camels[2].legs },
    { o: men[2].root, gap: 18.6, rig: men[2] },
  ];
  for (const m of members) caravan.add(m.o);

  /* ---------- facho de luz no fim do caminho ---------- */
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 7, 50, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
  );
  beam.position.set(ROAD_END.x, H(ROAD_END.x, ROAD_END.z) + 25, ROAD_END.z);
  beam.visible = false;
  group.add(beam);

  const api: Dota = {
    carried,
    joseGap: 9.4,
    caravanWalking: false,
    setTunicRock(on) {
      tunicRock.visible = on;
    },
    setBasketInPit(on) {
      pitBasket.visible = on;
    },
    carryOdre(on) {
      odre.visible = on;
    },
    setCaravan(s, visible) {
      caravan.visible = visible;
      for (const m of members) {
        const p = roadAt(s - m.gap);
        m.o.position.set(p.x, H(p.x, p.z), p.z);
        m.o.rotation.y = p.ry ?? 0;
      }
    },
    setMark(i, lit) {
      if (flames[i]) flames[i].f.visible = lit;
    },
    setBeam(k) {
      beam.visible = k > 0;
      (beam.material as THREE.MeshBasicMaterial).opacity = k * 0.35;
    },
    update(dt, t) {
      for (const fl of flames) if (fl.f.visible) fl.f.children.forEach((c, i) => (c.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.18));
      if (!caravan.visible) return;
      const w = api.caravanWalking;
      for (const m of members) {
        if (m.rig) animate(m.rig, dt, { walk: w, speed: 2.2 });
        if (m.legs) m.legs.forEach((l, i) => (l.rotation.x = w ? Math.sin(t * 5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.4 : l.rotation.x * 0.9));
      }
    },
  };
  return api;
}

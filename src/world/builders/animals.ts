import * as THREE from 'three';

/* Animais de blocos (Dia 6 do Éden e Mundo 2): corpo, cabeça e quatro pernas que balançam ao andar. */

export type AnimalId = 'sheep' | 'cow' | 'goat' | 'elephant' | 'giraffe' | 'rabbit';
export type AnimalRig = { root: THREE.Group; legs: THREE.Object3D[]; head: THREE.Object3D };

/** animal de blocos: corpo, cabeça e quatro pernas (as pernas balançam ao andar) */
export function makeAnimal(id: AnimalId, scale = 1): AnimalRig {
  const root = new THREE.Group();
  const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const look: Record<string, { body: number; head: number; leg: number; w: number; h: number; l: number; lg?: number }> = {
    sheep: { body: 0xf6f2ea, head: 0x3a2a22, leg: 0x3a2a22, w: 0.8, h: 0.7, l: 1.1 },
    cow: { body: 0xf4efe6, head: 0xf4efe6, leg: 0x6b4426, w: 0.95, h: 0.85, l: 1.6 },
    goat: { body: 0xd9c09a, head: 0xd9c09a, leg: 0x8a6a4a, w: 0.6, h: 0.6, l: 0.95 },
    elephant: { body: 0x9aa3ad, head: 0x9aa3ad, leg: 0x8a939d, w: 1.5, h: 1.4, l: 2.1 },
    giraffe: { body: 0xf2c25a, head: 0xf2c25a, leg: 0xe0ae48, w: 0.8, h: 0.8, l: 1.4 },
    rabbit: { body: 0xe9e2d6, head: 0xe9e2d6, leg: 0xd9d0c2, w: 0.45, h: 0.45, l: 0.6, lg: 0.22 },
  };
  const o = look[id],
    lg = o.lg ?? 0.58; // altura das pernas
  const body = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.l), M(o.body));
  body.position.y = lg - 0.03 + o.h / 2;
  body.castShadow = true;
  root.add(body);
  const head = new THREE.Group();
  head.position.set(0, lg + 0.17 + o.h * 0.6, o.l / 2 + 0.15);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(o.w * 0.6, o.h * 0.6, 0.5), M(o.head));
  head.add(hm);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.03), M(0x111111));
    eye.position.set(s * o.w * 0.18, 0.06, 0.26);
    head.add(eye);
  }
  if (id === 'cow') {
    for (const [x, y, z, w, d] of [[0.2, 0.2, -0.3, 0.5, 0.5], [-0.3, 0.1, 0.35, 0.4, 0.4]]) {
      const spot = new THREE.Mesh(new THREE.BoxGeometry(0.02 + o.w, w * 0.6, d), M(0x5a3820));
      spot.position.set(0, body.position.y + y, z + x * 0);
      root.add(spot);
    }
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.12), M(0xf0a8a8));
    nose.position.set(0, -0.1, 0.28);
    head.add(nose);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), M(0xf2e6c8));
      horn.position.set(s * 0.22, 0.3, 0);
      head.add(horn);
    }
  }
  if (id === 'goat') {
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.08), M(0xf2ead8));
    beard.position.set(0, -0.26, 0.2);
    head.add(beard);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.07), M(0x8a7a6a));
      horn.position.set(s * 0.1, 0.28, -0.08);
      horn.rotation.x = -0.4;
      head.add(horn);
    }
  }
  if (id === 'sheep') {
    const wool = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.3), M(0xf6f2ea));
    wool.position.set(0, 0.24, -0.06);
    head.add(wool);
  }
  if (id === 'elephant') {
    // pernas grossas, orelhas grandes e a tromba
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.9, 0.26), M(0x8a939d));
    trunk.position.set(0, -0.45, 0.3);
    trunk.rotation.x = 0.25;
    head.add(trunk);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.6), M(0x8a939d));
      ear.position.set(s * 0.5, 0.05, -0.15);
      ear.rotation.y = s * 0.4;
      head.add(ear);
      const tusk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), M(0xf6f0e0));
      tusk.position.set(s * 0.18, -0.25, 0.32);
      head.add(tusk);
    }
  }
  if (id === 'giraffe') {
    // pescoço comprido e manchas
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.6, 0.32), M(o.body));
    neck.position.set(0, body.position.y + o.h / 2 + 0.7, o.l / 2 - 0.15);
    neck.castShadow = true;
    root.add(neck);
    head.position.set(0, body.position.y + o.h / 2 + 1.55, o.l / 2 + 0.1);
    for (const [x, y, z] of [[0.41, 0.1, 0.3], [-0.41, -0.1, -0.25], [0.41, -0.15, -0.35], [-0.41, 0.15, 0.4]]) {
      const spot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.3), M(0xa8652e));
      spot.position.set(x, body.position.y + y, z);
      root.add(spot);
    }
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 0.07), M(0xa8652e));
      horn.position.set(s * 0.1, 0.3, -0.08);
      head.add(horn);
    }
  }
  if (id === 'rabbit') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.06), M(0xe9e2d6));
      ear.position.set(s * 0.08, 0.32, -0.05);
      head.add(ear);
      const pink = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), M(0xf0b4c0));
      pink.position.set(s * 0.08, 0.32, -0.01);
      head.add(pink);
    }
  }
  root.add(head);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const g = new THREE.Group();
    g.position.set((x * o.w) / 2.8, lg, (z * o.l) / 2.8);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, lg, 0.16), M(o.leg));
    leg.position.y = -lg / 2;
    g.add(leg);
    root.add(g);
    legs.push(g);
  }
  root.scale.setScalar(scale);
  return { root, legs, head };
}


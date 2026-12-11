import * as THREE from 'three';
import { DayContent, Bible, ClubTexts } from '../days/base';
import { ArcaInsideMission } from './inside';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { AnimalRig, makeAnimal } from '../../world/builders/animals';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { H } from '../../world/terrain';
import { ALTAR, ALTAR_STONES, ARK, DOOR, DOOR_IN, INSIDE_TOP_ARRIVE, NOE_ALTAR, NOE_SPOT, PAIRS, PASTURE_R, PED4_SPOT, PED7_SPOT, RAMP, STONES, Spot, deckY } from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { angLerp } from '../../engine/math';

/*
 * Mundo 2, Missão 7: o arco-íris (Gn 8:15 a 9:17). Deus manda sair da arca: a criança abre a porta,
 * leva cada casal de animais até o seu pasto (eles andam atrás dela) e monta com pedras um altar, onde Noé
 * agradece a Deus. O Pedrito pinta as cores do arco-íris. No fim, perto do altar, a Voz diz Gn 9:13 e o
 * arco aparece no céu do vale. Palavra da Lei: reverente. Deus não é representado: só a Voz e a luz.
 * O altar mostra só as pedras e o fogo (Gn 8:20), sem animais sobre ele.
 */

interface Beast extends AnimalRig {
  pair: number;
  x: number;
  z: number;
  ph: number;
  /** 0 = ainda na arca; 1 = seguindo a criança; 2 = no pasto */
  mode: 0 | 1 | 2;
}

const RAINBOW = [0xe53935, 0xfb8c00, 0xfdd835, 0x43a047, 0x1e88e5, 0x3949ab, 0x8e24aa];

export class ArcaMission7 extends ArcaInsideMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: ALTAR.x, z: ALTAR.z };

  private doorIt: Interactable;
  private stonesIt: Interactable;
  private altarIt: Interactable;
  private beasts: Beast[] = [];
  /** casal que está saindo da arca agora (ou -1) */
  private leading = -1;
  private ring: THREE.Mesh;
  private altar: THREE.Group[] = [];
  private fire: THREE.Group;
  private stone: THREE.Group;
  private placed = 0;
  private holding = false;
  private rainbow: THREE.Group;
  private bowMats: THREE.MeshBasicMaterial[] = [];
  private smokeT = 0;

  constructor(d: MissionDeps, content: DayContent, bible: Bible, club: ClubTexts, vale: Vale, ark: ArkInside, noe: { rig: Rig; id: string; inter: Interactable }) {
    super(d, 'arca07', 7, content, bible, club, vale, ark, noe, NOE_SPOT);
    this.arrive = { ...INSIDE_TOP_ARRIVE, deck: 2 };
    const inter = d.camp.inter,
      g = vale.group;
    this.doorIt = inter.add({ id: 'a7-door', x: DOOR_IN.x, z: DOOR_IN.z, y: deckY(0), w: 3, h: 3, name: 'Porta da arca', label: 'Abrir a porta', who: 'Tico', text: 'Porta', off: true });
    this.stonesIt = inter.add({ id: 'a7-stones', x: STONES.x, z: STONES.z, y: H(STONES.x, STONES.z), w: 3, h: 2, name: 'Pedras', label: 'Pegar pedra', who: 'Tico', text: 'Pedras', off: true });
    this.altarIt = inter.add({ id: 'a7-altar', x: ALTAR.x, z: ALTAR.z, y: H(ALTAR.x, ALTAR.z), w: 3, h: 2, name: 'Altar', label: 'Pôr a pedra', who: 'Tico', text: 'Altar', off: true });
    // casais que saem da arca
    PAIRS.forEach((p, i) => {
      for (const k of [0, 1]) {
        const r = makeAnimal(p.id, k ? 0.92 : 1);
        g.add(r.root);
        r.root.visible = false;
        this.beasts.push({ ...r, pair: i, x: RAMP.x, z: RAMP.z, ph: k * 1.7, mode: 0 });
      }
    });
    // anel no pasto do casal que está seguindo a criança
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(PASTURE_R - 0.5, PASTURE_R, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    this.ring.visible = false;
    g.add(this.ring);
    // monte de pedras e o altar (uma camada por pedra)
    const rock = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95 }),
      rock2 = new THREE.MeshStandardMaterial({ color: 0x847e74, roughness: 0.95 });
    const sy = H(STONES.x, STONES.z);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.8), i % 2 ? rock : rock2);
      m.position.set(STONES.x + Math.cos(i * 2.1) * (i < 4 ? 0.8 : 0.3), sy + 0.3 + (i < 4 ? 0 : 0.55), STONES.z + Math.sin(i * 2.1) * (i < 4 ? 0.8 : 0.3));
      m.rotation.y = i;
      m.castShadow = true;
      g.add(m);
    }
    const ay = H(ALTAR.x, ALTAR.z);
    for (let i = 0; i < ALTAR_STONES; i++) {
      const layer = new THREE.Group(),
        w = 2.2 - i * 0.35;
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w / 2, 0.55, w / 2), k % 2 ? rock : rock2);
        m.position.set((k % 2 ? 1 : -1) * w * 0.26, 0.28, (k < 2 ? 1 : -1) * w * 0.26);
        m.rotation.y = k * 0.2;
        m.castShadow = true;
        layer.add(m);
      }
      layer.position.set(ALTAR.x, ay + i * 0.55, ALTAR.z);
      layer.visible = false;
      g.add(layer);
      this.altar.push(layer);
    }
    // fogo no altar (sem luz de verdade, para o iPhone não recompilar materiais)
    this.fire = new THREE.Group();
    for (const [c, s, y] of [[0xff7a1a, 0.7, 0.35], [0xffc23a, 0.45, 0.6], [0xfff1a0, 0.22, 0.8]] as const) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(s, s * 2, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
      f.position.y = y;
      this.fire.add(f);
    }
    this.fire.position.set(ALTAR.x, ay + ALTAR_STONES * 0.55, ALTAR.z);
    this.fire.visible = false;
    g.add(this.fire);
    // a pedra que a criança carrega
    this.stone = new THREE.Group();
    {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.7), rock);
      m.position.y = 0.3;
      this.stone.add(m);
    }
    this.stone.visible = false;
    g.add(this.stone);
    // o arco-íris, atrás da arca (ao norte), alto no céu do vale
    this.rainbow = new THREE.Group();
    RAINBOW.forEach((c, i) => {
      const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(32 - i * 1.6, 0.8, 6, 64, Math.PI), m);
      this.rainbow.add(arc);
      this.bowMats.push(m);
    });
    this.rainbow.position.set(ARK.x - 14, -6, ARK.z - 40);
    this.rainbow.visible = false;
    g.add(this.rainbow);
    this.init();
  }

  /** abre com a Missão 6 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca06?.step === 'done';
  }

  protected globeY() {
    return H(ALTAR.x, ALTAR.z) + 3.4;
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }

  /** a porta já foi aberta: a história segue no vale */
  private get outside() {
    return this.done || this.state.got.includes(0) || stepIndex(this.state.step) > stepIndex('skill');
  }

  /* ---------- o que fica ---------- */

  private setBow(k: number) {
    this.rainbow.visible = k > 0;
    for (const m of this.bowMats) m.opacity = k * 0.55;
  }

  private setAltar(n: number, fire: boolean) {
    this.altar.forEach((l, i) => (l.visible = i < n));
    this.fire.visible = fire;
  }

  /** casal i no pasto, pastando */
  private graze(i: number) {
    const p = PAIRS[i];
    for (const b of this.beasts.filter((b) => b.pair === i)) {
      const side = b.ph ? 1 : -1;
      Object.assign(b, { mode: 2, x: p.x + side * 1.4, z: p.z + side * 0.6 });
      b.root.position.set(b.x, H(b.x, b.z), b.z);
      b.root.rotation.y = side * 0.8;
      b.root.visible = true;
    }
  }

  /** Noé vai para perto do altar (depois que as pedras estão no lugar) */
  private noeAt(s: Spot) {
    const { rig, inter } = this.noe,
      y = H(s.x, s.z);
    this.vale.group.add(rig.root);
    rig.root.position.set(s.x, y, s.z);
    rig.root.rotation.y = s.ry ?? 0;
    Object.assign(inter, { x: s.x, z: s.z, y });
    inter.mesh?.position.set(s.x, y + 1.9, s.z);
  }

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('skill');
    if (this.outside) {
      this.vale.setDoor(1);
      this.vale.setRamp(1);
    }
    const animals = past || s.got.includes(1);
    this.beasts.forEach((b) => {
      if (animals) this.graze(b.pair);
      else if (!this.active) b.root.visible = false;
    });
    const altar = past || s.got.includes(2);
    this.setAltar(altar ? ALTAR_STONES : this.active ? this.placed : 0, altar);
    this.setBow(this.done ? 1 : 0);
    if (altar && !this.inside) this.noeAt(NOE_ALTAR);
  }

  protected resetLasting() {
    this.placed = 0;
    this.leading = -1;
    for (const b of this.beasts) {
      b.mode = 0;
      b.root.visible = false;
    }
    this.setAltar(0, false);
    this.setBow(0);
    this.ark.setDoorIn(0);
  }

  protected enter() {
    this.holding = false;
    this.placed = 0;
    this.leading = -1;
    for (const b of this.beasts) if (b.mode !== 2) b.mode = 0;
    this.ark.setRain(0);
    this.ark.setSun(1);
    this.ark.setWindow(1);
    this.applyLasting();
    if (this.outside) {
      this.ark.setDoorIn(1);
      this.d.place(DOOR.x, DOOR.z + 6, Math.PI);
      if (stepIndex(this.state.step) <= stepIndex('skill') && !this.state.got.includes(1)) this.nextCouple();
    } else {
      this.ark.setDoorIn(0);
      this.setInside(true);
      this.placeInside();
    }
    this.sync();
  }

  protected leave() {
    this.holding = false;
    this.ring.visible = false;
    for (const o of [this.doorIt, this.stonesIt, this.altarIt]) o.off = true;
    for (const b of this.beasts) if (b.mode !== 2) b.root.visible = false;
    // antes de abrir a porta, a criança ainda está na arca (dilúvio): volta ao acampamento
    const flood = !this.outside;
    this.goOut(flood);
    if (this.done || this.state.got.includes(2)) this.noeAt(NOE_ALTAR);
  }

  /* ---------- desafio: sair da arca, levar os animais ao pasto e montar o altar ---------- */

  protected beginSkill() {
    this.sync();
    this.d.hud.say(this.outside ? this.sk.out : this.sk.inside, 6000);
  }

  private sync() {
    const on = this.active && this.state.step === 'skill',
      g = this.state.got;
    this.doorIt.off = !(on && !g.includes(0) && this.inside);
    const altarTime = on && g.includes(0) && g.includes(1) && !g.includes(2);
    this.stonesIt.off = !(altarTime && !this.holding);
    this.altarIt.off = !(altarTime && this.holding);
  }

  /** o próximo casal sai pela porta e segue a criança */
  private nextCouple() {
    const i = [0, 1, 2].find((k) => this.beasts.some((b) => b.pair === k && b.mode === 0));
    if (i === undefined) {
      this.leading = -1;
      this.ring.visible = false;
      return;
    }
    this.leading = i;
    for (const b of this.beasts.filter((b) => b.pair === i)) {
      Object.assign(b, { mode: 1, x: DOOR.x + (b.ph ? 1 : -1) * 0.8, z: DOOR.z - 1 });
      b.root.position.set(b.x, H(b.x, b.z), b.z);
      b.root.visible = true;
    }
    const p = PAIRS[i];
    this.ring.position.set(p.x, H(p.x, p.z) + 0.06, p.z);
    this.ring.visible = true;
  }

  protected skillInteract(o: Interactable) {
    const sk = this.sk;
    if (o === this.doorIt) {
      void this.openDoor();
      return true;
    }
    if (o === this.stonesIt) {
      sfx('ui');
      this.holding = true;
      this.carry(this.stone);
      this.d.hud.say(sk.gotStone, 3500);
      this.sync();
      return true;
    }
    if (o === this.altarIt) {
      if (!this.holding) return true;
      this.holding = false;
      this.carry(null);
      this.placed++;
      sfx('pound');
      this.setAltar(this.placed, false);
      const ay = H(ALTAR.x, ALTAR.z) + this.placed * 0.55;
      this.d.fx.puff(ALTAR.x, ay, ALTAR.z, { n: 12, color: 0xc9c2b4, sp: 2, up: 1.2, s: 0.4 });
      if (this.placed >= ALTAR_STONES) {
        this.fire.visible = true;
        sfx('plim');
        this.noeAt(NOE_ALTAR);
        this.piece(2, new THREE.Vector3(ALTAR.x, ay + 1.2, ALTAR.z));
      } else this.d.hud.say(sk.stone, 3500);
      this.sync();
      return true;
    }
    return false;
  }

  private async openDoor() {
    this.busy = true;
    this.doorIt.off = true;
    sfx('pound');
    await this.animate(REDUCED_MOTION ? 0.01 : 1.2, (k) => this.ark.setDoorIn(k));
    this.d.hud.fade(true);
    await this.wait(0.5);
    this.setInside(false);
    this.vale.setDoor(1);
    this.vale.setRamp(1);
    this.d.place(DOOR.x, DOOR.z + 6, Math.PI);
    Object.assign(this.pedFollow, { x: DOOR.x + 1.5, z: DOOR.z + 4.5, y: H(DOOR.x, DOOR.z + 4.5) });
    this.d.hud.fade(false);
    sfx('yay');
    this.busy = false;
    this.piece(0, new THREE.Vector3(DOOR.x, H(DOOR.x, DOOR.z + 4) + 1.6, DOOR.z + 4));
    this.nextCouple();
    this.sync();
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.holding = false;
    this.carry(null);
    this.ring.visible = false;
    this.sync();
  }

  protected stepDeck() {
    return this.state.step === 'start' ? 2 : null;
  }

  protected skillObjective(): Spot | null {
    const g = this.state.got;
    if (this.inside) return g.includes(0) ? null : this.via({ x: DOOR_IN.x, z: DOOR_IN.z - 1.4 }, 0);
    if (!g.includes(1) && this.leading >= 0) return PAIRS[this.leading];
    if (!g.includes(2)) return this.holding ? { x: ALTAR.x, z: ALTAR.z + 2 } : { x: STONES.x, z: STONES.z + 2 };
    return null;
  }

  /* ---------- Pedrito: as cores do arco-íris ---------- */

  protected pedritoSpot(): Spot {
    return this.inside ? PED4_SPOT : PED7_SPOT;
  }

  protected async pedritoChallenge() {
    const p = this.content.pedrito as DayContent['pedrito'] & { colors: { name: string; hex: string }[]; prompt: string; lit?: string; title?: string };
    this.busy = true;
    await this.d.task.rainbow('Pedrito', p.title ?? 'Arco-íris', p.prompt, p.colors);
    sfx('yay');
    this.d.sting('vitoria');
    if (p.lit) await this.talk('Tico', [p.lit]);
    this.busy = false;
  }

  /* ---------- a Voz: o arco nas nuvens ---------- */

  protected restore(k: number) {
    this.setBow(k);
  }

  protected async afterGlobe() {
    this.setBow(1);
    const { orbit } = this.d;
    // câmera ao sul, baixinha, olhando para o norte: o arco aparece atrás da arca
    orbit.want = 0;
    orbit.pitch = 0.06;
    orbit.setZoom(22);
    await this.wait(1.6);
    await this.talk('Tico', (this.content.globe as { bow?: string[] }).bow ?? []);
    orbit.pitch = 0.58;
  }

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    if (this.inside) {
      this.insideTick(dt, t);
      return;
    }
    const p = this.d.player;
    // o casal da vez anda atrás da criança, um do lado do outro
    if (this.leading >= 0 && this.state.step === 'skill') {
      const pair = PAIRS[this.leading];
      if (Math.hypot(p.x - pair.x, p.z - pair.z) < PASTURE_R) {
        const done = this.leading;
        sfx('coin');
        this.d.fx.puff(pair.x, H(pair.x, pair.z) + 1.5, pair.z, { n: 14, tex: sparkTex, color: 0xffe28a, add: true, sp: 2.5, up: 2, s: 0.45, life: 0.8 });
        this.graze(done);
        this.nextCouple();
        if (this.leading < 0) this.piece(1, new THREE.Vector3(pair.x, H(pair.x, pair.z) + 1.6, pair.z));
        else this.d.hud.say(this.sk.couple, 4000);
      }
    }
    for (const b of this.beasts) {
      if (!b.root.visible) continue;
      let sp = 0;
      if (b.mode === 1) {
        const side = b.ph ? 1 : -1,
          big = PAIRS[b.pair].id === 'elephant' ? 1.6 : 1,
          tx = p.x - Math.sin(p.face) * 3.2 * big + Math.cos(p.face) * side * 1.2 * big,
          tz = p.z - Math.cos(p.face) * 3.2 * big - Math.sin(p.face) * side * 1.2 * big,
          dx = tx - b.x,
          dz = tz - b.z,
          dd = Math.hypot(dx, dz);
        if (dd > 0.4) {
          const st = Math.min(dd, Math.min(dd * 1.8, 7) * dt);
          b.x += (dx / dd) * st;
          b.z += (dz / dd) * st;
          sp = st / Math.max(dt, 1e-4);
          b.root.rotation.y = angLerp(b.root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
        }
        b.root.position.set(b.x, H(b.x, b.z), b.z);
      }
      b.ph += dt * (sp > 0.25 ? 3 + sp * 2.5 : 1);
      const sw = sp > 0.25 ? Math.sin(b.ph * 2) * 0.5 : 0;
      b.legs.forEach((l, k) => (l.rotation.x = (k % 3 === 0 ? 1 : -1) * sw));
      b.head.rotation.x = sp > 0.25 ? 0 : Math.sin(b.ph * 0.4) * 0.12 + 0.1;
    }
    // fumaça suave subindo do altar
    if (this.fire.visible) {
      this.fire.children.forEach((f, i) => (f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.15));
      this.smokeT -= dt;
      if (this.smokeT <= 0 && !REDUCED_MOTION) {
        this.smokeT = 0.5;
        this.d.fx.puff(ALTAR.x, this.fire.position.y + 1.2, ALTAR.z, { n: 2, color: 0xe8e4dc, sp: 0.3, up: 1.6, s: 0.6, life: 2 });
      }
    }
  }
}

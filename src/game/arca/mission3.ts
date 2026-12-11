import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { AnimalId, AnimalRig, makeAnimal } from '../../world/builders/animals';
import { Vale } from '../../world/vale';
import { H } from '../../world/terrain';
import { ARK, DOOR, NOE_SPOT, PAIRS, PED3_SPOT, RAMP, RAMP_R, ROOF_EAVE, SHOO_R, Spot } from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { angLerp } from '../../engine/math';
import { renderAnimals } from '../../ui/render3d';

/*
 * Mundo 2, Missão 3: os animais chegam (Gn 6:20, 7:9). Pouca leitura e muita ação:
 * a porta da arca abre e deita no chão como rampa; a criança traz cada casal (ovelhas, girafas e elefantes)
 * andando devagar atrás deles, sem correr, porque os animais se afastam de quem chega perto (palavra da Lei:
 * bondoso). O Pedrito propõe um jogo da memória para achar o par de cada animal.
 * No fim, perto de Noé, a Voz diz um trecho de Gn 7:1. Deus não é representado: só a Voz e a luz.
 */

interface Beast extends AnimalRig {
  pair: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  ph: number;
  /** 0 no pasto; entre 0 e 1 entrando pela porta; 1 dentro da arca */
  enter: number;
}

export class ArcaMission3 extends DayMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: NOE_SPOT.x, z: NOE_SPOT.z - 4 };

  private beasts: Beast[] = [];
  private ring: THREE.Mesh;
  private beam: THREE.Mesh;
  private ramp = 0;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private vale: Vale,
    noe: { rig: Rig; id: string; inter: Interactable },
  ) {
    super(d, 'arca03', 3, content, bible, club, noe, NOE_SPOT);
    const g = vale.group;
    PAIRS.forEach((p, i) => {
      for (const k of [0, 1]) {
        const r = makeAnimal(p.id, k ? 0.92 : 1);
        g.add(r.root);
        r.root.visible = false;
        this.beasts.push({ ...r, pair: i, x: p.x, z: p.z, vx: 0, vz: 0, ph: k * 1.7, enter: 0 });
      }
    });
    this.home();
    // marca no chão: a porta aberta onde os casais entram
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(RAMP_R - 0.5, RAMP_R, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    this.ring.position.set(RAMP.x, H(RAMP.x, RAMP.z) + 0.06, RAMP.z);
    this.ring.visible = false;
    g.add(this.ring);
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 9, 60, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    this.beam.position.set(this.globeAt.x, 30, this.globeAt.z);
    this.beam.visible = false;
    g.add(this.beam);
    this.init();
  }

  /** abre com a Missão 2 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca02?.step === 'done';
  }

  protected globeY() {
    return ROOF_EAVE + 2.6;
  }

  private home() {
    for (const b of this.beasts) {
      const p = PAIRS[b.pair],
        side = b.ph ? 1 : -1;
      Object.assign(b, { x: p.x + side * 1.4, z: p.z + side * 0.6, vx: 0, vz: 0, enter: 0 });
      b.root.position.set(b.x, H(b.x, b.z), b.z);
      b.root.rotation.y = side * 0.8;
    }
  }

  /* ---------- o que fica ---------- */

  protected applyLasting() {
    const s = this.state,
      started = this.done || stepIndex(s.step) > stepIndex('start');
    this.ramp = started ? 1 : 0;
    this.vale.setRamp(this.ramp);
    this.showBeasts();
  }

  protected resetLasting() {
    this.ramp = 0;
    this.vale.setRamp(0);
    this.home();
    this.showBeasts();
  }

  /** os casais aparecem no pasto durante o desafio; os que entraram ficam dentro da arca */
  private showBeasts() {
    const s = this.state,
      on = this.active && s.step === 'skill';
    for (const b of this.beasts) b.root.visible = on && !s.got.includes(b.pair) && b.enter < 1;
  }

  protected enter() {
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1);
    this.home();
    this.applyLasting();
  }

  protected leave() {
    this.ring.visible = false;
    this.beam.visible = false;
    for (const b of this.beasts) b.root.visible = false;
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: trazer os casais até a porta ---------- */

  protected async beginSkill() {
    this.showBeasts();
    this.ring.visible = true;
    if (this.ramp < 1) {
      // a porta abre e deita no chão, como uma rampa
      this.busy = true;
      sfx('pound');
      await this.animate(1.2, (k) => this.vale.setRamp(k));
      this.vale.setRamp(1);
      this.ramp = 1;
      this.d.orbit.shake = 0.15;
      this.busy = false;
    }
  }

  protected afterSkill() {
    this.ring.visible = false;
    this.showBeasts();
  }

  protected pieceSpot() {
    return null;
  }

  /** a ajuda aponta para trás do próximo casal (de onde a criança empurra na direção da porta) */
  protected skillObjective(): Spot | null {
    const i = PAIRS.findIndex((_, k) => !this.state.got.includes(k));
    if (i < 0) return null;
    const bs = this.beasts.filter((b) => b.pair === i);
    if (bs.some((b) => b.enter > 0)) return null;
    const cx = (bs[0].x + bs[1].x) / 2,
      cz = (bs[0].z + bs[1].z) / 2,
      dx = cx - RAMP.x,
      dz = cz - RAMP.z,
      dd = Math.hypot(dx, dz) || 1;
    return { x: cx + (dx / dd) * 3.2, z: cz + (dz / dd) * 3.2 };
  }

  /** cada animal: se afasta da criança, fica perto do par e, perto da porta, vai sozinho até ela */
  private herd(dt: number) {
    const p = this.d.player,
      s = this.state,
      col = this.d.camp.col;
    for (const b of this.beasts) {
      if (s.got.includes(b.pair) || b.enter > 0) continue;
      const mate = this.beasts.find((o) => o !== b && o.pair === b.pair)!;
      let fx = 0,
        fz = 0;
      const dx = b.x - p.x,
        dz = b.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < SHOO_R && d > 0.01 && !this.busy) {
        const k = Math.min(1, (SHOO_R - d) / (SHOO_R - 1.5)) * 4.5; // perto, eles andam ligeiro; longe, só um passinho
        fx += (dx / d) * k;
        fz += (dz / d) * k;
      }
      const mx = mate.x - b.x,
        mz = mate.z - b.z,
        md = Math.hypot(mx, mz) || 1;
      if (md > 2.6) {
        fx += (mx / md) * 1.4;
        fz += (mz / md) * 1.4;
      } else if (md < 1.5) {
        fx -= (mx / md) * 1;
        fz -= (mz / md) * 1;
      }
      const rx = RAMP.x - b.x,
        rz = RAMP.z - b.z,
        rd = Math.hypot(rx, rz) || 1;
      if (rd < 9) {
        fx += (rx / rd) * 1.6;
        fz += (rz / rd) * 1.6;
      }
      const max = PAIRS[b.pair].id === 'elephant' ? 3 : 3.6,
        fl = Math.hypot(fx, fz);
      if (fl > max) {
        fx = (fx / fl) * max;
        fz = (fz / fl) * max;
      }
      const a = Math.min(1, dt * 4);
      b.vx += (fx - b.vx) * a;
      b.vz += (fz - b.vz) * a;
      const body = { x: b.x + b.vx * dt, y: H(b.x, b.z), z: b.z + b.vz * dt };
      col.pushOut(body, PAIRS[b.pair].id === 'elephant' ? 1.1 : 0.7);
      b.x = body.x;
      b.z = body.z;
      this.pose(b, dt);
    }
    // casal inteiro na porta: entram juntos
    PAIRS.forEach((_, i) => {
      if (s.got.includes(i) || this.busy) return;
      const bs = this.beasts.filter((b) => b.pair === i);
      if (bs.every((b) => b.enter === 0 && Math.hypot(b.x - RAMP.x, b.z - RAMP.z) < RAMP_R)) void this.board(i);
    });
  }

  private pose(b: Beast, dt: number, still = false) {
    const sp = Math.hypot(b.vx, b.vz);
    b.root.position.set(b.x, H(b.x, b.z), b.z);
    if (sp > 0.25) b.root.rotation.y = angLerp(b.root.rotation.y, Math.atan2(b.vx, b.vz), Math.min(1, dt * 8));
    b.ph += dt * (still ? 0 : 3 + sp * 2.5);
    const sw = sp > 0.25 && !still ? Math.sin(b.ph * 2) * 0.5 : 0;
    b.legs.forEach((l, k) => (l.rotation.x = (k % 3 === 0 ? 1 : -1) * sw));
    b.head.rotation.x = sp > 0.25 ? 0 : Math.sin(b.ph * 0.4) * 0.12 + 0.1; // pastando quando parado
  }

  /** o casal sobe pela porta aberta e some lá dentro */
  private async board(i: number) {
    const bs = this.beasts.filter((b) => b.pair === i);
    this.busy = true;
    sfx('yay');
    const from = bs.map((b) => ({ x: b.x, z: b.z }));
    await this.animate(1.8, (k) => {
      bs.forEach((b, j) => {
        b.enter = Math.max(0.001, k);
        const tx = DOOR.x + (j ? 0.7 : -0.7),
          tz = ARK.z + ARK.wid / 2 - 0.5;
        b.vx = (tx - from[j].x) * 0.6;
        b.vz = (tz - from[j].z) * 0.6;
        b.x = from[j].x + (tx - from[j].x) * k;
        b.z = from[j].z + (tz - from[j].z) * k;
        this.pose(b, 1 / 60);
      });
    });
    for (const b of bs) {
      b.enter = 1;
      b.root.visible = false;
    }
    this.d.fx.puff(DOOR.x, 2.5, DOOR.z + 1, { n: 18, tex: sparkTex, color: 0xffb6c8, add: true, sp: 3, up: 2.5, s: 0.5, life: 0.8 });
    this.busy = false;
    const sk = this.content.skill as DayContent['skill'] & Record<string, string>;
    if (this.state.got.length === 0) this.d.hud.say(sk.inside, 3500);
    this.piece(i, new THREE.Vector3(DOOR.x, 3, DOOR.z + 1));
  }

  /* ---------- Pedrito: jogo da memória ---------- */

  protected pedritoSpot(): Spot {
    return PED3_SPOT;
  }

  protected async pedritoChallenge() {
    const m = this.content.memory as { title: string; prompt: string; cards: { id: AnimalId; name: string }[] };
    const imgs = renderAnimals(m.cards.map((c) => c.id));
    this.busy = true;
    await this.d.task.memory(m.title, m.prompt, m.cards.map((c) => ({ ...c, img: imgs[c.id] })));
    sfx('yay');
    this.d.sting('vitoria');
    this.busy = false;
  }

  /* ---------- a Voz ---------- */

  protected restore(k: number) {
    const b = Math.sin(k * Math.PI);
    this.vale.glow(b);
    this.beam.visible = k < 1;
    (this.beam.material as THREE.MeshBasicMaterial).opacity = b * 0.45;
  }

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(t * 4) * 0.2;
    if (this.state.step === 'skill') this.herd(dt);
  }
}

import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { Vale } from '../../world/vale';
import { H } from '../../world/terrain';
import { ARK, BUCKET, DOOR, DOOR_PICK, FAMILY_SPOTS, FOOD_FROM, NOE_SPOT, PED2_SPOT, PITCH_REACH, PITCH_SEGS, ROOF_EAVE, SCAFFOLD, Spot } from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';

/*
 * Mundo 2, Missão 2: a arca fica pronta (Gn 6:14-16, 21). Pouca leitura e muita ação:
 * a criança cobre o casco de betume andando com o balde ao longo da arca, leva a porta até o lado da arca
 * e, do alto do andaime, põe o telhado com a janela de um côvado. O Pedrito pergunta o que tanta gente e
 * tantos animais vão comer: os dois levam feno, frutas e pães da família até a porta.
 * No fim, perto de Noé, a Voz diz um trecho de Gn 6:16. Deus não é representado: só a Voz e a luz.
 */

/** 0 betume, 1 porta, 2 telhado com a janela (nesta ordem) */
type Task = 0 | 1 | 2;

export class ArcaMission2 extends DayMission {
  readonly pieces = 3;
  readonly pedParts = 3;
  protected touchPieces = false;
  protected pedritoFollows = true;
  protected globeAt = { x: NOE_SPOT.x, z: NOE_SPOT.z - 4 };

  /** o que a criança carrega agora */
  private hand: 'bucket' | 'door' | number | null = null;
  /** faixas de betume já pintadas nesta tentativa */
  private painted: boolean[] = PITCH_SEGS.map(() => false);
  private painting = PITCH_SEGS.map(() => 0);
  private bucketIt: Interactable;
  private doorPick: Interactable;
  private doorSpot: Interactable;
  private roofIt: Interactable;
  private ring: THREE.Mesh;
  private beam: THREE.Mesh;
  private pedDoneAll: (() => void) | null = null;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private vale: Vale,
    noe: { rig: Rig; id: string; inter: Interactable },
  ) {
    super(d, 'arca02', 2, content, bible, club, noe, NOE_SPOT);
    const inter = d.camp.inter,
      g = vale.group;
    this.bucketIt = inter.add({ id: 'a2-bucket', x: BUCKET.x, z: BUCKET.z, y: H(BUCKET.x, BUCKET.z), w: 2.2, h: 1.8, name: 'Betume', label: 'Pegar o betume', who: 'Tico', text: 'Betume quentinho para a arca.', off: true });
    this.doorPick = inter.add({ id: 'a2-door-pick', x: DOOR_PICK.x, z: DOOR_PICK.z, y: H(DOOR_PICK.x, DOOR_PICK.z), w: 3.4, h: 4, name: 'Porta', label: 'Pegar a porta', who: 'Tico', text: 'A porta da arca.', off: true });
    this.doorSpot = inter.add({ id: 'a2-door', x: DOOR.x, z: DOOR.z, w: 3.4, h: 4.4, name: 'Arca', label: 'Colocar a porta', who: 'Tico', text: 'Aqui fica a porta da arca.', off: true });
    const top = SCAFFOLD[SCAFFOLD.length - 1];
    this.roofIt = inter.add({ id: 'a2-roof', x: top.x, z: top.z, y: top.top, w: 1.8, h: 2.4, name: 'Telhado', label: 'Pôr o telhado', who: 'Tico', text: 'O alto do andaime.', off: true });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.ring.position.set(DOOR.x, H(DOOR.x, DOOR.z) + 0.06, DOOR.z + 0.6);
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

  /** abre com a Missão 1 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca01?.step === 'done';
  }

  protected globeY() {
    return ROOF_EAVE + 2.6;
  }

  private get txt() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }
  private get foodTxt() {
    return this.content.food as { start: string; needFood: string; hasFood: string; give: { who: string; line: string }[]; stored: string[] };
  }

  /* ---------- o que fica ---------- */

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('skill'),
      has = (i: Task) => past || s.got.includes(i),
      ready = this.d.save.data.arca01?.step === 'done'; // sem o casco, nada disto aparece
    this.vale.setPitch(ready && has(0) ? 1 : 0);
    this.vale.setDoor(ready && has(1) ? 1 : 0);
    this.vale.setDoorPile(!has(1));
    this.vale.setRoof(ready && has(2) ? 1 : 0);
  }

  protected resetLasting() {
    this.vale.setPitch(0);
    this.vale.setDoor(0);
    this.vale.setDoorPile(true);
    this.vale.setRoof(0);
    PITCH_SEGS.forEach((_, i) => this.vale.pitchSeg(i, 0));
  }

  protected enter() {
    this.drop();
    this.painted = PITCH_SEGS.map(() => false);
    this.painting = PITCH_SEGS.map(() => 0);
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1);
    this.applyLasting();
  }

  protected leave() {
    this.drop();
    PITCH_SEGS.forEach((_, i) => this.vale.pitchSeg(i, 0));
    for (const o of [this.bucketIt, this.doorPick, this.doorSpot, this.roofIt]) o.off = true;
    this.ring.visible = false;
    this.beam.visible = false;
    this.pedDoneAll = null;
    this.wives(false);
  }

  private drop() {
    this.hand = null;
    this.carry(null);
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: betume, porta e telhado ---------- */

  /** a tarefa da vez (3 = todas feitas) */
  private task(): number {
    for (let i = 0; i < 3; i++) if (!this.state.got.includes(i)) return i;
    return 3;
  }

  protected beginSkill() {
    this.sync();
  }

  private sync() {
    const s = this.state,
      on = this.active && s.step === 'skill',
      t = this.task();
    this.bucketIt.off = !(on && t === 0);
    this.bucketIt.label = this.hand === 'bucket' ? 'Já estou com o balde' : 'Pegar o betume';
    this.doorPick.off = !(on && t === 1 && this.hand !== 'door');
    const ped = this.active && s.step === 'pedrito' && this.pedStarted;
    this.doorSpot.off = !((on && t === 1) || ped);
    this.doorSpot.label = ped ? 'Guardar a comida' : 'Colocar a porta';
    this.roofIt.off = !(on && t === 2);
    this.ring.visible = (on && this.hand === 'door') || (ped && typeof this.hand === 'number');
    this.wives(ped);
  }

  /** na etapa do Pedrito, as esposas dão a comida (as falas de sempre voltam depois) */
  private wives(food: boolean) {
    FOOD_FROM.forEach((id, i) => {
      const it = this.d.camp.inter.byId('fam-' + id);
      if (it) it.label = food && !this.state.ped.includes(i) ? 'Pegar a comida' : 'Conversar';
    });
  }

  protected skillInteract(o: Interactable) {
    const sk = this.txt;
    if (o === this.bucketIt) {
      if (this.hand !== 'bucket') {
        sfx('ui');
        this.hand = 'bucket';
        this.carry(this.vale.bucket);
        this.d.hud.say(sk.gotBucket, 5000);
      }
      this.sync();
      return true;
    }
    if (o === this.doorPick) {
      sfx('ui');
      this.hand = 'door';
      this.carry(this.vale.door);
      this.vale.setDoorPile(false);
      this.d.hud.say(sk.gotDoor, 4500);
      this.sync();
      return true;
    }
    if (o === this.doorSpot) {
      if (this.hand !== 'door') this.d.hud.say(sk.needDoor, 3500);
      else void this.placeDoor();
      return true;
    }
    if (o === this.roofIt) {
      // o telhado só se põe lá de cima: é preciso subir o andaime pulando
      if (this.d.player.y < SCAFFOLD[SCAFFOLD.length - 1].top - 1) this.d.hud.say(sk.climb, 4000);
      else void this.placeRoof();
      return true;
    }
    return false;
  }

  /** com o balde na mão, cada faixa do casco que a criança encosta fica preta de betume */
  private paintTick(dt: number) {
    if (this.hand !== 'bucket' || this.busy || this.task() !== 0) return;
    const p = this.d.player,
      side = ARK.z + ARK.wid / 2,
      close = p.z > side - 0.5 && p.z < side + PITCH_REACH && p.y < 3;
    PITCH_SEGS.forEach((sg, i) => {
      if (this.painted[i]) return;
      if (this.painting[i] > 0 || (close && Math.abs(p.x - sg.x) < sg.len / 2)) {
        if (this.painting[i] === 0) sfx('ui');
        this.painting[i] = Math.min(1, this.painting[i] + dt * (REDUCED_MOTION ? 99 : 2.2));
        this.vale.pitchSeg(i, this.painting[i]);
        if (this.painting[i] >= 1) this.segDone(i, sg.x);
      }
    });
  }

  private segDone(i: number, x: number) {
    this.painted[i] = true;
    this.d.fx.puff(x, 3, ARK.z + ARK.wid / 2 + 0.8, { n: 10, color: 0x3b2b1f, sp: 2, up: 1.5, s: 0.4 });
    const left = this.painted.filter((v) => !v).length;
    if (left === 0) void this.pitchDone();
    else if (left === PITCH_SEGS.length - 1) this.d.hud.say(this.txt.firstStripe, 4500);
  }

  private async pitchDone() {
    this.busy = true;
    this.drop();
    this.sync();
    await this.animate(1.2, (k) => this.vale.setPitch(k));
    this.vale.setPitch(1);
    this.busy = false;
    this.piece(0, new THREE.Vector3(this.d.player.x, this.d.player.y + 2.5, this.d.player.z));
    this.sync();
  }

  private async placeDoor() {
    this.busy = true;
    this.drop();
    this.sync();
    let hits = 0;
    await this.animate(1.2, (k) => {
      this.vale.setDoor(k);
      if (k * 4 > hits + 1 && hits < 3) {
        hits++;
        sfx('pound');
      }
    });
    this.vale.setDoor(1);
    this.d.orbit.shake = 0.15;
    this.busy = false;
    this.piece(1, new THREE.Vector3(DOOR.x, 3, DOOR.z));
    this.sync();
  }

  private async placeRoof() {
    this.busy = true;
    this.roofIt.off = true;
    await this.animate(1.6, (k) => this.vale.setRoof(k));
    this.vale.setRoof(1);
    sfx('pound');
    this.d.orbit.shake = 0.25;
    this.d.fx.puff(ARK.x, ROOF_EAVE + 1, ARK.z, { n: 20, color: 0xd9b07a, sp: 6, up: 2, s: 0.5 });
    this.busy = false;
    const top = SCAFFOLD[SCAFFOLD.length - 1];
    this.piece(2, new THREE.Vector3(top.x, top.top + 1.5, top.z));
    this.sync();
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.drop();
    this.sync();
  }

  protected skillObjective(): Spot | null {
    const t = this.task();
    if (t === 0) {
      if (this.hand !== 'bucket') return BUCKET;
      const i = this.painted.findIndex((v) => !v);
      return i >= 0 ? { x: PITCH_SEGS[i].x, z: ARK.z + ARK.wid / 2 + 1.6 } : null;
    }
    if (t === 1) return this.hand === 'door' ? DOOR : DOOR_PICK;
    if (t === 2) return SCAFFOLD[SCAFFOLD.length - 1];
    return null;
  }

  /* ---------- Pedrito: comida para todos (Gn 6:21) ---------- */

  protected pedritoSpot(): Spot {
    return PED2_SPOT;
  }

  protected pedritoChallenge() {
    this.sync();
    if (this.state.ped.length >= this.pedParts) return Promise.resolve();
    this.d.hud.say(this.foodTxt.start, 6000);
    return new Promise<void>((res) => (this.pedDoneAll = res));
  }

  protected pedritoObjective(): Spot | null {
    if (typeof this.hand === 'number') return DOOR;
    const p = this.d.player;
    let best: Spot | null = null,
      bd = Infinity;
    FOOD_FROM.forEach((id, i) => {
      const s = FAMILY_SPOTS[id];
      if (this.state.ped.includes(i) || !s) return;
      const dd = Math.hypot(p.x - s.x, p.z - s.z);
      if (dd < bd) {
        bd = dd;
        best = s;
      }
    });
    return best;
  }

  protected pedritoInteract(o: Interactable) {
    const f = this.foodTxt;
    const i = FOOD_FROM.findIndex((id) => o.id === 'fam-' + id);
    if (i >= 0) {
      if (this.state.ped.includes(i)) return false; // já deu: conversa normal
      if (typeof this.hand === 'number') {
        this.d.hud.say(f.hasFood, 3500);
        return true;
      }
      void this.takeFood(i);
      return true;
    }
    if (o === this.doorSpot) {
      if (typeof this.hand !== 'number') this.d.hud.say(f.needFood, 3500);
      else this.store(this.hand);
      return true;
    }
    return false;
  }

  private async takeFood(i: number) {
    const g = this.foodTxt.give[i];
    this.busy = true;
    await this.talk(g.who, [g.line]);
    this.busy = false;
    sfx('ui');
    this.hand = i;
    this.carry(this.vale.food[i]);
    this.d.hud.say(this.foodTxt.hasFood, 4000);
    this.sync();
  }

  private store(i: number) {
    this.drop();
    this.pedDone(i);
    sfx('coin');
    this.d.sting('faisca');
    this.d.fx.puff(DOOR.x, 2.5, DOOR.z, { n: 18, tex: sparkTex, color: 0xffe28a, add: true, sp: 3, up: 2.5, s: 0.5, life: 0.8 });
    this.d.hud.say(this.foodTxt.stored[i], 5000);
    this.sync();
    if (this.state.ped.length >= this.pedParts && this.pedDoneAll) {
      const done = this.pedDoneAll;
      this.pedDoneAll = null;
      this.wives(false);
      setTimeout(done, REDUCED_MOTION ? 0 : 1500);
    }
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
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 5) * 0.25;
    if (this.state.step === 'skill') this.paintTick(dt);
  }
}

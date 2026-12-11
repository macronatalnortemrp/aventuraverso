import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { animate } from '../../world/builders/kid';
import { FAMILIA_NOE } from '../../world/builders/arca';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { H } from '../../world/terrain';
import {
  BARREL,
  DOOR,
  FAMILY_INSIDE,
  HAY,
  INSIDE,
  INSIDE_ARRIVE,
  LANTERNS,
  MANGER,
  NOE_INSIDE,
  NOE_SPOT,
  PED2_SPOT,
  PED4_SPOT,
  STAIR_RUN,
  STAIR_STEPS,
  Spot,
  TROUGH,
  deckY,
  stair,
} from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';

/*
 * Mundo 2, Missão 4: a porta se fecha e a chuva começa (Gn 7). A criança entra na arca com a família
 * e cuida dos animais nos três andares: água no andar de baixo, feno no segundo e as lamparinas no terceiro.
 * Um trovão assusta os bichos e o Pedrito propõe acalmá-los montando o Voto. No fim, perto de Noé,
 * a Voz diz "e o Senhor o fechou dentro" (Gn 7:16): a porta se fecha, a chuva cai e a arca boia.
 * Deus não é representado: só a Voz e a luz. O dilúvio é contado com calma: ninguém aparece na água.
 */

type Hand = 'bucket' | 'hay' | null;

export class ArcaMission4 extends DayMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: NOE_INSIDE.x, z: NOE_INSIDE.z };

  private hand: Hand = null;
  private lit = [false, false, false];
  private inside = false;
  private its: Record<'barrel' | 'trough' | 'hay' | 'manger', Interactable>;
  private lampIts: Interactable[];
  private family: Rig[] = [];
  private noe: { rig: Rig; inter: Interactable };
  /** próximo trovão (tempo do jogo; -1 = marcar ao entrar) */
  private thunderAt = -1;
  private flashK = 0;
  private rocking = 0;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private vale: Vale,
    private ark: ArkInside,
    noe: { rig: Rig; id: string; inter: Interactable },
  ) {
    super(d, 'arca04', 4, content, bible, club, noe, NOE_SPOT);
    this.noe = noe;
    const inter = d.camp.inter,
      y0 = deckY(0),
      y1 = deckY(1),
      y2 = deckY(2);
    const add = (id: string, s: Spot, y: number, name: string, label: string, w = 2.2) => inter.add({ id, x: s.x, z: s.z, y, w, h: 2, name, label, who: 'Tico', text: name, off: true });
    this.its = {
      barrel: add('a4-barrel', BARREL, y0, 'Barril de água', 'Pegar água'),
      trough: add('a4-trough', TROUGH, y0, 'Cocho', 'Pôr a água', 3.6),
      hay: add('a4-hay', HAY, y1, 'Feno', 'Pegar feno', 2.6),
      manger: add('a4-manger', MANGER, y1, 'Manjedoura', 'Pôr o feno', 3.4),
    };
    this.lampIts = LANTERNS.map((s, i) => add('a4-lamp' + i, s, y2, 'Lamparina', 'Acender'));
    // a família, no andar de cima (só aparece com a criança dentro)
    FAMILIA_NOE.filter((f) => f.id !== 'noe').forEach((f, i) => {
      const s = FAMILY_INSIDE[i],
        r = f.make();
      r.root.position.set(s.x, y2, s.z);
      r.root.rotation.y = s.ry ?? 0;
      ark.decks[2].add(r.root);
      this.family.push(r);
    });
    this.init();
  }

  /** abre com a Missão 3 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca03?.step === 'done';
  }

  protected globeY() {
    return deckY(2) + 3;
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }

  /* ---------- entrar e sair da arca ---------- */

  /** andar onde a criança está agora */
  private deck() {
    return Math.max(0, Math.min(2, Math.floor((this.d.player.y - INSIDE.y0 + 0.6) / INSIDE.deckH)));
  }

  private setInside(on: boolean) {
    this.inside = on;
    this.vale.group.visible = !on;
    this.ark.group.visible = on;
    this.ark.setSolid(on);
    this.vale.tap.length = 0;
    if (on) this.vale.tap.push(...this.ark.floors);
    // Noé entra junto: o mesmo boneco, no andar de cima
    const { rig, inter } = this.noe,
      s = on ? NOE_INSIDE : NOE_SPOT,
      y = on ? deckY(2) : H(s.x, s.z);
    (on ? this.ark.decks[2] : this.vale.group).add(rig.root);
    rig.root.position.set(s.x, y, s.z);
    rig.root.rotation.y = s.ry ?? 0;
    Object.assign(inter, { x: s.x, z: s.z, y });
    inter.mesh?.position.set(s.x, y + 1.9, s.z);
    this.d.orbit.setZoom(on ? 10 : 13);
    this.d.daylight.set(on ? 0.35 : 0, REDUCED_MOTION || !on ? 0 : 1.5);
  }

  private async goIn() {
    if (this.inside) return;
    this.busy = true;
    this.d.hud.fade(true);
    await this.wait(0.45);
    this.setInside(true);
    this.d.place(INSIDE_ARRIVE.x, INSIDE_ARRIVE.z, INSIDE_ARRIVE.ry ?? Math.PI, deckY(0));
    Object.assign(this.pedFollow, { x: INSIDE_ARRIVE.x + 1.5, z: INSIDE_ARRIVE.z - 1.5, y: deckY(0) });
    sfx('pound');
    this.d.hud.fade(false);
    this.busy = false;
    this.thunderAt = -1;
  }

  /* ---------- o que fica ---------- */

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('skill'),
      has = (i: number) => past || s.got.includes(i);
    this.ark.setWater(has(0));
    this.ark.setHay(has(1));
    for (let i = 0; i < 3; i++) this.ark.setLamp(i, has(2) || this.lit[i]);
    this.ark.setRain(this.done ? 1 : 0);
    // a família entrou: a porta da arca fica fechada no vale
    if (this.done || stepIndex(s.step) > stepIndex('start')) {
      this.vale.setRamp(0);
      this.vale.setDoor(1);
    }
  }

  protected resetLasting() {
    this.lit = [false, false, false];
    this.ark.setWater(false);
    this.ark.setHay(false);
    for (let i = 0; i < 3; i++) this.ark.setLamp(i, false);
    this.ark.setRain(0);
  }

  protected enter() {
    this.hand = null;
    this.lit = [false, false, false];
    this.rocking = 0;
    this.applyLasting();
    // voltando no meio da missão: a criança já estava dentro da arca
    if (this.state.step !== 'start') {
      this.setInside(true);
      this.d.place(INSIDE_ARRIVE.x, INSIDE_ARRIVE.z, INSIDE_ARRIVE.ry ?? Math.PI, deckY(0));
      Object.assign(this.pedFollow, { x: INSIDE_ARRIVE.x + 1.5, z: INSIDE_ARRIVE.z - 1.5, y: deckY(0) });
    }
  }

  protected leave() {
    this.hand = null;
    this.carry(null);
    for (const o of [...Object.values(this.its), ...this.lampIts]) o.off = true;
    this.ark.group.position.y = 0;
    if (this.inside) {
      this.setInside(false);
      // sai pela porta, no vale
      this.d.place(DOOR.x, DOOR.z + 6, 0);
    }
    this.d.daylight.set(0, 0);
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: cuidar dos animais nos três andares ---------- */

  protected async beginSkill() {
    await this.goIn();
    this.sync();
    this.d.hud.say(this.sk.inside, 6000);
  }

  private sync() {
    const on = this.active && this.state.step === 'skill',
      g = this.state.got;
    this.its.barrel.off = !(on && !g.includes(0));
    this.its.trough.off = !(on && !g.includes(0));
    this.its.hay.off = !(on && !g.includes(1));
    this.its.manger.off = !(on && !g.includes(1));
    this.lampIts.forEach((o, i) => (o.off = !(on && !g.includes(2) && !this.lit[i])));
  }

  protected skillInteract(o: Interactable) {
    const sk = this.sk,
      at = (s: Spot, y: number) => new THREE.Vector3(s.x, y + 1.6, s.z);
    if (o === this.its.barrel || o === this.its.hay) {
      const want: Hand = o === this.its.barrel ? 'bucket' : 'hay';
      if (this.hand && this.hand !== want) {
        this.d.hud.say(sk.handsFull, 3500);
        return true;
      }
      sfx('ui');
      this.hand = want;
      this.carry(want === 'bucket' ? this.ark.bucket : this.ark.hay);
      this.d.hud.say(want === 'bucket' ? sk.gotWater : sk.gotHay, 4500);
      return true;
    }
    if (o === this.its.trough) {
      if (this.hand !== 'bucket') return void this.d.hud.say(sk.needWater, 3500), true;
      this.hand = null;
      this.carry(null);
      sfx('splash');
      this.ark.setWater(true);
      this.d.fx.puff(TROUGH.x, deckY(0) + 0.8, TROUGH.z, { n: 14, color: 0x9fe0f0, sp: 2, up: 2, s: 0.3 });
      this.d.hud.say(sk.water, 4000);
      this.piece(0, at(TROUGH, deckY(0)));
      this.sync();
      return true;
    }
    if (o === this.its.manger) {
      if (this.hand !== 'hay') return void this.d.hud.say(sk.needHay, 3500), true;
      this.hand = null;
      this.carry(null);
      sfx('ui');
      this.ark.setHay(true);
      this.d.fx.puff(MANGER.x, deckY(1) + 1, MANGER.z, { n: 12, color: 0xe8c35a, sp: 2, up: 1.5, s: 0.35 });
      this.d.hud.say(sk.hay, 4000);
      this.piece(1, at(MANGER, deckY(1)));
      this.sync();
      return true;
    }
    const li = this.lampIts.indexOf(o);
    if (li >= 0) {
      sfx('plim');
      this.lit[li] = true;
      this.ark.setLamp(li, true);
      const left = this.lit.filter((v) => !v).length;
      if (left === 0) this.piece(2, at(LANTERNS[li], deckY(2)));
      else this.d.hud.say(sk.lamp, 3000);
      this.sync();
      return true;
    }
    return false;
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.hand = null;
    this.carry(null);
    this.sync();
  }

  /** ajuda: o lugar da tarefa ou, se ela é em outro andar, a escada certa */
  private via(target: Spot, deck: number): Spot {
    const here = this.deck();
    if (deck > here) {
      const s = stair(here);
      return { x: s.x0 - s.dir * 0.8, z: s.z };
    }
    if (deck < here) {
      const s = stair(here - 1);
      return { x: s.x0 + s.dir * (STAIR_STEPS * STAIR_RUN - 0.6), z: s.z + 1.4 };
    }
    return target;
  }

  protected skillObjective(): Spot | null {
    if (!this.inside) return null;
    const g = this.state.got;
    if (this.hand === 'bucket') return this.via(TROUGH, 0);
    if (this.hand === 'hay') return this.via(MANGER, 1);
    if (!g.includes(0)) return this.via(BARREL, 0);
    if (!g.includes(1)) return this.via(HAY, 1);
    const i = this.lit.findIndex((v) => !v);
    return i >= 0 ? this.via(LANTERNS[i], 2) : null;
  }

  /* ---------- Pedrito: acalmar os animais com o Voto ---------- */

  protected pedritoSpot(): Spot {
    return this.inside ? PED4_SPOT : PED2_SPOT;
  }

  protected pedritoY(sp: Spot) {
    return this.inside ? deckY(2) : super.pedritoY(sp);
  }

  protected pedritoObjective(): Spot | null {
    return null;
  }

  objective() {
    const o = super.objective();
    // Pedrito e Noé ficam no andar de cima: a ajuda leva pela escada
    if (o && this.inside && (this.state.step === 'pedrito' || this.state.step === 'globe')) {
      const v = this.via({ x: o.x, z: o.z }, 2);
      return { ...o, x: v.x, z: v.z };
    }
    return o;
  }

  protected async pedritoChallenge() {
    const v = this.club.ideals.voto,
      p = this.content.pedrito as DayContent['pedrito'] & { distractors?: string[]; lit?: string };
    if (!v) return;
    this.busy = true;
    sfx('thunder');
    this.flash(0.6);
    const words = v.text.replace(/[.,;:!?]/g, '').split(/\s+/).filter(Boolean);
    await this.d.task.words(v.title, words, p.distractors ?? [], `no ${v.title}`);
    sfx('yay');
    this.d.sting('vitoria');
    // os bichos se acalmam: coraçõezinhos pelos andares
    for (const a of this.ark.animals) {
      const w = new THREE.Vector3();
      a.root.getWorldPosition(w);
      this.d.fx.puff(w.x, w.y + 2, w.z, { n: 6, tex: sparkTex, color: 0xffb6c8, add: true, sp: 1.2, up: 1.5, s: 0.4, life: 1 });
    }
    if (p.lit) await this.talk('Tico', [p.lit]);
    this.busy = false;
  }

  /* ---------- a Voz: a porta se fecha, a chuva cai e a arca boia ---------- */

  protected restore(k: number) {
    this.flash(Math.sin(k * Math.PI) * 0.7);
  }

  protected async afterGlobe() {
    sfx('pound');
    this.d.orbit.shake = 0.3;
    await this.wait(0.5);
    sfx('thunder');
    await this.animate(2.2, (k) => this.ark.setRain(k));
    this.ark.setRain(1);
    this.rocking = 1; // a água levanta a arca: ela balança devagar
    await this.talk('Tico', (this.content.globe as { rain?: string[] }).rain ?? []);
  }

  private flash(k: number) {
    this.flashK = Math.max(this.flashK, k);
    this.ark.flash(this.flashK);
  }

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    if (!this.inside) return;
    this.ark.showDeck(this.deck());
    this.ark.update(dt, t);
    // trovões ao longe enquanto a criança trabalha (só um clarão suave, sem susto)
    if (this.thunderAt < 0) this.thunderAt = t + 12;
    if (!this.busy && t > this.thunderAt && this.state.step !== 'globe') {
      this.thunderAt = t + 18 + Math.random() * 10;
      sfx('thunder');
      this.flash(0.4);
    }
    if (this.flashK > 0) {
      this.flashK = Math.max(0, this.flashK - dt * 1.5);
      this.ark.flash(this.flashK);
    }
    if (this.rocking > 0 && !REDUCED_MOTION) this.ark.group.position.y = Math.sin(t * 0.9) * 0.12;
    for (const r of this.family) animate(r, dt, {});
  }
}

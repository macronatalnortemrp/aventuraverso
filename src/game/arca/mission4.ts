import * as THREE from 'three';
import { DayContent, Bible, ClubTexts } from '../days/base';
import { ArcaInsideMission } from './inside';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { BARREL, HAY, LANTERNS, MANGER, NOE_INSIDE, NOE_SPOT, PED2_SPOT, PED4_SPOT, Spot, TROUGH, deckY } from '../../world/valeLayout';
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

export class ArcaMission4 extends ArcaInsideMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: NOE_INSIDE.x, z: NOE_INSIDE.z };

  private hand: Hand = null;
  private lit = [false, false, false];
  private its: Record<'barrel' | 'trough' | 'hay' | 'manger', Interactable>;
  private lampIts: Interactable[];
  /** próximo trovão (tempo do jogo; -1 = marcar ao entrar) */
  private thunderAt = -1;
  private flashK = 0;
  private rocking = 0;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    vale: Vale,
    ark: ArkInside,
    noe: { rig: Rig; id: string; inter: Interactable },
  ) {
    super(d, 'arca04', 4, content, bible, club, vale, ark, noe, NOE_SPOT);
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
    this.init();
  }

  /** abre com a Missão 3 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca03?.step === 'done';
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }

  protected async goIn() {
    await super.goIn();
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
    // a janela é de todas as missões dentro da arca: cada uma acerta o céu quando começa
    if (this.active) this.ark.setRain(this.done ? 1 : 0);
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
  }

  protected enter() {
    this.hand = null;
    this.lit = [false, false, false];
    this.rocking = 0;
    this.ark.setRain(0);
    this.ark.setSun(0);
    this.ark.setWindow(0);
    this.ark.setDoorIn(0);
    this.applyLasting();
    // voltando no meio da missão: a criança já estava dentro da arca
    if (this.state.step !== 'start') {
      this.setInside(true);
      this.placeInside();
    }
  }

  protected leave() {
    this.hand = null;
    this.carry(null);
    for (const o of [...Object.values(this.its), ...this.lampIts]) o.off = true;
    // com a porta fechada pela Voz, começa o dilúvio: a criança volta ao acampamento
    this.goOut(this.done);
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

  protected pedritoObjective(): Spot | null {
    return null;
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
    this.insideTick(dt, t);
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
  }
}

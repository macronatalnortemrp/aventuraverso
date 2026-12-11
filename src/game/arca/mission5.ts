import * as THREE from 'three';
import { DayContent, Bible, ClubTexts } from '../days/base';
import { ArcaInsideMission } from './inside';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { FALLEN, INSIDE_TOP_ARRIVE, NOE_INSIDE, PED4_SPOT, Spot, deckY } from '../../world/valeLayout';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { windGame, WindText } from '../../ui/minigames';

/*
 * Mundo 2, Missão 5: Deus se lembra de Noé (Gn 8:1-5). A chuva parou, mas a tempestade deixou a arca bagunçada:
 * a criança arruma o que caiu nos três andares (palavra da Lei: colaborador). O Pedrito quer ver a água baixar:
 * no minijogo a criança sopra o vento, a água desce e ela marca os cumes dos montes; a arca repousa no mais alto.
 * No fim, perto de Noé, a Voz diz o começo de Gn 8:1 e o sol entra pela janela.
 * Deus não é representado: só a Voz e a luz. A criança não sai da arca durante o dilúvio.
 */

interface Item {
  g: THREE.Group;
  /** frutas espalhadas (só no cesto) */
  bits: THREE.Object3D[];
  inter: Interactable;
  tidy: boolean;
}

const SACK = 0xb08a5a,
  CLAY = 0xc0703e,
  WICKER = 0xc9a060;

function makeItem(kind: 'sack' | 'jar' | 'basket'): { g: THREE.Group; bits: THREE.Object3D[] } {
  const g = new THREE.Group(),
    bits: THREE.Object3D[] = [],
    std = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  if (kind === 'sack') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.6), std(SACK));
    b.position.y = 0.5;
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.3, 8), std(0x8a6238));
    tie.position.y = 1.1;
    g.add(b, tie);
  } else if (kind === 'jar') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.9, 10), std(CLAY));
    b.position.y = 0.45;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.25, 10), std(0xa85a2e));
    neck.position.y = 1;
    g.add(b, neck);
  } else {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.5, 12), std(WICKER));
    b.position.y = 0.25;
    g.add(b);
    const fruit = [0xd8402e, 0xf2a93b, 0x7ab648];
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), std(fruit[i]));
      f.position.set(-0.2 + i * 0.2, 0.55, 0);
      g.add(f);
      // a mesma fruta, caída no chão (some quando o cesto é arrumado)
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), std(fruit[i]));
      d.userData.off = new THREE.Vector3(0.7 + i * 0.4, 0.16, (i - 1) * 0.6);
      bits.push(d);
    }
  }
  g.traverse((o) => (o.castShadow = true));
  return { g, bits };
}

export class ArcaMission5 extends ArcaInsideMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: NOE_INSIDE.x, z: NOE_INSIDE.z };

  private items: Item[] = [];
  private rocking = 1;
  private sun = 0;

  constructor(d: MissionDeps, content: DayContent, bible: Bible, club: ClubTexts, vale: Vale, ark: ArkInside, noe: { rig: Rig; id: string; inter: Interactable }) {
    super(d, 'arca05', 5, content, bible, club, vale, ark, noe, NOE_INSIDE);
    this.arrive = { ...INSIDE_TOP_ARRIVE, deck: 2 };
    FALLEN.forEach((f, i) => {
      const { g, bits } = makeItem(f.kind);
      ark.decks[f.deck].add(g);
      for (const b of bits) ark.decks[f.deck].add(b);
      const inter = d.camp.inter.add({ id: 'a5-item' + i, x: f.x, z: f.z, y: deckY(f.deck), w: 2.2, h: 2, name: 'Arrumar', label: 'Arrumar', who: 'Tico', text: 'Arrumar', off: true });
      this.items.push({ g, bits, inter, tidy: false });
    });
    this.init();
  }

  /** abre com a Missão 4 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca04?.step === 'done';
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }

  /* ---------- o que caiu e o que foi arrumado ---------- */

  private pose(i: number, k: number) {
    const f = FALLEN[i],
      it = this.items[i],
      y = deckY(f.deck),
      e = k * k * (3 - 2 * k);
    it.g.position.set(f.x + (f.tx - f.x) * e, y + Math.sin(e * Math.PI) * 0.8, f.z + (f.tz - f.z) * e);
    // caído de lado; arrumado, em pé
    it.g.rotation.set(0, i * 1.3, (1 - e) * (Math.PI / 2 - 0.15));
    if (k < 1) it.g.position.y += (1 - e) * (f.kind === 'basket' ? 0.4 : 0.32);
    it.bits.forEach((b) => {
      const o = b.userData.off as THREE.Vector3;
      b.position.set(f.x + o.x, y + o.y, f.z + o.z);
      b.visible = k < 1;
    });
  }

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('skill');
    this.items.forEach((it, i) => {
      it.tidy = past || s.got.includes(FALLEN[i].deck) || (this.active && it.tidy);
      this.pose(i, it.tidy ? 1 : 0);
    });
  }

  protected resetLasting() {
    this.items.forEach((it, i) => {
      it.tidy = false;
      this.pose(i, 0);
    });
  }

  /** o céu na janela: chuva parando no começo; sol depois da Voz */
  private sky() {
    const s = this.state;
    this.sun = this.done ? 1 : 0;
    this.ark.setRain(stepIndex(s.step) <= stepIndex('skill') && !this.done ? 0.25 : 0);
    this.ark.setSun(this.sun);
    this.ark.setWindow(0);
    this.ark.setDoorIn(0);
    this.rocking = stepIndex(s.step) <= stepIndex('pedrito') && !this.done ? 1 : 0;
  }

  protected enter() {
    for (const it of this.items) it.tidy = false;
    this.applyLasting();
    this.setInside(true);
    this.placeInside();
    this.sky();
    this.sync();
  }

  protected leave() {
    for (const it of this.items) it.inter.off = true;
    this.goOut(true);
  }

  /* ---------- desafio: arrumar a arca depois da tempestade ---------- */

  protected beginSkill() {
    this.sync();
    this.d.hud.say(this.sk.inside, 6000);
  }

  private sync() {
    const on = this.active && this.state.step === 'skill';
    this.items.forEach((it) => (it.inter.off = !(on && !it.tidy)));
  }

  protected skillInteract(o: Interactable) {
    const i = this.items.findIndex((it) => it.inter === o);
    if (i < 0) return false;
    const it = this.items[i],
      f = FALLEN[i];
    if (it.tidy) return true;
    it.tidy = true;
    it.inter.off = true;
    sfx('ui');
    void this.animate(REDUCED_MOTION ? 0.01 : 0.6, (k) => this.pose(i, k)).then(() => {
      this.pose(i, 1);
      sfx('plim');
      this.d.fx.puff(f.tx, deckY(f.deck) + 1, f.tz, { n: 10, color: 0xffe9a0, sp: 1.6, up: 1.5, s: 0.3 });
      const left = this.items.filter((x, j) => FALLEN[j].deck === f.deck && !x.tidy).length;
      if (left === 0) this.piece(f.deck, new THREE.Vector3(f.tx, deckY(f.deck) + 1.6, f.tz));
      else this.d.hud.say(this.sk.one, 3000);
    });
    return true;
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.sync();
    this.ark.setRain(0);
  }

  protected skillObjective(): Spot | null {
    if (!this.inside) return null;
    const here = this.deck();
    const order = this.items.map((it, i) => ({ it, f: FALLEN[i] })).filter((x) => !x.it.tidy);
    if (!order.length) return null;
    const next = order.find((x) => x.f.deck === here) ?? order[0];
    return this.via({ x: next.f.x, z: next.f.z }, next.f.deck);
  }

  /* ---------- Pedrito: o vento de Deus e os cumes dos montes ---------- */

  protected pedritoSpot(): Spot {
    return PED4_SPOT;
  }

  protected async pedritoChallenge() {
    const p = this.content.pedrito as DayContent['pedrito'] & { wind: WindText; lit?: string; title?: string };
    this.busy = true;
    await this.d.task.canvas('Pedrito', p.title ?? 'O vento', p.wind.start, windGame(p.wind));
    sfx('yay');
    this.d.sting('vitoria');
    // a arca parou sobre os montes: não balança mais
    this.rocking = 0;
    this.ark.group.position.y = 0;
    if (p.lit) await this.talk('Tico', [p.lit]);
    this.busy = false;
  }

  /* ---------- a Voz: Deus se lembra de Noé, e o sol entra pela janela ---------- */

  protected restore(k: number) {
    this.ark.setSun(Math.max(this.sun, k));
  }

  protected async afterGlobe() {
    this.sun = 1;
    this.ark.setSun(1);
    await this.talk('Tico', (this.content.globe as { sun?: string[] }).sun ?? []);
  }

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    if (!this.inside) return;
    this.insideTick(dt, t);
    if (this.rocking > 0 && !REDUCED_MOTION) this.ark.group.position.y = Math.sin(t * 0.7) * 0.08;
  }
}

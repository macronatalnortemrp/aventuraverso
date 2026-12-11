import * as THREE from 'three';
import { DayContent, Bible, ClubTexts } from '../days/base';
import { ArcaInsideMission } from './inside';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { INSIDE_TOP_ARRIVE, NOE_INSIDE, PED4_SPOT, PERCH, Spot, WINDOW, deckY } from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { doveGame, DoveText } from '../../ui/minigames';

/*
 * Mundo 2, Missão 6: o corvo e a pomba (Gn 8:6-12). Noé abre a janela e solta um corvo. A criança leva a pomba
 * do poleiro até a janela três vezes: na primeira ela voa (minijogo de voo planado) e não acha onde pousar;
 * na segunda volta com a folha de oliveira; na terceira não volta mais. O Pedrito põe os fatos em ordem.
 * No fim, perto de Noé, a Voz diz o trecho de Gn 8:11 sobre a folha de oliveira. Palavra da Lei: puro.
 * Deus não é representado: só a Voz e a luz.
 */

function makeBird(color: number, beak = 0xf2a93b): THREE.Group {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.55), m);
  body.position.y = 0.3;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), m);
  head.position.set(0, 0.5, 0.3);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.14), new THREE.MeshStandardMaterial({ color: beak }));
  bk.position.set(0, 0.48, 0.47);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.24), m);
  tail.position.set(0, 0.34, -0.36);
  g.add(body, head, bk, tail);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.36), m);
    w.position.set(s * 0.3, 0.38, 0);
    w.name = 'wing';
    g.add(w);
  }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.04), eyeM);
    e.position.set(s * 0.12, 0.54, 0.38);
    g.add(e);
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

export class ArcaMission6 extends ArcaInsideMission {
  readonly pieces = 3;
  protected touchPieces = false;
  protected globeAt = { x: NOE_INSIDE.x, z: NOE_INSIDE.z };

  private dove: THREE.Group;
  private raven: THREE.Group;
  private leaf: THREE.Mesh;
  private perch: Interactable;
  private window: Interactable;
  private holding = false;
  private flying = false;

  constructor(d: MissionDeps, content: DayContent, bible: Bible, club: ClubTexts, vale: Vale, ark: ArkInside, noe: { rig: Rig; id: string; inter: Interactable }) {
    super(d, 'arca06', 6, content, bible, club, vale, ark, noe, NOE_INSIDE);
    this.arrive = { ...INSIDE_TOP_ARRIVE, deck: 2 };
    const y2 = deckY(2),
      g = ark.decks[2];
    // poleiro: uma estaca com travessa
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), wood);
    post.position.set(PERCH.x, y2 + 0.7, PERCH.z);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), wood);
    bar.position.set(PERCH.x, y2 + 1.4, PERCH.z);
    g.add(post, bar);
    this.dove = makeBird(0xf6f8fb);
    this.raven = makeBird(0x24262c, 0x3a3a3a);
    this.raven.visible = false;
    g.add(this.dove, this.raven);
    // a folha de oliveira, que fica no parapeito da janela depois da segunda saída
    this.leaf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.14), new THREE.MeshStandardMaterial({ color: 0x4f8a2a }));
    this.leaf.position.set(WINDOW.x + 0.6, y2 + 1.48, WINDOW.z - 0.3);
    this.leaf.rotation.y = 0.5;
    this.leaf.visible = false;
    g.add(this.leaf);
    const inter = d.camp.inter;
    this.perch = inter.add({ id: 'a6-perch', x: PERCH.x, z: PERCH.z, y: y2, w: 2, h: 2.2, name: 'Pomba', label: 'Pegar a pomba', who: 'Tico', text: 'Pomba', off: true });
    this.window = inter.add({ id: 'a6-window', x: WINDOW.x, z: WINDOW.z, y: y2, w: 3, h: 2.6, name: 'Janela', label: 'Soltar a pomba', who: 'Tico', text: 'Janela', off: true });
    this.restDove();
    this.init();
  }

  /** abre com a Missão 5 da arca concluída */
  protected get unlocked() {
    return this.d.save.data.arca05?.step === 'done';
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }

  /** a pomba pousada no poleiro */
  private restDove() {
    this.dove.position.set(PERCH.x, deckY(2) + 1.45, PERCH.z);
    this.dove.rotation.set(0, Math.PI, 0);
    this.dove.scale.setScalar(1);
    this.dove.visible = !(this.done || this.state.got.includes(2) || stepIndex(this.state.step) > stepIndex('skill'));
  }

  /* ---------- o que fica ---------- */

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('skill');
    this.leaf.visible = past || s.got.includes(1);
    if (!this.holding && !this.flying) this.restDove();
    if (this.active) this.ark.setWindow(stepIndex(s.step) > stepIndex('start') || this.done ? 1 : 0);
  }

  protected resetLasting() {
    this.leaf.visible = false;
    this.restDove();
  }

  protected enter() {
    this.holding = false;
    this.flying = false;
    this.raven.visible = false;
    this.applyLasting();
    this.setInside(true);
    this.placeInside();
    this.ark.setRain(0);
    this.ark.setSun(1);
    this.ark.setDoorIn(0);
    this.sync();
  }

  protected leave() {
    this.holding = false;
    this.perch.off = this.window.off = true;
    this.goOut(true);
  }

  /* ---------- desafio: a pomba sai pela janela três vezes ---------- */

  protected async beginSkill() {
    this.sync();
    if (this.state.got.length === 0 && !this.state.got.includes(0)) {
      // Noé abre a janela (Gn 8:6) e solta o corvo (Gn 8:7)
      this.busy = true;
      sfx('page');
      await this.animate(REDUCED_MOTION ? 0.01 : 1, (k) => this.ark.setWindow(k));
      await this.flyOut(this.raven, new THREE.Vector3(WINDOW.x, deckY(2) + 2.3, WINDOW.z));
      this.busy = false;
    } else this.ark.setWindow(1);
    this.d.hud.say(this.sk.inside, 6000);
  }

  /** um pássaro sai voando pela janela e some no céu */
  private async flyOut(bird: THREE.Group, from: THREE.Vector3) {
    bird.visible = true;
    bird.rotation.set(0, Math.PI, 0);
    sfx('whoosh');
    await this.animate(REDUCED_MOTION ? 0.01 : 1.6, (k) => {
      bird.position.set(from.x + Math.sin(k * 3) * 0.6, from.y + k * 3, from.z - k * 8);
      bird.scale.setScalar(1 - k * 0.6);
      for (const w of bird.children) if (w.name === 'wing') w.rotation.z = Math.sin(k * 40) * 0.8 * Math.sign(w.position.x);
    });
    bird.visible = false;
    bird.scale.setScalar(1);
  }

  private sync() {
    const on = this.active && this.state.step === 'skill',
      left = this.state.got.length < 3;
    this.perch.off = !(on && left && !this.holding);
    this.window.off = !(on && left && this.holding);
  }

  protected skillInteract(o: Interactable) {
    if (o === this.perch) {
      sfx('ui');
      this.holding = true;
      this.dove.rotation.set(0, 0, 0);
      this.carry(this.dove);
      this.d.hud.say(this.sk.got, 4000);
      this.sync();
      return true;
    }
    if (o === this.window) {
      if (!this.holding) return true;
      void this.release();
      return true;
    }
    return false;
  }

  private async release() {
    const p = this.content.skill as DayContent['skill'] & { flight1: DoveText; flight2: DoveText };
    const n = [0, 1, 2].find((i) => !this.state.got.includes(i)) ?? 2;
    this.busy = true;
    this.holding = false;
    this.carry(null);
    this.sync();
    const at = new THREE.Vector3(WINDOW.x, deckY(2) + 2.3, WINDOW.z);
    if (n < 2) {
      // a criança voa com a pomba
      this.dove.visible = false;
      await this.d.task.canvas('Tico', n === 0 ? this.sk.flightTitle1 : this.sk.flightTitle2, (n === 0 ? p.flight1 : p.flight2).start, doveGame(n === 0 ? 'search' : 'leaf', n === 0 ? p.flight1 : p.flight2));
      // ela volta para a arca (Gn 8:9 e 8:11)
      this.restDove();
      this.dove.visible = true;
      this.d.fx.puff(PERCH.x, deckY(2) + 1.8, PERCH.z, { n: 10, tex: sparkTex, color: 0xffffff, add: true, sp: 1.5, up: 1, s: 0.35, life: 0.8 });
      if (n === 1) this.leaf.visible = true;
      this.busy = false;
      this.piece(n, at);
    } else {
      // na terceira vez a pomba não volta mais (Gn 8:12)
      this.dove.position.copy(at);
      await this.flyOut(this.dove, at);
      this.busy = false;
      this.piece(2, at);
    }
    this.sync();
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.holding = false;
    this.carry(null);
    this.sync();
  }

  protected stepDeck() {
    return 2;
  }

  protected skillObjective(): Spot | null {
    if (!this.inside) return null;
    if (this.state.got.length >= 3) return null;
    return this.via(this.holding ? { x: WINDOW.x, z: WINDOW.z + 1.6 } : { x: PERCH.x, z: PERCH.z + 1.4 }, 2);
  }

  /* ---------- Pedrito: em que ordem aconteceu? ---------- */

  protected pedritoSpot(): Spot {
    return PED4_SPOT;
  }

  protected async pedritoChallenge() {
    const p = this.content.pedrito as DayContent['pedrito'] & { order: string[]; lit?: string; title?: string };
    this.busy = true;
    await this.d.task.words(p.title ?? 'Em que ordem?', p.order, [], 'na história', 'long');
    sfx('yay');
    this.d.sting('vitoria');
    if (p.lit) await this.talk('Tico', [p.lit]);
    this.busy = false;
  }

  /* ---------- a Voz: a folha de oliveira ---------- */

  protected restore(k: number) {
    this.leaf.scale.setScalar(1 + Math.sin(k * Math.PI) * 1.5);
  }

  protected async afterGlobe() {
    this.leaf.scale.setScalar(1);
    await this.talk('Tico', (this.content.globe as { dry?: string[] }).dry ?? []);
  }

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    if (!this.inside) return;
    this.insideTick(dt, t);
    if (this.dove.visible && !this.holding && !this.flying) this.dove.rotation.y = Math.PI + Math.sin(t * 1.3) * 0.3;
  }
}

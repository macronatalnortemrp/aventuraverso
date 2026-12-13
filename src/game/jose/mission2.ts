import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import { Rig, animate } from '../../world/builders/kid';
import { makeHomemCampo, makeIrmao, makeJose, makeJoseSemTunica } from '../../world/builders/jose';
import { Canaa } from '../../world/canaa';
import { H } from '../../world/terrain';
import {
  CARAVAN_STOP,
  COVA,
  COVA_EDGE,
  DOTA,
  DOTA_SPOTS,
  JACO_SPOT,
  JOSE_SPOT,
  MAN_SPOT,
  MARKS,
  MARKS_S,
  MARK_TOP,
  PED2_SPOT,
  ROAD_END,
  ROAD_LEN,
  Spot,
  WELL,
  roadAt,
} from '../../world/canaaLayout';
import { sparkTex } from '../../world/fx';
import { RopeText, ropeGame } from '../../ui/minigames';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { speak } from '../../engine/speech';
import { angLerp, lerp } from '../../engine/math';
import { $ } from '../../ui/hud';

/*
 * Mundo 3, Missão 2: o poço e a caravana (Gn 37:12-28). Pouca leitura e muita ação:
 * Jacó manda José ver os irmãos; a criança vai junto, um homem no campo conta que eles foram a Dotã.
 * Em Dotã os irmãos tiram a túnica e põem José na cova vazia (cena suave, com a tela escura).
 * Rúben, que queria livrar o irmão (Gn 37:22), dá pão; a criança enche o odre no poço e desce o cesto
 * pela corda até José (minijogo). Quem tira José da cova são os irmãos, para vendê-lo (Gn 37:28).
 * Com o Pedrito, a criança segue a caravana pelo caminho, acendendo os marcos de pedra com um pulo.
 * No fim, no caminho do Egito, aparece Gn 39:2 ("E o Senhor estava com José"), lido pelo narrador:
 * Deus não fala nesta parte do texto, então não há a Voz.
 */

interface Person {
  rig: Rig;
  spot: Spot;
  inter?: Interactable;
}

/** o que José faz agora */
type JoseAt = 'none' | 'follow' | 'pit' | 'caravan';

export class JoseMission2 extends DayMission {
  readonly pieces = 3;
  readonly pedParts = MARKS.length;
  protected touchPieces = false;
  protected pedritoFollows = true;
  protected globeAt = { x: ROAD_END.x, z: ROAD_END.z - 4 };
  protected globeId = 'j2-end';

  private metMan = false;
  private basket = false;
  private joseAt: JoseAt = 'none';
  private jose: Rig;
  private joseIn: Rig;
  private follow = { x: 0, z: 0, y: 0 };
  private man: Person;
  private brothers: Person[] = [];
  private manIt: Interactable;
  private wellIt: Interactable;
  private edgeIt: Interactable;
  private endIt: Interactable;
  private ring: THREE.Mesh;
  /** caravana: cabeça no caminho, até onde ela pode ir agora, e se já levou José */
  private head = 0;
  private headTo = 0;
  private took = false;
  private gone = false;
  private pedDoneAll: (() => void) | null = null;
  private atDota = false;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private canaa: Canaa,
    jaco: { rig: Rig; id: string; inter: Interactable },
    private m1: { setAway(jose: boolean, brothers: boolean): void; active: boolean },
  ) {
    super(d, 'jose02', 2, content, bible, club, jaco, JACO_SPOT);
    const inter = d.camp.inter,
      g = canaa.group,
      ppl = (content.people ?? {}) as Record<string, { who: string; lines: string[] }>;
    const place = (rig: Rig, s: Spot) => {
      rig.root.position.set(s.x, H(s.x, s.z), s.z);
      rig.root.rotation.y = s.ry ?? 0;
      rig.root.visible = false;
      g.add(rig.root);
    };
    this.jose = makeJose();
    place(this.jose, JOSE_SPOT);
    this.joseIn = makeJoseSemTunica();
    place(this.joseIn, { x: COVA.x, z: COVA.z, ry: -2 });
    const manRig = makeHomemCampo();
    place(manRig, MAN_SPOT);
    this.man = { rig: manRig, spot: MAN_SPOT };
    this.manIt = inter.add({ id: 'j2-man', x: MAN_SPOT.x, z: MAN_SPOT.z, y: H(MAN_SPOT.x, MAN_SPOT.z), w: 1.8, h: 3.8, name: 'Homem no campo', label: 'Conversar', who: 'Homem no campo', text: '', off: true });
    DOTA_SPOTS.forEach((s, i) => {
      const rig = makeIrmao(i);
      place(rig, s);
      const talk = i === 0 ? ppl.ruben : i === 3 ? ppl.juda : undefined;
      const it = talk ? inter.add({ id: 'j2-irmao' + i, x: s.x, z: s.z, y: H(s.x, s.z), w: 1.8, h: 3.8, name: talk.who, label: 'Conversar', who: talk.who, lines: talk.lines, off: true }) : undefined;
      this.brothers.push({ rig, spot: s, inter: it });
    });
    this.wellIt = inter.add({ id: 'j2-well', x: WELL.x - 2.6, z: WELL.z + 1.6, y: H(WELL.x - 2.6, WELL.z + 1.6), w: 2.4, h: 2.6, name: 'Poço', label: 'Encher o odre', who: 'Tico', text: 'Água fresquinha!', off: true });
    this.edgeIt = inter.add({ id: 'j2-edge', x: COVA_EDGE.x, z: COVA_EDGE.z, y: H(COVA_EDGE.x, COVA_EDGE.z), w: 2.4, h: 2.6, name: 'Cova', label: 'Descer o cesto', who: 'Tico', text: 'A cova está vazia, sem água.', off: true });
    this.endIt = inter.add({ id: 'j2-end', x: ROAD_END.x, z: ROAD_END.z, y: H(ROAD_END.x, ROAD_END.z), w: 3, h: 3, name: 'Caminho do Egito', label: 'Olhar o caminho', who: 'Tico', text: 'O caminho do Egito.', off: true });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.ring.position.set(COVA_EDGE.x, H(COVA_EDGE.x, COVA_EDGE.z) + 0.06, COVA_EDGE.z);
    this.ring.visible = false;
    g.add(this.ring);
    this.init();
  }

  /** abre com a Missão 1 de José concluída */
  protected get unlocked() {
    return this.d.save.data.jose01?.step === 'done';
  }

  protected globeY() {
    return H(ROAD_END.x, ROAD_END.z) + 6;
  }

  private get sk() {
    return this.content.skill as DayContent['skill'] & Record<string, string>;
  }
  private has(i: number) {
    return this.done || stepIndex(this.state.step) > stepIndex('skill') || this.state.got.includes(i);
  }

  /* ---------- o que fica ---------- */

  protected applyLasting() {
    const s = this.state,
      si = stepIndex(s.step),
      on = this.active && (s.step === 'skill' || s.step === 'pedrito');
    // os irmãos ficam em Dotã enquanto a missão acontece; fora dela voltam ao curral
    this.brothers.forEach((b) => {
      b.rig.root.visible = on;
      if (b.inter) b.inter.off = !on;
    });
    this.canaa.dota.setTunicRock(!this.done && this.has(0));
    this.canaa.dota.setBasketInPit(on && this.has(2) && !this.took);
    MARKS.forEach((_, i) => this.canaa.dota.setMark(i, this.done || si > stepIndex('pedrito') || s.ped.includes(i)));
    if (!on) this.canaa.dota.setCaravan(0, false);
    this.setJose(!this.active ? 'none' : s.step === 'skill' ? (this.has(0) ? 'pit' : 'follow') : s.step === 'pedrito' ? (this.took ? 'caravan' : 'pit') : 'none');
  }

  protected resetLasting() {
    this.metMan = false;
    this.took = false;
    this.gone = false;
    this.canaa.dota.setTunicRock(false);
    this.canaa.dota.setBasketInPit(false);
    MARKS.forEach((_, i) => this.canaa.dota.setMark(i, false));
    this.canaa.dota.setCaravan(0, false);
  }

  private setJose(at: JoseAt) {
    this.joseAt = at;
    this.jose.root.visible = at === 'follow';
    this.joseIn.root.visible = at === 'pit' || (at === 'caravan' && !this.gone);
    if (at === 'pit') {
      this.joseIn.root.position.set(COVA.x, H(COVA.x, COVA.z), COVA.z);
      this.joseIn.root.rotation.y = -2.1;
    }
    if (at === 'follow') {
      const p = this.d.player;
      Object.assign(this.follow, { x: p.x - 1.6, z: p.z + 1.2, y: p.y });
    }
  }

  protected enter() {
    this.basket = false;
    this.took = false;
    this.gone = false;
    this.atDota = false;
    this.head = 0;
    this.headTo = 0;
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1);
    this.applyLasting();
  }

  protected leave() {
    this.basket = false;
    this.carry(null);
    this.ring.visible = false;
    for (const o of [this.manIt, this.wellIt, this.edgeIt, this.endIt]) o.off = true;
    this.pedDoneAll = null;
    this.canaa.dota.caravanWalking = false;
    this.canaa.dota.setBeam(0);
    this.d.daylight.setWarm(0);
    this.d.daylight.set(0);
    this.setJose('none');
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'skill' && !this.busy && o.id === 'j2-irmao0') {
      void this.ruben();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: procurar os irmãos, a cova e o cesto na corda ---------- */

  protected beginSkill() {
    // voltando no meio: o cesto já cheio volta para as mãos
    if (this.has(1) && !this.has(2)) {
      this.basket = true;
      this.canaa.dota.carryOdre(true);
      this.carry(this.canaa.dota.carried);
    }
    this.applyLasting();
    this.sync();
  }

  private sync() {
    const on = this.active && this.state.step === 'skill' && !this.busy;
    this.manIt.off = !on || this.metMan || this.has(0);
    this.wellIt.off = !on || !this.basket || this.has(1);
    this.edgeIt.off = !on || !this.has(1) || this.has(2);
    this.ring.visible = !this.edgeIt.off;
    const ruben = this.brothers[0].inter;
    if (ruben) ruben.label = on && this.has(0) && !this.basket && !this.has(1) ? 'Falar com Rúben' : 'Conversar';
  }

  protected skillInteract(o: Interactable) {
    if (o === this.manIt) {
      void this.meetMan();
      return true;
    }
    if (o === this.wellIt) {
      sfx('splash');
      this.canaa.dota.carryOdre(true);
      this.d.fx.puff(WELL.x, H(WELL.x, WELL.z) + 1, WELL.z, { n: 14, color: 0x9fd0ff, sp: 2, up: 2, s: 0.35 });
      this.d.hud.say(this.sk.filled, 3500);
      this.piece(1, new THREE.Vector3(WELL.x - 2.6, H(WELL.x, WELL.z) + 2, WELL.z + 1.6));
      this.sync();
      return true;
    }
    if (o === this.edgeIt) {
      void this.lower();
      return true;
    }
    return false;
  }

  /** Gn 37:15-17: o homem acha José andando pelo campo e conta que os irmãos foram a Dotã */
  private async meetMan() {
    this.busy = true;
    this.sync();
    const tx = this.content.man as { who: string; line: string }[];
    const p = this.d.player,
      m = this.man.rig.root;
    m.rotation.y = Math.atan2(p.x - m.position.x, p.z - m.position.z);
    for (const l of tx) await this.talk(l.who, [l.line]);
    this.metMan = true;
    this.busy = false;
    this.sync();
    this.d.hud.say(this.sk.toDota, 6000);
  }

  /** chegando a Dotã: os irmãos tiram a túnica e põem José na cova vazia (cena suave, com a tela escura) */
  private async arrive() {
    this.atDota = true;
    this.busy = true;
    this.sync();
    const tx = this.content.pit as { lines: { who: string; line: string }[]; after: string[] };
    const { orbit, player: p } = this.d;
    orbit.want = Math.atan2(p.x - DOTA.x, p.z - DOTA.z);
    for (const b of this.brothers) b.rig.root.rotation.y = Math.atan2(p.x - b.spot.x, p.z - b.spot.z);
    for (const l of tx.lines) await this.talk(l.who, [l.line]);
    this.d.hud.fade(true);
    await this.wait(0.7);
    this.setJose('pit');
    this.canaa.dota.setTunicRock(true);
    this.brothers.forEach((b) => (b.rig.root.rotation.y = b.spot.ry ?? 0));
    await this.wait(0.4);
    this.d.hud.fade(false);
    await this.wait(0.5);
    orbit.want = null;
    await this.talk('Tico', tx.after);
    this.busy = false;
    this.piece(0, new THREE.Vector3(COVA.x, H(COVA_EDGE.x, COVA_EDGE.z) + 1.5, COVA.z));
    this.sync();
  }

  /** Rúben queria livrar José e levá-lo de volta ao pai (Gn 37:22): ele dá o pão para o cesto */
  private async ruben() {
    const b = this.brothers[0],
      ppl = this.content.people as Record<string, { who: string; lines: string[] }>;
    this.busy = true;
    const p = this.d.player;
    b.rig.root.rotation.y = Math.atan2(p.x - b.spot.x, p.z - b.spot.z);
    if (!this.has(0) || this.basket || this.has(1)) {
      await this.talk(ppl.ruben.who, ppl.ruben.lines);
      this.busy = false;
      return;
    }
    const rb = this.content.ruben as { who: string; lines: string[] };
    await this.talk(rb.who, rb.lines);
    sfx('ui');
    this.basket = true;
    this.canaa.dota.carryOdre(false);
    this.carry(this.canaa.dota.carried);
    this.busy = false;
    this.sync();
    this.d.hud.say(this.sk.gotBasket, 5000);
  }

  /** o minijogo da corda: o cesto desce até as mãos de José */
  private async lower() {
    this.busy = true;
    this.sync();
    const tx = this.content.rope as RopeText & { title: string; prompt: string };
    await this.d.task.canvas('Rúben', tx.title, tx.prompt, ropeGame(tx));
    this.basket = false;
    this.carry(null);
    this.canaa.dota.setBasketInPit(true);
    sfx('yay');
    this.d.sting('vitoria');
    const y = H(COVA.x, COVA.z);
    this.d.fx.puff(COVA.x, y + 2.6, COVA.z, { n: 24, tex: sparkTex, color: 0xfff1b0, add: true, sp: 2.5, up: 3, s: 0.5, life: 1 });
    this.busy = false;
    this.piece(2, new THREE.Vector3(COVA.x, H(COVA_EDGE.x, COVA_EDGE.z) + 1.5, COVA.z));
    this.sync();
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.basket = false;
    this.carry(null);
    this.sync();
  }

  protected skillObjective(): Spot | null {
    if (!this.has(0)) return this.metMan ? DOTA : MAN_SPOT;
    if (!this.has(1)) return this.basket ? { x: WELL.x - 2.6, z: WELL.z + 1.6 } : DOTA_SPOTS[0];
    if (!this.has(2)) return COVA_EDGE;
    return null;
  }

  /* ---------- Pedrito: a caravana e os marcos do caminho ---------- */

  protected pedritoSpot(): Spot {
    return PED2_SPOT;
  }

  protected async pedritoChallenge() {
    const tx = this.content.marks as { start: string; got: string; all: string; sold: { who: string; line: string }[]; took: string[] };
    if (!this.took) {
      // Gn 37:28: os irmãos tiram José da cova e a caravana o leva (a tela escurece; nada de violência)
      this.busy = true;
      for (const l of tx.sold) await this.talk(l.who, [l.line]);
      this.d.hud.fade(true);
      await this.wait(0.7);
      this.took = true;
      this.canaa.dota.setBasketInPit(false);
      this.setJose('caravan');
      this.head = this.headTo = CARAVAN_STOP;
      this.placeCaravan();
      await this.wait(0.4);
      this.d.hud.fade(false);
      await this.wait(0.4);
      await this.talk('Tico', tx.took);
      this.busy = false;
    }
    const lit = this.state.ped.length;
    this.headTo = lit ? MARKS_S[lit - 1] + 3 : CARAVAN_STOP;
    if (lit >= this.pedParts) {
      this.headTo = ROAD_LEN + 6;
      return;
    }
    this.d.hud.say(tx.start, 6000);
    return new Promise<void>((res) => (this.pedDoneAll = res));
  }

  protected pedritoObjective(): Spot | null {
    const i = this.state.ped.length;
    return i < MARKS.length ? MARKS[i] : ROAD_END;
  }

  /** a criança pulou em cima do marco: o fogo acende e a caravana anda até ele */
  private light(i: number) {
    const tx = this.content.marks as Record<string, string>,
      m = MARKS[i];
    this.canaa.dota.setMark(i, true);
    sfx('coin');
    this.d.sting('faisca');
    this.d.fx.puff(m.x, H(m.x, m.z) + MARK_TOP + 0.8, m.z, { n: 18, tex: sparkTex, color: 0xffc46a, add: true, sp: 2.5, up: 2.5, s: 0.45, life: 0.8 });
    this.pedDone(i);
    this.headTo = MARKS_S[i] + 3;
    const n = this.state.ped.length;
    if (n < this.pedParts) return this.d.hud.say(`${tx.got} (${n}/${this.pedParts})`, 2500);
    this.d.hud.say(tx.all, 5000);
    this.headTo = ROAD_LEN + 6;
  }

  private placeCaravan() {
    const d = this.canaa.dota;
    d.setCaravan(this.head, !this.gone);
    if (this.joseAt === 'caravan' && !this.gone) {
      const p = roadAt(this.head - d.joseGap);
      this.joseIn.root.position.set(p.x, H(p.x, p.z), p.z);
      this.joseIn.root.rotation.y = p.ry ?? 0;
    }
  }

  /* ---------- no caminho do Egito: Gn 39:2 (sem a Voz) ---------- */

  protected async voiceScene() {
    const dl = this.d.daylight,
      d = this.canaa.dota;
    await this.animate(1.6, (k) => {
      dl.setWarm(k);
      d.setBeam(k);
    });
    await this.talk('Tico', [(this.content.globe as typeof this.content.globe & { intro: string }).intro]);
    const text = this.content.globe.voice,
      v = $('voice');
    v.textContent = text;
    v.classList.remove('show');
    void v.offsetWidth;
    v.classList.add('show');
    speak(text, 'Bíblia na Mão');
    sfx('yay');
    this.d.sting('vitoria');
    await this.wait(3.4);
    await this.animate(1.6, (k) => {
      dl.setWarm(1 - k);
      d.setBeam(1 - k);
    });
    d.setBeam(0);
  }

  protected restore() {}

  /* ---------- a cada quadro ---------- */

  protected tick(dt: number, t: number) {
    const s = this.state,
      p = this.d.player;
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 5) * 0.25;
    this.endIt.off = !(s.step === 'globe' && !this.busy);
    if (s.step === 'skill' && !this.busy && this.metMan && !this.has(0) && !this.atDota && this.near(DOTA.x, DOTA.z, 10)) void this.arrive();
    // a caravana: chega de Gileade e para perto da cova; depois anda até o marco aceso mais longe
    if (s.step === 'pedrito' || (s.step === 'globe' && !this.gone && this.took)) {
      if (!this.took) this.headTo = CARAVAN_STOP;
      const walking = this.head < this.headTo - 0.05;
      if (walking) this.head = Math.min(this.headTo, this.head + 3.4 * dt);
      this.canaa.dota.caravanWalking = walking;
      if (this.joseAt === 'caravan') animate(this.joseIn, dt, { walk: walking, speed: 2.2 });
      if (this.head >= ROAD_LEN + 5 && !this.gone) {
        // a caravana some no fim do caminho, rumo ao Egito
        this.gone = true;
        this.d.fx.puff(ROAD_END.x, H(ROAD_END.x, ROAD_END.z) + 1.5, ROAD_END.z, { n: 30, color: 0xe3cc94, sp: 3, up: 2, s: 0.8, life: 1.2 });
        this.joseIn.root.visible = false;
        const done = this.pedDoneAll;
        this.pedDoneAll = null;
        done?.();
      }
      this.placeCaravan();
      if (this.pedStarted && !this.busy && this.took) {
        const i = s.ped.length;
        if (i < MARKS.length) {
          const m = MARKS[i],
            top = H(m.x, m.z) + MARK_TOP;
          if (Math.hypot(p.x - m.x, p.z - m.z) < 1.1 && p.y > top - 0.35) this.light(i);
        }
      }
    }
  }

  protected idle(dt: number) {
    const p = this.d.player;
    // José anda junto da criança até Dotã
    if (this.joseAt === 'follow') {
      const f = this.follow,
        tx = p.x - Math.sin(p.face + 0.8) * 1.9,
        tz = p.z - Math.cos(p.face + 0.8) * 1.9,
        dx = tx - f.x,
        dz = tz - f.z,
        dd = Math.hypot(dx, dz);
      if (dd > 0.35 && !this.busy) {
        const st = Math.min(Math.min(dd * 2.5, 6.5) * dt, dd);
        f.x += (dx / dd) * st;
        f.z += (dz / dd) * st;
        this.jose.root.rotation.y = angLerp(this.jose.root.rotation.y, Math.atan2(dx, dz), 0.2);
      }
      if (dd > 16) Object.assign(f, { x: p.x + 1, z: p.z + 1 });
      f.y = lerp(f.y, this.d.camp.col.groundAt(f.x, f.z, f.y + 0.5), 0.3);
      this.jose.root.position.set(f.x, f.y, f.z);
      animate(this.jose, dt, { walk: dd > 0.35 && !this.busy, speed: 3 });
    }
    if (this.joseAt === 'pit') {
      const j = this.joseIn.root;
      j.rotation.y = angLerp(j.rotation.y, Math.atan2(p.x - j.position.x, p.z - j.position.z), 0.05);
      animate(this.joseIn, dt, { wave: this.near(COVA.x, COVA.z, 5) && !this.busy });
    }
    for (const b of this.brothers) if (b.rig.root.visible) animate(b.rig, dt, { wave: !!b.inter && this.near(b.spot.x, b.spot.z, 5) && !this.busy });
    if (this.man.rig.root.visible) {
      const m = this.man.rig.root,
        near = this.near(MAN_SPOT.x, MAN_SPOT.z, 7);
      m.rotation.y = angLerp(m.rotation.y, near ? Math.atan2(p.x - MAN_SPOT.x, p.z - MAN_SPOT.z) : (MAN_SPOT.ry ?? 0), 0.06);
      animate(this.man.rig, dt, { wave: near && !this.busy && !this.manIt.off });
    }
    // José e os irmãos da Missão 1 saem de cena enquanto esta missão acontece
    if (!this.m1.active) {
      const s = this.state,
        si = stepIndex(s.step);
      const joseAway = this.done || si > stepIndex('skill') || s.got.includes(0) || (this.active && si >= stepIndex('skill'));
      const brosAway = this.active && (s.step === 'skill' || s.step === 'pedrito');
      this.m1.setAway(joseAway, brosAway);
    }
    this.man.rig.root.visible = this.active && this.state.step === 'skill' && !this.has(0);
  }
}

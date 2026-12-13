import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import { Rig, animate } from '../../world/builders/kid';
import { makeBenjamim, makeIrmao, makeJaco, makeJose } from '../../world/builders/jose';
import { Canaa } from '../../world/canaa';
import { H } from '../../world/terrain';
import { BENJAMIM_SPOT, BROTHER_SPOTS, CLOTHS, JACO_SPOT, JOSE_SPOT, PED_SPOT, SHEAF_CENTER, SHEAVES, STAND, Spot } from '../../world/canaaLayout';
import { sparkTex } from '../../world/fx';
import { TunicText, tunicGame } from '../../ui/minigames';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { angLerp } from '../../engine/math';

/*
 * Mundo 3, Missão 1: a túnica e os sonhos (Gn 37:3-11). Pouca leitura e muita ação:
 * a criança busca três panos pelos campos (varal, poço e alto do morro) e monta a túnica de José arrastando as cores;
 * com o Pedrito, corre pelo campo de trigo e os molhos caídos vão para a roda e se inclinam ao molho de José (Gn 37:7).
 * No fim, à noite, José conta o segundo sonho (Gn 37:9) e o sol, a lua e onze estrelas aparecem no céu.
 * Em Gn 37 Deus não fala: por isso a cena final não tem a Voz (voiceScene).
 */

interface Person {
  rig: Rig;
  spot: Spot;
  inter?: Interactable;
}
const BROTHER_IDS = new WeakSet<Person>();

export class JoseMission1 extends DayMission {
  readonly pieces = 3;
  readonly pedParts = SHEAVES.length;
  protected touchPieces = false;
  protected pedritoFollows = true;
  protected globeAt = { x: JACO_SPOT.x, z: JACO_SPOT.z - 4 };

  private hand = false;
  private taken = -1;
  private cloths: Interactable[];
  private stand: Interactable;
  private ring: THREE.Mesh;
  private jose: Person;
  private people: Person[] = [];
  private flying = new Set<number>();
  private pedDoneAll: (() => void) | null = null;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private canaa: Canaa,
  ) {
    super(d, 'jose01', 1, content, bible, club, makeJaco, JACO_SPOT);
    const inter = d.camp.inter,
      g = canaa.group;
    g.add(this.npc.root); // Jacó some junto com os campos quando a criança está no acampamento

    const ppl = (content.people ?? {}) as Record<string, { who: string; lines: string[] }>;
    const person = (id: string, rig: Rig, spot: Spot, talk?: { who: string; lines: string[] }): Person => {
      const y = H(spot.x, spot.z);
      rig.root.position.set(spot.x, y, spot.z);
      rig.root.rotation.y = spot.ry ?? 0;
      g.add(rig.root);
      const it = talk ? inter.add({ id: 'jose-' + id, npc: 'jose-' + id, x: spot.x, z: spot.z, y, w: 1.8, h: 3.8, name: talk.who, label: 'Conversar', who: talk.who, lines: talk.lines }) : undefined;
      const p = { rig, spot, inter: it };
      this.people.push(p);
      return p;
    };
    this.jose = person('jose', makeJose(), JOSE_SPOT, ppl.jose);
    person('benjamim', makeBenjamim(), BENJAMIM_SPOT, ppl.benjamim);
    BROTHER_SPOTS.forEach((s, i) => BROTHER_IDS.add(person('irmao' + i, makeIrmao(i), s, i === 0 ? ppl.ruben : i === 3 ? ppl.juda : i === 1 ? ppl.irmao : undefined)));

    // panos e a túnica no cavalete (marca amarela)
    this.cloths = CLOTHS.map((s, i) => inter.add({ id: 'j1-cloth' + i, x: s.x, z: s.z, y: H(s.x, s.z), w: 2.4, h: 2.6, name: 'Pano colorido', label: 'Pegar o pano', who: 'Tico', text: 'Um pano para a túnica.', off: true }));
    this.stand = inter.add({ id: 'j1-stand', x: STAND.x, z: STAND.z + 1.2, w: 3, h: 3, name: 'Túnica', label: 'Entregar o pano', who: 'Tico', text: 'A túnica de José.', off: true });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.ring.position.set(STAND.x, H(STAND.x, STAND.z + 1.6) + 0.06, STAND.z + 1.6);
    this.ring.visible = false;
    g.add(this.ring);
    this.init();
  }

  /** Jacó é um só nos campos: as outras missões de José usam este */
  get jaco() {
    return { rig: this.npc, id: this.npcId, inter: this.npcInter };
  }

  /**
   * Missão 2: José vai ver os irmãos e não volta (Gn 37:14, 28); os irmãos ficam em Dotã enquanto ela acontece.
   * A Missão 2 chama isto a cada quadro (só quando esta missão não está acontecendo).
   */
  setAway(jose: boolean, brothers: boolean) {
    if (this.active) return;
    this.awayJose = jose;
    this.showJose(this.tunicDone());
    this.people.forEach((f) => {
      if (f === this.jose || !BROTHER_IDS.has(f)) return;
      f.rig.root.visible = !brothers;
      if (f.inter) f.inter.off = brothers;
    });
  }
  private awayJose = false;

  /** o Mundo 3 abre com o Mundo 2 concluído */
  protected get unlocked() {
    return this.d.save.data.arca07?.step === 'done';
  }

  protected globeY() {
    return H(JACO_SPOT.x, JACO_SPOT.z) + 6;
  }

  /* ---------- o que fica ---------- */

  private tunicDone() {
    return this.done || stepIndex(this.state.step) > stepIndex('skill');
  }

  protected applyLasting() {
    const s = this.state,
      ready = this.tunicDone(),
      pastPed = this.done || stepIndex(s.step) > stepIndex('pedrito');
    CLOTHS.forEach((_, i) => this.canaa.setCloth(i, !(ready || s.got.includes(i))));
    this.canaa.setStand([0, 1, 2].map((i) => ready || s.got.includes(i)));
    this.canaa.setStandEmpty(ready);
    this.showJose(ready);
    SHEAVES.forEach((_, i) => this.canaa.setSheaf(i, pastPed || s.ped.includes(i) ? 1 : 0));
    this.canaa.bow(pastPed ? 1 : 0);
    this.canaa.glow(0);
    this.canaa.setDream(0);
  }

  protected resetLasting() {
    CLOTHS.forEach((_, i) => this.canaa.setCloth(i, true));
    this.canaa.setStand([false, false, false]);
    this.canaa.setStandEmpty(false);
    this.showJose(false);
    SHEAVES.forEach((_, i) => this.canaa.setSheaf(i, 0));
    this.canaa.bow(0);
  }

  /** José só aparece quando a túnica fica pronta (ele chega para vesti-la) */
  private showJose(on: boolean) {
    const vis = on && (this.active || !this.awayJose);
    this.jose.rig.root.visible = vis;
    if (this.jose.inter) this.jose.inter.off = !vis;
  }

  protected enter() {
    this.people.forEach((f) => {
      if (!BROTHER_IDS.has(f)) return;
      f.rig.root.visible = true;
      if (f.inter) f.inter.off = false;
    });
    this.hand = false;
    this.flying.clear();
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1);
    this.applyLasting();
  }

  protected leave() {
    this.hand = false;
    this.ring.visible = false;
    this.cloths.forEach((o) => (o.off = true));
    this.stand.off = true;
    this.d.daylight.set(0);
    this.pedDoneAll = null;
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: os panos da túnica ---------- */

  protected beginSkill() {
    this.sync();
  }

  private sync() {
    const on = this.active && this.state.step === 'skill',
      s = this.state;
    this.cloths.forEach((o, i) => {
      o.off = !on || s.got.includes(i) || this.taken === i;
      o.label = this.hand ? 'Já tenho um pano' : 'Pegar o pano';
    });
    this.stand.off = !on;
    this.stand.label = this.hand ? 'Entregar o pano' : 'Ver a túnica';
    this.ring.visible = on && this.hand;
  }

  protected skillInteract(o: Interactable) {
    const sk = this.content.skill as DayContent['skill'] & Record<string, string>;
    const i = this.cloths.indexOf(o);
    if (i >= 0) {
      if (this.hand) this.d.hud.say(sk.hasCloth, 3000);
      else {
        sfx('ui');
        this.hand = true;
        this.taken = i;
        this.canaa.setCloth(i, false);
        this.canaa.carryColor(i);
        this.carry(this.canaa.carried);
        if (this.state.got.length === 0) this.d.hud.say(sk.gotCloth, 4500);
      }
      this.sync();
      return true;
    }
    if (o === this.stand) {
      if (!this.hand) this.d.hud.say(sk.needCloth, 3500);
      else void this.deliver();
      return true;
    }
    return false;
  }

  private async deliver() {
    const sk = this.content.skill as DayContent['skill'] & Record<string, string>,
      i = this.taken,
      last = this.state.got.length === this.pieces - 1;
    this.hand = false;
    this.taken = -1;
    this.carry(null);
    this.sync();
    this.busy = true;
    const y = H(STAND.x, STAND.z);
    this.canaa.setStand([0, 1, 2].map((k) => k === i || this.state.got.includes(k)));
    sfx('pound');
    this.d.fx.puff(STAND.x, y + 1.8, STAND.z + 0.3, { n: 16, tex: sparkTex, color: 0xffe28a, add: true, sp: 2.5, up: 2, s: 0.45, life: 0.7 });
    if (!last) {
      this.d.hud.say(sk.sewn, 3000);
      this.busy = false;
      this.piece(i, new THREE.Vector3(STAND.x, y + 2, STAND.z + 0.4));
      return;
    }
    // o último pano: a criança monta a túnica arrastando as cores, e José chega para vestir
    await this.wait(0.5);
    const tx = this.content.tunic as TunicText & { title: string; prompt: string };
    await this.d.task.canvas('Jacó', tx.title, tx.prompt, tunicGame(tx));
    this.canaa.setStandEmpty(true);
    this.showJose(true);
    const j = this.jose.rig.root.position;
    this.d.fx.puff(j.x, j.y + 2, j.z, { n: 30, tex: sparkTex, color: 0xfff1b0, add: true, sp: 4, up: 3, s: 0.6, life: 1.1 });
    sfx('yay');
    this.d.sting('vitoria');
    this.busy = false;
    this.piece(i, new THREE.Vector3(j.x, j.y + 2, j.z));
  }

  protected pieceSpot() {
    return null;
  }

  protected afterSkill() {
    this.hand = false;
    this.carry(null);
    this.sync();
  }

  protected skillObjective(): Spot | null {
    if (this.hand) return { x: STAND.x, z: STAND.z + 1.6 };
    const next = CLOTHS.findIndex((_, i) => !this.state.got.includes(i));
    return next >= 0 ? CLOTHS[next] : null;
  }

  /* ---------- Pedrito: os molhos do sonho ---------- */

  protected pedritoSpot(): Spot {
    return PED_SPOT;
  }

  private left() {
    return SHEAVES.map((_, i) => i).filter((i) => !this.state.ped.includes(i) && !this.flying.has(i));
  }

  protected pedritoChallenge() {
    if (this.state.ped.length >= this.pedParts) return Promise.resolve();
    this.d.hud.say((this.content.sheaves as Record<string, string>).start, 6000);
    return new Promise<void>((res) => (this.pedDoneAll = res));
  }

  protected pedritoObjective(): Spot | null {
    const p = this.d.player;
    let best: Spot | null = null,
      bd = Infinity;
    for (const i of this.left()) {
      const s = SHEAVES[i],
        dd = Math.hypot(p.x - s.x, p.z - s.z);
      if (dd < bd) {
        bd = dd;
        best = s;
      }
    }
    return best ?? SHEAF_CENTER;
  }

  /** a criança encosta no molho caído: ele pula até a roda em volta do molho de José */
  private async gather(i: number) {
    const tx = this.content.sheaves as Record<string, string>;
    this.flying.add(i);
    sfx('coin');
    const s = SHEAVES[i];
    this.d.fx.puff(s.x, H(s.x, s.z) + 1, s.z, { n: 10, color: 0xe2c063, sp: 2, up: 1.5, s: 0.35 });
    await this.animate(0.9, (k) => this.canaa.setSheaf(i, k));
    this.canaa.setSheaf(i, 1);
    this.flying.delete(i);
    this.pedDone(i);
    if (this.state.ped.length < this.pedParts) return this.d.hud.say(`${tx.got} (${this.state.ped.length}/${this.pedParts})`, 2500);
    // todos em roda: os molhos se inclinam ao molho de José (Gn 37:7)
    this.busy = true;
    this.d.hud.say(tx.all, 4000);
    const { orbit, player: p } = this.d;
    orbit.want = Math.atan2(p.x - SHEAF_CENTER.x, p.z - SHEAF_CENTER.z);
    await this.wait(0.4);
    sfx('yay');
    this.d.sting('faisca');
    await this.animate(1.6, (k) => {
      this.canaa.bow(k);
      this.canaa.glow(Math.sin(k * Math.PI));
    });
    this.canaa.bow(1);
    this.canaa.glow(0);
    this.d.fx.puff(SHEAF_CENTER.x, H(SHEAF_CENTER.x, SHEAF_CENTER.z) + 2.4, SHEAF_CENTER.z, { n: 26, tex: sparkTex, color: 0xffe28a, add: true, sp: 3.5, up: 2.5, s: 0.55, life: 1 });
    await this.wait(0.8);
    orbit.want = null;
    this.busy = false;
    const done = this.pedDoneAll;
    this.pedDoneAll = null;
    done?.();
  }

  /* ---------- o sonho das estrelas (no lugar da Voz) ---------- */

  protected async voiceScene() {
    const dr = this.content.dream as { who: string; lines: string[] };
    const { orbit } = this.d,
      pitch = orbit.pitch;
    this.d.daylight.set(1, REDUCED_MOTION ? 0 : 1.4);
    orbit.setZoom(15);
    await this.animate(1.2, (k) => (orbit.pitch = pitch + (0.2 - pitch) * k)); // a câmera olha para o céu
    sfx('yay');
    this.d.sting('vitoria');
    await this.animate(2.8, (k) => this.canaa.setDream(k * 0.6));
    await this.talk(dr.who, dr.lines);
    await this.animate(1.8, (k) => this.canaa.setDream(0.6 + k * 0.4));
    await this.wait(1);
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1.6);
    await this.animate(1.2, (k) => {
      this.canaa.setDream(1 - k);
      orbit.pitch = 0.2 + (pitch - 0.2) * k;
    });
    this.canaa.setDream(0);
  }

  protected restore() {}

  /* ---------- a cada quadro ---------- */

  protected tick(_dt: number, t: number) {
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 5) * 0.25;
    if (this.state.step === 'pedrito' && this.pedStarted && !this.busy) {
      const p = this.d.player;
      for (const i of this.left()) {
        const s = SHEAVES[i];
        if (Math.hypot(p.x - s.x, p.z - s.z) < 1.9) void this.gather(i);
      }
    }
  }

  protected idle(dt: number) {
    const p = this.d.player;
    for (const f of this.people) {
      if (!f.rig.root.visible) continue;
      const near = Math.hypot(p.x - f.spot.x, p.z - f.spot.z) < 6;
      const want = near ? Math.atan2(p.x - f.spot.x, p.z - f.spot.z) : (f.spot.ry ?? 0);
      f.rig.root.rotation.y = angLerp(f.rig.root.rotation.y, want, 0.06);
      animate(f.rig, dt, { wave: near && !this.busy && !!f.inter });
    }
    if (!this.active && !this.busy) {
      const n = this.npc.root;
      if (this.near(JACO_SPOT.x, JACO_SPOT.z, 7)) n.rotation.y = angLerp(n.rotation.y, Math.atan2(p.x - JACO_SPOT.x, p.z - JACO_SPOT.z), 0.08);
    }
  }
}

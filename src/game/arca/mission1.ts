import * as THREE from 'three';
import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import { stepIndex } from '../days/state';
import { Interactable } from '../../world/interactables';
import { Rig, animate } from '../../world/builders/kid';
import { FAMILIA_NOE, makeNoe } from '../../world/builders/arca';
import { Vale } from '../../world/vale';
import { H } from '../../world/terrain';
import { ARK, ARK_ROWS, DELIVERY, FAMILY_SPOTS, NOE_SPOT, PED_SPOT, SCAFFOLD, STACKS, STAKES, Spot, hullTop } from '../../world/valeLayout';
import { sparkTex } from '../../world/fx';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';
import { angLerp } from '../../engine/math';

/*
 * Mundo 2, Missão 1: Deus avisa Noé (Gn 6). Pouca leitura e muita ação (pedido do responsável, 11/12/2026):
 * a criança busca três tábuas pelo vale (bosque, riacho e pedreira) e cada entrega sobe uma fileira do casco;
 * o Pedrito duvida do tamanho e os dois medem a arca correndo com a corda e subindo o andaime;
 * no fim, perto de Noé, a Voz diz a promessa de Gn 6:18. Deus não é representado: só a Voz e a luz.
 */

type Measure = 'len' | 'wid';
interface FamilyNpc {
  rig: Rig;
  spot: Spot;
  inter: Interactable;
}

export class ArcaMission1 extends DayMission {
  readonly pieces = 3;
  readonly pedParts = 3;
  protected touchPieces = false;
  protected pedritoFollows = true;
  protected globeAt = { x: NOE_SPOT.x, z: NOE_SPOT.z - 4 };

  private hand = false;
  private stacks: Interactable[] = [];
  private delivery: Interactable;
  private ring: THREE.Mesh;
  private stakes: Record<Measure, Interactable[]>;
  /** corda na mão (a criança saiu da primeira estaca e corre até a segunda) */
  private rope: Measure | null = null;
  private ropes: Record<Measure | 'hgt' | 'live', THREE.Mesh>;
  private flag: Interactable;
  private pedDoneAll: (() => void) | null = null;
  private family: FamilyNpc[] = [];
  private beam: THREE.Mesh;

  constructor(
    d: MissionDeps,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    private vale: Vale,
  ) {
    super(d, 'arca01', 1, content, bible, club, makeNoe, NOE_SPOT);
    const inter = d.camp.inter,
      g = vale.group;
    g.add(this.npc.root); // Noé some junto com o vale quando a criança está no acampamento

    // a família: cada um num canto da obra, com falas curtas
    const fam = (content.family ?? {}) as Record<string, { who: string; lines: string[] }>;
    for (const f of FAMILIA_NOE) {
      const spot = FAMILY_SPOTS[f.id],
        c = fam[f.id];
      if (!spot || !c) continue;
      const rig = f.make(),
        y = H(spot.x, spot.z);
      rig.root.position.set(spot.x, y, spot.z);
      rig.root.rotation.y = spot.ry ?? 0;
      g.add(rig.root);
      const it = inter.add({ id: 'fam-' + f.id, npc: 'fam-' + f.id, x: spot.x, z: spot.z, y, w: 1.8, h: 3.8, name: c.who, label: 'Conversar', who: c.who, lines: c.lines });
      this.family.push({ rig, spot, inter: it });
    }

    // tábuas: três pilhas e a marca amarela de entrega
    this.stacks = STACKS.map((s, i) => inter.add({ id: 'a1-stack' + i, x: s.x, z: s.z, y: H(s.x, s.z), w: 3.4, h: 1.8, name: 'Pilha de tábuas', label: 'Pegar tábua', who: 'Tico', text: 'Tábuas para a arca.', off: true }));
    this.delivery = inter.add({ id: 'a1-deliver', x: DELIVERY.x, z: DELIVERY.z, w: 3, h: 2.4, name: 'Arca', label: 'Entregar a tábua', who: 'Tico', text: 'Aqui as tábuas viram arca.', off: true });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.ring.position.set(DELIVERY.x, H(DELIVERY.x, DELIVERY.z) + 0.06, DELIVERY.z);
    this.ring.visible = false;
    g.add(this.ring);

    // medidas do Pedrito: estacas, cordas e a bandeira no alto do andaime
    const stake = (s: Spot, label: string) => inter.add({ id: 'a1-stake', x: s.x, z: s.z, w: 1.6, h: 2.2, name: 'Estaca', label, who: 'Tico', text: 'Uma estaca para a corda.', off: true });
    this.stakes = {
      len: [stake(STAKES.len[0], 'Pegar a corda'), stake(STAKES.len[1], 'Amarrar a corda')],
      wid: [stake(STAKES.wid[0], 'Pegar a corda'), stake(STAKES.wid[1], 'Amarrar a corda')],
    };
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5e3d22, roughness: 0.8 });
    for (const s of [...STAKES.len, ...STAKES.wid]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), postMat);
      m.position.set(s.x, H(s.x, s.z) + 0.7, s.z);
      m.castShadow = true;
      g.add(m);
    }
    const top = SCAFFOLD[SCAFFOLD.length - 1];
    this.flag = inter.add({ id: 'a1-flag', x: top.x, z: top.z, y: top.top, w: 1.8, h: 2.4, name: 'Bandeira', label: 'Medir a altura', who: 'Tico', text: 'O alto do andaime.', off: true });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc94a, emissiveIntensity: 0.5, roughness: 0.6 });
    const rope = () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.09, 0.09), ropeMat);
      m.visible = false;
      g.add(m);
      return m;
    };
    this.ropes = { len: rope(), wid: rope(), hgt: rope(), live: rope() };

    // coluna de luz da Voz sobre a arca
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 9, 60, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    this.beam.position.set(this.globeAt.x, 30, this.globeAt.z);
    this.beam.visible = false;
    g.add(this.beam);
    this.init();
  }

  /** Noé é um só no vale: as outras missões da arca usam este */
  get noe() {
    return { rig: this.npc, id: this.npcId, inter: this.npcInter };
  }

  /** o Mundo 2 abre com os sete dias do Éden concluídos */
  protected get unlocked() {
    return this.d.save.data.day07?.step === 'done';
  }

  protected globeY() {
    return hullTop(ARK_ROWS) + 1.6;
  }

  /* ---------- o que fica ---------- */

  private built() {
    const s = this.state;
    return this.done || stepIndex(s.step) > stepIndex('skill') ? ARK_ROWS : s.got.length;
  }

  protected applyLasting() {
    const s = this.state,
      past = this.done || stepIndex(s.step) > stepIndex('pedrito');
    this.vale.setRows(this.built());
    STACKS.forEach((_, i) => this.vale.setStack(i, !(this.done || s.got.includes(i) || stepIndex(s.step) > stepIndex('skill'))));
    this.showRope('len', past || s.ped.includes(0));
    this.showRope('wid', past || s.ped.includes(1));
    this.showRope('hgt', past || s.ped.includes(2));
    this.vale.glow(0);
  }

  protected resetLasting() {
    this.vale.setRows(0);
    STACKS.forEach((_, i) => this.vale.setStack(i, true));
    for (const k of ['len', 'wid', 'hgt', 'live'] as const) this.ropes[k].visible = false;
  }

  protected enter() {
    this.hand = false;
    this.rope = null;
    this.d.daylight.set(0, REDUCED_MOTION ? 0 : 1);
    this.applyLasting();
  }

  protected leave() {
    this.hand = false;
    this.rope = null;
    this.ropes.live.visible = false;
    this.ring.visible = false;
    this.stacks.forEach((o) => (o.off = true));
    this.delivery.off = true;
    for (const k of ['len', 'wid'] as const) this.stakes[k].forEach((o) => (o.off = true));
    this.flag.off = true;
    this.beam.visible = false;
    if (this.pedDoneAll) this.pedDoneAll = null;
  }

  /** conversar com Noé fora da missão começa a missão (ou mostra as falas de depois) */
  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /* ---------- desafio: buscar tábuas ---------- */

  protected beginSkill() {
    this.sync();
  }

  private sync() {
    const on = this.active && this.state.step === 'skill',
      s = this.state;
    this.stacks.forEach((o, i) => {
      o.off = !on || s.got.includes(i);
      o.label = this.hand ? 'Já tenho uma tábua' : 'Pegar tábua';
    });
    this.delivery.off = !on;
    this.delivery.label = this.hand ? 'Entregar a tábua' : 'Ver a arca';
    this.ring.visible = on && this.hand;
    const ped = this.active && s.step === 'pedrito' && this.pedStarted,
      stage = this.stage();
    this.stakes.len.forEach((o) => (o.off = !(ped && stage === 0)));
    this.stakes.wid.forEach((o) => (o.off = !(ped && stage === 1)));
    this.flag.off = !(ped && stage === 2);
  }

  /** qual pilha a criança pegou (a tábua é dela até a entrega) */
  private taken = -1;

  protected skillInteract(o: Interactable) {
    const sk = this.content.skill as DayContent['skill'] & Record<string, string>;
    const i = this.stacks.indexOf(o);
    if (i >= 0) {
      if (this.hand) this.d.hud.say(sk.hasPlank, 3000);
      else {
        sfx('ui');
        this.hand = true;
        this.taken = i;
        this.vale.setStack(i, false);
        this.carry(this.vale.plank);
        if (this.state.got.length === 0) this.d.hud.say(sk.gotPlank, 4500);
      }
      this.sync();
      return true;
    }
    if (o === this.delivery) {
      if (!this.hand) this.d.hud.say(sk.needPlank, 3500);
      else void this.deliver();
      return true;
    }
    return false;
  }

  private async deliver() {
    const sk = this.content.skill as DayContent['skill'] & Record<string, string>,
      row = this.state.got.length,
      i = this.taken;
    this.hand = false;
    this.carry(null);
    this.sync();
    this.busy = true;
    const at = new THREE.Vector3(DELIVERY.x, hullTop(row + 1) + 0.8, ARK.z + ARK.wid / 2);
    // toc, toc, toc: a família prega a fileira e ela sobe
    let hits = 0;
    await this.animate(1.4, (k) => {
      this.vale.growRow(row, k);
      if (k * 4 > hits + 1 && hits < 3) {
        hits++;
        sfx('pound');
        this.d.fx.puff(DELIVERY.x + (hits - 2) * 6, hullTop(row + 1), ARK.z + ARK.wid / 2, { n: 8, color: 0xd9b07a, sp: 2, up: 1.5, s: 0.35 });
      }
    });
    this.vale.growRow(row, 1);
    this.d.orbit.shake = 0.2;
    if (row === 0) this.d.hud.say(sk.delivered, 3500);
    this.busy = false;
    this.piece(i, at);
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
    if (this.hand) return DELIVERY;
    const next = STACKS.findIndex((_, i) => !this.state.got.includes(i));
    return next >= 0 ? STACKS[next] : null;
  }

  /* ---------- Pedrito: medir a arca ---------- */

  /** primeira medida que falta (0 comprimento, 1 largura, 2 altura; 3 = todas) */
  private stage() {
    for (let i = 0; i < 3; i++) if (!this.state.ped.includes(i)) return i;
    return 3;
  }

  protected pedritoSpot(): Spot {
    return PED_SPOT;
  }

  protected pedritoChallenge() {
    this.sync();
    if (this.stage() >= 3) return Promise.resolve();
    this.d.hud.say((this.content.measure as Record<string, string>).start, 6000);
    return new Promise<void>((res) => (this.pedDoneAll = res));
  }

  protected pedritoObjective(): Spot | null {
    const st = this.stage();
    if (st === 0) return this.rope === 'len' ? STAKES.len[1] : STAKES.len[0];
    if (st === 1) return this.rope === 'wid' ? STAKES.wid[1] : STAKES.wid[0];
    if (st === 2) return SCAFFOLD[SCAFFOLD.length - 1];
    return null;
  }

  protected pedritoInteract(o: Interactable) {
    const m = this.content.measure as Record<string, string>,
      st = this.stage();
    const k: Measure | null = st === 0 ? 'len' : st === 1 ? 'wid' : null;
    if (k && o === this.stakes[k][0]) {
      sfx('ui');
      this.rope = k;
      this.d.hud.say(m.take, 4000);
      return true;
    }
    if (k && o === this.stakes[k][1]) {
      if (this.rope !== k) this.d.hud.say(m.needRope, 3500);
      else this.measured(st);
      return true;
    }
    if (o === this.flag && st === 2) {
      // a altura só conta lá de cima: é preciso subir o andaime pulando
      if (this.d.player.y < SCAFFOLD[SCAFFOLD.length - 1].top - 1) this.d.hud.say(m.climb, 4000);
      else this.measured(2);
      return true;
    }
    return false;
  }

  private measured(i: number) {
    const m = this.content.measure as Record<string, string>;
    this.rope = null;
    this.ropes.live.visible = false;
    this.pedDone(i);
    this.showRope((['len', 'wid', 'hgt'] as const)[i], true);
    sfx('coin');
    this.d.sting('faisca');
    const at = i === 0 ? STAKES.len[1] : i === 1 ? STAKES.wid[1] : SCAFFOLD[SCAFFOLD.length - 1];
    this.d.fx.puff(at.x, H(at.x, at.z) + (i === 2 ? SCAFFOLD[SCAFFOLD.length - 1].top : 1) + 1, at.z, { n: 18, tex: sparkTex, color: 0xffe28a, add: true, sp: 3, up: 2.5, s: 0.5, life: 0.8 });
    this.d.hud.say(m[(['len', 'wid', 'hgt'] as const)[i]], 5000);
    this.sync();
    if (this.stage() >= 3 && this.pedDoneAll) {
      const done = this.pedDoneAll;
      this.pedDoneAll = null;
      setTimeout(done, REDUCED_MOTION ? 0 : 1500);
    }
  }

  /** estica uma corda entre dois pontos (caixa fina e brilhante) */
  private stretch(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a),
      L = d.length() || 0.01;
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(L, 1, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
    m.visible = true;
  }

  private showRope(k: Measure | 'hgt', on: boolean) {
    const r = this.ropes[k];
    if (!on) return void (r.visible = false);
    const v = (s: Spot, y: number) => new THREE.Vector3(s.x, H(s.x, s.z) + y, s.z);
    if (k === 'len') this.stretch(r, v(STAKES.len[0], 1.2), v(STAKES.len[1], 1.2));
    else if (k === 'wid') this.stretch(r, v(STAKES.wid[0], 1.2), v(STAKES.wid[1], 1.2));
    else {
      const s = SCAFFOLD[SCAFFOLD.length - 1];
      this.stretch(r, new THREE.Vector3(s.x + 0.7, 0.05, s.z - 0.7), new THREE.Vector3(s.x + 0.7, s.top, s.z - 0.7));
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

  protected tick(_dt: number, t: number) {
    if (this.ring.visible) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 5) * 0.25;
    if (this.rope) {
      const s = STAKES[this.rope][0],
        p = this.d.player;
      this.stretch(this.ropes.live, new THREE.Vector3(s.x, H(s.x, s.z) + 1.2, s.z), new THREE.Vector3(p.x, p.y + 1.1, p.z));
    }
  }

  protected idle(dt: number) {
    const p = this.d.player;
    for (const f of this.family) {
      const near = Math.hypot(p.x - f.spot.x, p.z - f.spot.z) < 6;
      const want = near ? Math.atan2(p.x - f.spot.x, p.z - f.spot.z) : (f.spot.ry ?? 0);
      f.rig.root.rotation.y = angLerp(f.rig.root.rotation.y, want, 0.06);
      animate(f.rig, dt, { wave: near && !this.busy });
    }
    if (!this.active && !this.busy) {
      // Noé olha para a criança quando ela chega perto
      const n = this.npc.root;
      if (this.near(NOE_SPOT.x, NOE_SPOT.z, 7)) n.rotation.y = angLerp(n.rotation.y, Math.atan2(p.x - NOE_SPOT.x, p.z - NOE_SPOT.z), 0.08);
    }
  }
}

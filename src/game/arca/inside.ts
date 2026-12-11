import { DayMission, DayContent, Bible, ClubTexts } from '../days/base';
import type { MissionDeps } from '../day01/mission';
import type { MissionKey } from '../days/state';
import { Interactable } from '../../world/interactables';
import type { Rig } from '../../world/builders/kid';
import { animate } from '../../world/builders/kid';
import { FAMILIA_NOE } from '../../world/builders/arca';
import { Vale } from '../../world/vale';
import { ArkInside } from '../../world/arkInside';
import { H } from '../../world/terrain';
import { DOOR, FAMILY_INSIDE, INSIDE, NOE_INSIDE, NOE_SPOT, STAIR_RUN, STAIR_STEPS, Spot, deckY, stair } from '../../world/valeLayout';
import { REDUCED_MOTION } from '../../engine/gfx';
import { sfx } from '../../engine/audio';

/*
 * O que as missões passadas dentro da arca (Mundo 2, Missões 4 a 7) têm em comum: entrar e sair da arca,
 * saber em que andar a criança está, levar a ajuda pela escada certa e pôr Noé e a família lá dentro.
 * Durante o dilúvio a criança não sai da arca (decisão do responsável, 11/12/2026): ao sair de uma dessas
 * missões ela volta direto ao acampamento.
 */

/** a família de Noé no andar de cima: uma só, para todas as missões dentro da arca */
const families = new WeakMap<ArkInside, Rig[]>();
function familyIn(ark: ArkInside): Rig[] {
  let f = families.get(ark);
  if (f) return f;
  f = FAMILIA_NOE.filter((m) => m.id !== 'noe').map((m, i) => {
    const s = FAMILY_INSIDE[i],
      r = m.make();
    r.root.position.set(s.x, deckY(2), s.z);
    r.root.rotation.y = s.ry ?? 0;
    ark.decks[2].add(r.root);
    return r;
  });
  families.set(ark, f);
  return f;
}

export abstract class ArcaInsideMission extends DayMission {
  protected inside = false;
  protected family: Rig[];
  protected noe: { rig: Rig; inter: Interactable };
  /** onde a criança aparece ao entrar (e o andar) */
  protected arrive: Spot & { deck: number } = { x: INSIDE.x + 6, z: INSIDE.z + 3.6, ry: Math.PI, deck: 0 };

  constructor(
    d: MissionDeps,
    key: MissionKey,
    n: number,
    content: DayContent,
    bible: Bible,
    club: ClubTexts,
    protected vale: Vale,
    protected ark: ArkInside,
    noe: { rig: Rig; id: string; inter: Interactable },
    npcSpot: Spot,
  ) {
    super(d, key, n, content, bible, club, noe, npcSpot);
    this.noe = noe;
    this.family = familyIn(ark);
  }

  protected globeY() {
    return deckY(2) + 3;
  }

  /** andar onde a criança está agora */
  protected deck() {
    return Math.max(0, Math.min(2, Math.floor((this.d.player.y - INSIDE.y0 + 0.6) / INSIDE.deckH)));
  }

  protected setInside(on: boolean) {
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

  /** põe a criança (e o Pedrito atrás dela) no lugar de chegada, dentro da arca */
  protected placeInside() {
    const a = this.arrive,
      y = deckY(a.deck);
    this.d.place(a.x, a.z, a.ry ?? Math.PI, y);
    Object.assign(this.pedFollow, { x: a.x + 1.5, z: a.z - 1.5, y });
  }

  protected async goIn() {
    if (this.inside) return;
    this.busy = true;
    this.d.hud.fade(true);
    await this.wait(0.45);
    this.setInside(true);
    this.placeInside();
    sfx('pound');
    this.d.hud.fade(false);
    this.busy = false;
  }

  /** saída da arca: no vale, pela porta (e, durante o dilúvio, direto ao acampamento) */
  protected goOut(flood: boolean) {
    this.carry(null);
    this.ark.group.position.y = 0;
    if (this.inside) {
      this.setInside(false);
      this.d.place(DOOR.x, DOOR.z + 6, Math.PI);
    }
    this.d.daylight.set(0, 0);
    if (flood) this.d.goCamp?.(this.done ? this.content.doneMsg : 'Seu progresso ficou salvo. Para voltar à arca, entre no portal da Arca de Noé.');
  }

  onInteract(o: Interactable): boolean {
    if (this.active && this.state.step === 'globe' && o.npc === this.npcId && !this.busy) {
      void this.globeStep();
      return true;
    }
    return super.onInteract(o);
  }

  /** ajuda: o lugar da tarefa ou, se ela é em outro andar, a escada certa */
  protected via(target: Spot, deck: number): Spot {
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

  /** andar de cada etapa fora do desafio (Noé e o Pedrito ficam no andar de cima) */
  protected stepDeck(): number | null {
    const st = this.state.step;
    return st === 'start' || st === 'pedrito' || st === 'globe' ? 2 : null;
  }

  objective() {
    const o = super.objective();
    const dk = this.stepDeck();
    if (o && this.inside && dk !== null) {
      const v = this.via({ x: o.x, z: o.z }, dk);
      return { ...o, x: v.x, z: v.z };
    }
    return o;
  }

  protected pedritoY(sp: Spot) {
    return this.inside ? deckY(2) : super.pedritoY(sp);
  }

  /** a cada quadro, com a criança dentro: andares visíveis, animais e família */
  protected insideTick(dt: number, t: number) {
    this.ark.showDeck(this.deck());
    this.ark.update(dt, t);
    for (const r of this.family) animate(r, dt, {});
  }
}

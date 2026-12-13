import * as THREE from 'three';
import './style.css';
import { createGfx, MOBILE, TOUCH, REDUCED_MOTION, FOG, FOG_COLOR, uTime } from './engine/gfx';
import { OrbitCamera } from './engine/camera';
import { Input } from './engine/input';
import { sfx, setSoundEnabled } from './engine/audio';
import { primeSpeech, stopSpeaking } from './engine/speech';
import { unlockAudio } from './engine/audioContext';
import { angLerp, clamp, lerp } from './engine/math';
import { H, WY, isDeep } from './world/terrain';
import { EMB, ROOT } from './world/textures';
import { SEE } from './world/batch';
import { Fx, sparkTex, dustTex } from './world/fx';
import { buildCamp } from './world/camp';
import { Coins, Coin } from './world/coins';
import { createCritters } from './world/critters';
import { Interactable } from './world/interactables';
import { AV, Rig, animate, makeKid, makeTico } from './world/builders/kid';
import { createPlayer, pressA as playerA, pressB as playerB, releaseB as playerRelease, stepPlayer, PlayerEvents } from './game/player';
import { newGuide, guideStep, guideProgress, guideReset, guideSnooze } from './game/guidance';
import { GUIDANCE } from './config/guidance';
import { createSave } from './persistence/save';
import { Hud, $ } from './ui/hud';
import { askNick, pickAvatar, portraits } from './ui/screens';
import { Task } from './ui/task';
import { Tutorial } from './ui/tutorial';
import { Daylight } from './world/daylight';
import { Ambient } from './engine/ambient';
import { Day01Mission, MissionDeps, loadDay01 } from './game/day01/mission';
import { Day02Mission, loadDay02 } from './game/day02/mission';
import { DayMission, loadDay } from './game/days/base';
import { DAY_KEYS } from './game/days/state';
import { Day03Mission } from './game/days/day03';
import { Day04Mission } from './game/days/day04';
import { Day05Mission } from './game/days/day05';
import { Day06Mission } from './game/days/day06';
import { Day07Mission } from './game/days/day07';
import { journey, worldProgress } from './game/journey';
import { renderPortraits, uniform } from './ui/render3d';
import { Intro, loadIntro, landmarks } from './game/intro';
import { Assembly } from './world/assemble';
import { FOCUS } from './world/bigLake';
import { Music } from './engine/music';
import { cueFor } from './game/musicCue';
import { setupInstall } from './pwa/install';
import { buildVale } from './world/vale';
import { NOE_SPOT, VALE_ARRIVE } from './world/valeLayout';
import { ArcaMission1 } from './game/arca/mission1';
import { ArcaMission2 } from './game/arca/mission2';
import { ArcaMission3 } from './game/arca/mission3';
import { ArcaMission4 } from './game/arca/mission4';
import { ArcaMission5 } from './game/arca/mission5';
import { ArcaMission6 } from './game/arca/mission6';
import { ArcaMission7 } from './game/arca/mission7';
import { buildArkInside } from './world/arkInside';
import { buildCanaa } from './world/canaa';
import { EGITO_ARRIVE, buildEgito } from './world/egito';
import { CANAA_ARRIVE, JACO_SPOT } from './world/canaaLayout';
import { JoseMission1 } from './game/jose/mission1';
import { JoseMission2 } from './game/jose/mission2';

/* aventuráVerso: Mundo 1, o Acampamento do Livro Aberto; Mundo 2, o Vale da Arca (docs/MUNDO_2.md); Mundo 3, os Campos de Canaã (docs/MUNDO_3.md). */

try {
  await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('800 20px Nunito')]), new Promise((r) => setTimeout(r, 2000))]);
} catch {
  /* segue com a fonte reserva */
}

const SAVE = createSave();
$<HTMLImageElement>('macro').src = EMB.macro.src;

let gfx: ReturnType<typeof createGfx>;
try {
  gfx = createGfx($<HTMLCanvasElement>('c'));
} catch (e) {
  const err = $('err');
  err.style.display = 'flex';
  err.textContent = 'Este aparelho não conseguiu abrir o 3D.';
  document.body.classList.add('ready');
  throw e;
}
const { renderer, scene, camera, sun, fog } = gfx;
ROOT.o = scene;

const fx = new Fx(scene);
const beforeCamp = new Set(scene.children);
const camp = buildCamp(scene, fx);
/* peças soltas do cenário, para a montagem da abertura (e para esconder o acampamento no Vale da Arca) */
const campParts = scene.children.filter((o) => !beforeCamp.has(o));
const assembly = new Assembly(campParts, landmarks());
/* Mundo 2: o Vale da Arca fica na mesma cena, longe a leste; só aparece quando a criança está lá */
const vale = buildVale(scene, fx, camp.col);
vale.group.visible = false;
/* o interior da arca (Missão 4 em diante): no alto, escondido até a criança entrar */
const arkInside = buildArkInside(scene, camp.col);
/* Mundo 3: os Campos de Canaã, longe ao sul; só aparecem quando a criança está lá */
const canaa = buildCanaa(scene, fx, camp.col);
canaa.group.visible = false;
const egito = buildEgito(scene, fx, camp.col);
egito.group.visible = false;
let where: 'camp' | 'vale' | 'canaa' | 'egito' = 'camp';
const music = new Music();
let musicCtx: 'normal' | 'speech' | 'reading' = 'normal';
/* aba escondida: a trilha pausa junto com o jogo */
document.addEventListener('visibilitychange', () => music.pause(document.hidden));
const { col, inter, portals, stumps } = camp;
const coins = new Coins(scene, stumps.length, SAVE.data.coins);
const critters = createCritters(scene);
setupInstall();

const hud = new Hud(() => {
  talking = null;
  $('c').focus();
});
const orbit = new OrbitCamera(camera);
const daylight = new Daylight(gfx, camp);
const ambient = new Ambient();
const task = new Task();
const tutorial = new Tutorial();

/* ---------- personagens ---------- */
interface Npc {
  id: string;
  name: string;
  rig: Rig;
  lines: string[];
}
const SOL_LOOK = { skin: 0xc68863, hair: 0x3a2216, style: 'long', la1: true, skirt: true } as const;
const PED_LOOK = { skin: 0xd9a47a, hair: 0x2b1a10, style: 'short', shirt: 0xd7a64d, pants: 0x5b6b8c, bare: true } as const;
const sol = makeKid({ ...SOL_LOOK, scale: 1.22 });
sol.root.position.set(6.5, H(6.5, 5.5), 5.5);
sol.root.rotation.y = -0.6;
const ped = makeKid(PED_LOOK);
const PED_HOME = { x: -21.6, y: WY + 0.49, z: 7.4, ry: -1.9 };
ped.root.position.set(PED_HOME.x, PED_HOME.y, PED_HOME.z);
ped.root.rotation.y = PED_HOME.ry;
scene.add(sol.root, ped.root);
/** Fim do Dia 7: o Pedrito recebe o lenço e a farda oficial dos Aventureiros (o mesmo objeto, outro modelo). */
let pedDressed = false;
function dressPedrito() {
  if (pedDressed) return;
  pedDressed = true;
  const u = makeKid(uniform(PED_LOOK));
  const keep = ped.root.position.clone(),
    ry = ped.root.rotation.y;
  ped.root.clear();
  for (const c of [...u.root.children]) ped.root.add(c);
  Object.assign(ped, { ...u, root: ped.root });
  ped.root.position.copy(keep);
  ped.root.rotation.y = ry;
  if (pedritoUniformPic) {
    portraitMap.Pedrito = pedritoUniformPic;
    hud.portraits = portraitMap;
    task.portraits = portraitMap;
  }
}
const NPCS: Npc[] = [
  {
    id: 'sol',
    name: 'Diretora Cecília',
    rig: sol,
    lines: [
      'Bem-vinda e bem-vindo ao Acampamento do Livro Aberto!',
      'O portal dos sete dias fica na colina. Siga a luz!',
    ],
  },
  {
    id: 'pedrito',
    name: 'Pedrito',
    rig: ped,
    lines: ['Oi! Eu sou o Pedrito. Estou visitando o acampamento.', 'Vi umas moedas brilhando lá no fundo do lago... Nade até o meio e aperte A para mergulhar!'],
  },
];
for (const n of NPCS) {
  const p = n.rig.root.position;
  inter.add({ id: n.id + '-npc', x: p.x, z: p.z, y: p.y, w: 1.6, h: 3.4, name: n.name, label: 'Conversar', who: n.name, lines: n.lines, npc: n.id });
}
let talking: Npc | null = null;

/* retratos 3D para o HUD e os balões (mesmos modelos do jogo) */
let portraitMap: Record<string, string> = {};
let pedritoUniformPic = '';
try {
  const pics = renderPortraits({ sol: SOL_LOOK, pedrito: PED_LOOK, camper: AV[1] });
  $<HTMLImageElement>('coinimg').src = pics.coin;
  $<HTMLImageElement>('ticoav').src = pics.tico;
  const map: Record<string, string> = {
    Tico: pics.tico,
    'Diretora Cecília': pics.sol,
    Pedrito: pics.pedrito,
    'Capitã Marina': pics.marina,
    Acampante: pics.camper,
    'Dona Flora': pics.flora,
    'Seu Estrelino': pics.estrelino,
    'Tio Zé Bichos': pics.ze,
    ...pics.family,
  };
  pedritoUniformPic = pics.pedritoUniform;
  portraitMap = map;
  hud.portraits = map;
  task.portraits = map;
  tutorial.portrait = pics.tico;
} catch {
  /* sem retratos: a interface funciona só com texto */
}
/* os retratos da escolha do boneco ficam prontos durante a tela de carregamento */
setTimeout(() => {
  try {
    portraits();
  } catch {
    /* gerados de novo ao abrir a escolha */
  }
}, 300);

const tico = makeTico();
scene.add(tico.root);
const TICO = { x: 1.5, z: 22, y: H(1.5, 22), hop: 0 };

let avatar = SAVE.data.avatar;
let player = makeKid(AV[avatar]);
scene.add(player.root);
const P = createPlayer(0, 22);

const shadowBlob = new THREE.Mesh(
  new THREE.CircleGeometry(0.6, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x223322, transparent: true, opacity: 0.22, depthWrite: false }),
);
scene.add(shadowBlob);
const mark = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, depthWrite: false }));
mark.visible = false;
scene.add(mark);

/* ---------- estado do jogo ---------- */
let started = false;
let target: { x: number; z: number } | null = null;
let pendingInter: Interactable | null = null;
let near: Interactable | null = null;
let shownAction: string | null = null;
let clock = 0;
let saved = [...SAVE.data.coins];
const GUIDE = newGuide();
const OBJ = portals[0];
/** portal do Mundo 2, ao lado do portal dos sete dias */
const WORLD2 = portals[1];
/** portal do Mundo 3 (José do Egito), depois do portal da arca */
const WORLD3 = portals[2];
let day1: Day01Mission | null = null;
let day2: Day02Mission | null = null;
/** Dias 3 a 7 (src/game/days) */
const later: DayMission[] = [];
/** Mundo 2 (Vale da Arca): a Missão 1 e as seguintes, uma depois da outra, todas com o mesmo Noé */
let arca: ArcaMission1 | null = null;
const arcas: DayMission[] = [];
/** a próxima missão da arca que a criança pode fazer */
const nextArca = () => arcas.find((m) => !m.done && m.available) ?? null;
/** Mundo 3 (Campos de Canaã): as missões de José, uma depois da outra */
const joses: DayMission[] = [];
const nextJose = () => joses.find((m) => !m.done && m.available) ?? null;
const arcaDone = () => SAVE.data.arca07?.step === 'done';
const missions = () => [day1, day2, ...later, ...arcas, ...joses].filter((m): m is NonNullable<typeof m> => !!m);
/** a missão (dia) em andamento, se houver */
const cur = () => missions().find((m) => m.active) ?? null;
const progress = () => ({
  day01: SAVE.data.day01,
  day02: SAVE.data.day02,
  day03: SAVE.data.day03,
  day04: SAVE.data.day04,
  day05: SAVE.data.day05,
  day06: SAVE.data.day06,
  day07: SAVE.data.day07,
});
/** todos os dias prontos já foram concluídos (a ajuda não tem para onde apontar) */
const readyDone = () => journey(progress()).every((d) => d.status === 'done' || d.status === 'soon' || d.status === 'locked');
/** As moedas só aparecem depois do Dia 1: antes, nada compete com a missão (teste do piloto, 21/11/2026). */
const coinsOpen = () => SAVE.data.day01?.step === 'done';

/** Para onde a ajuda aponta: o objetivo da missão ou, fora dela, o portal da Jornada do Éden. */
function objective(): { x: number; z: number; hint: string } | null {
  const m = cur();
  if (m) return m.objective();
  if (day2?.riding) return null; // passeio livre de barco
  if (where === 'vale') return nextArca() ? { x: NOE_SPOT.x, z: NOE_SPOT.z, hint: 'Noé está do lado da arca. Vamos falar com ele!' } : null;
  if (where === 'canaa') return nextJose() ? { x: JACO_SPOT.x, z: JACO_SPOT.z, hint: 'Jacó está na frente das tendas. Vamos falar com ele!' } : null;
  if (readyDone() && arcaDone() && nextJose()) return { x: WORLD3.x, z: WORLD3.z, hint: 'O portal de José do Egito está aberto. Siga a luz!' };
  if (readyDone()) return nextArca() ? { x: WORLD2.x, z: WORLD2.z, hint: 'O portal da Arca de Noé está aberto. Siga a luz!' } : null;
  return { x: OBJ.x, z: OBJ.z, hint: 'O portal dos sete dias fica na colina. Siga a luz!' };
}

const dist = (o: { x: number; z: number }) => Math.hypot(P.x - o.x, P.z - o.z);
const paused = () => hud.paused || task.open || tutorial.open || missions().some((m) => m.busy);

/* ---------- interação ---------- */
function interact(o: Interactable) {
  pendingInter = null;
  target = null;
  mark.visible = false;
  guideProgress(GUIDE);
  const npc = NPCS.find((n) => n.id === o.npc);
  if (npc) {
    talking = npc;
    const p = npc.rig.root.position;
    npc.rig.root.rotation.y = Math.atan2(P.x - p.x, P.z - p.z);
    P.face = Math.atan2(p.x - P.x, p.z - P.z);
    orbit.want = Math.atan2(P.x - p.x, P.z - p.z) + 0.75; // mostra os dois rostos
  }
  input.clearMove();
  if (cur()?.onInteract(o)) return;
  if (!cur() && day2?.onInteract(o)) return; // Capitã Marina e o passeio de barco fora da missão
  if (!cur() && later.some((m) => m.onInteract(o))) return; // personagens dos Dias 3 a 7 fora da missão
  if (!cur() && o.npc === 'arca01' && nextArca()) return void startArca(); // conversar com Noé começa a próxima missão da arca
  if (!cur() && arcas.some((m) => m.onInteract(o))) return;
  if (!cur() && o.npc === 'jose01' && nextJose()) return void startJose(); // conversar com Jacó começa a próxima missão de José
  if (!cur() && joses.some((m) => m.onInteract(o))) return;
  const lines = o.lines && o.npc === 'pedrito' && !coinsOpen() ? o.lines.slice(0, 1) : o.lines; // a dica das moedas só depois do Dia 1
  hud.dialog(o.who, o.name, lines || [o.text ?? '']);
}

function showMark(x: number, z: number, y = -Infinity) {
  mark.position.set(x, Math.max(H(x, z), WY, y) + 0.08, z);
  mark.visible = true;
  mark.scale.setScalar(1.6);
}

const ray = new THREE.Raycaster(),
  ndc = new THREE.Vector2();
function tap(cx: number, cy: number) {
  if (paused()) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(inter.meshes(), false)[0];
  if (hit) {
    const o = hit.object.userData.inter as Interactable;
    sfx('ui');
    if (dist(o) < 3.4) interact(o);
    else {
      pendingInter = o;
      target = { x: o.x, z: o.z + (o.npc ? 1.4 : 1.8) };
      showMark(target.x, target.z);
    }
    return;
  }
  const g = ray.intersectObjects(where === 'vale' ? [...vale.tap, vale.terrain, vale.water] : where === 'canaa' ? [canaa.terrain] : where === 'egito' ? [egito.terrain] : [camp.terrain, camp.water], false)[0];
  if (g) {
    pendingInter = null;
    target = { x: g.point.x, z: g.point.z };
    showMark(target.x, target.z, g.point.y); // dentro da arca, o chão fica no alto
  }
}

/* ---------- ações dos botões ---------- */
function pressA() {
  if (!started || paused()) return;
  if (day2?.riding) return day2.horn(); // no barco, o A é a buzina
  const r = playerA(P);
  if (r === 'jump') {
    sfx('jump');
    fx.puff(P.x, P.y + 0.1, P.z, { n: 5, sp: 1.6, up: 0.4 });
  } else if (r === 'dive') {
    sfx('splash');
    fx.puff(P.x, WY + 0.1, P.z, { n: 8, color: 0xffffff, sp: 2, up: 2, g: 4 });
  }
}
function pressB() {
  if (!started || paused()) return;
  playerB(P);
  if (near && P.st === 'ground') interact(near); // no chão, B é "Ação"
}
function releaseB() {
  const r = playerRelease(P);
  if (!r) return;
  sfx(r === 'high' ? 'jump2' : 'dive');
  fx.puff(P.x, P.y, P.z, { n: 6, sp: 1.2, up: -0.5, color: 0xffffff });
}

const input = new Input($('c'), $('joy'), $('knob'), $('A'), $('B'), {
  tap,
  drag: (dx, dy) => orbit.rotate(dx, dy),
  zoom: (f) => orbit.setZoom(orbit.zoom * f),
  a: pressA,
  bDown: pressB,
  bUp: releaseB,
  act: () => near && !paused() && interact(near),
});

/* ---------- ajuda de orientação ---------- */
/** Coluna de luz sobre o próximo objetivo da missão: quem ainda não lê segue a luz (teste do piloto, 21/11/2026). */
const beacon = (() => {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 1.3, 18, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
})();
const trail = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: sparkTex, color: 0xfff1b0, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  p.frustumCulled = false;
  p.visible = false;
  scene.add(p);
  return p;
})();

/**
 * Ajuda só quando pedida (decisão de 23/11/2026): a coluna de luz (holofote) fica sempre sobre o objetivo,
 * mas a trilha de faíscas até ela, a bússola e a oferta de levar só aparecem quando a criança toca na bússola.
 * Com o tempo parado, a bússola apenas pulsa e o Tico acena, lembrando que dá para pedir ajuda.
 */
let asked = 0;
function helpLevel(l: number) {
  asked = Math.max(asked, l);
  nudge(false);
  const o = objective();
  if (!o) return hud.say('Você já concluiu a missão! Explore o acampamento à vontade.', 5000);
  const inMission = !!cur() || where === 'vale';
  if (!inMission) OBJ.sp.boost = 3;
  if (l === 1) hud.say(`${o.hint} Siga a trilha de faíscas!`, 6500);
  if (l === 2) {
    hud.compass(0);
    hud.say(inMission ? 'Siga a bússola e a trilha de faíscas!' : 'Siga a bússola e a trilha de faíscas até o portal!', 6500);
  }
  if (l === 3)
    hud.say(inMission ? 'Quer que eu leve você até lá?' : 'Quer que eu leve você até o portal dos sete dias?', 0, [
      [inMission ? 'Me leve até lá' : 'Levar ao portal', teleport],
      ['Agora não', () => guideSnooze(GUIDE), true],
    ]);
}
/** A bússola pulsa (sem mostrar o caminho): a criança decide se quer ajuda. */
function nudge(on: boolean) {
  $('bh').classList.toggle('nudge', on);
}
function clearHelp() {
  asked = 0;
  nudge(false);
  hud.compass(null);
  trail.visible = false;
  OBJ.sp.boost = 1;
}
function teleport() {
  hud.fade(true);
  setTimeout(
    () => {
      const o = objective() ?? { x: OBJ.x, z: OBJ.z };
      Object.assign(P, { x: o.x, z: o.z + 3.2, vx: 0, vz: 0, vy: 0, st: 'ground', boost: null, face: Math.PI });
      P.y = col.groundAt(P.x, P.z, 99);
      target = null;
      mark.visible = false;
      orbit.yaw = 0;
      orbit.snap(P.x, P.y, P.z);
      Object.assign(TICO, { x: P.x + 1.2, z: P.z + 1 });
      guideReset(GUIDE);
      clearHelp();
      hud.fade(false);
      hud.say(cur() ? 'Chegamos! Olhe em volta.' : 'Chegamos! É só entrar no portal quando quiser.', 4500);
    },
    REDUCED_MOTION ? 0 : 480,
  );
}
$('bh').onclick = () => {
  if (!started) return;
  sfx('ui');
  helpLevel(Math.min(3, asked + 1));
};

/* ---------- moedas ---------- */
function onCollect(c: Coin) {
  guideProgress(GUIDE);
  const got = coins.collected;
  hud.coins(got, coins.total, true);
  sfx('coin');
  fx.puff(c.x, c.y, c.z, { n: 7, tex: sparkTex, color: 0xffe28a, add: true, sp: 2.6, up: 2, s: 0.45, life: 0.5, grow: 0.4 });
  if (c.id >= 0) {
    saved.push(c.id);
    SAVE.update({ coins: saved });
  }
  if (got === coins.total) {
    sfx('yay');
    [0xd7a64d, 0x6e2638, 0x7fd4ff].forEach((color, i) =>
      setTimeout(() => fx.puff(P.x, P.y + 2, P.z, { n: 24, tex: dustTex, color, sp: 5, up: 6, g: 9, s: 0.3, life: 1.4, grow: 0 }), i * 180),
    );
    hud.say('Uau! Você juntou todas as moedas do acampamento!', 6000);
  } else if (got === 1) hud.say('Sua primeira moeda! Tem mais no lago e no Observatório.', 5500);
}

/* ---------- eventos da física ---------- */
const events: PlayerEvents = {
  splash(x, z, big) {
    sfx('splash');
    if (big) {
      fx.shock(x, WY, z, 0xdff6ff);
      fx.puff(x, WY + 0.1, z, { n: 12, color: 0xffffff, sp: 3, up: 3.5, g: 6 });
      if (P.pound) orbit.shake = 0.25;
    } else fx.puff(x, WY + 0.1, z, { n: 8, color: 0xffffff, sp: 2, up: 2, g: 4 });
  },
  land(x, y, z, pound) {
    if (!pound) return fx.puff(x, y + 0.05, z, { n: 4, sp: 1.4, up: 0.4, s: 0.4 });
    fx.shock(x, y, z, 0xffe7a8);
    fx.puff(x, y + 0.1, z, { n: 14, sp: 4.5, up: 1, s: 0.6 });
    sfx('pound');
    orbit.shake = 0.35;
    if (coinsOpen()) for (const s of stumps) if (!s.used && Math.hypot(x - s.x, z - s.z) < 1.3 && Math.abs(y - s.y) < 0.1) coins.popFrom(s);
  },
  step(x, y, z, wet) {
    if (wet) fx.puff(x, WY + 0.05, z, { n: 3, color: 0xffffff, sp: 1, up: 1.2, g: 3, s: 0.3 });
    else fx.puff(x, y + 0.05, z, { n: 2, sp: 0.6, up: 0.5, s: 0.35, life: 0.45 });
  },
  wake(x, z) {
    fx.puff(x, WY + 0.05, z, { n: 1, color: 0xffffff, sp: 0.6, up: 0.6, g: 2, s: 0.4 });
  },
  bubble(x, y, z) {
    fx.puff(x, y, z, { n: 1, color: 0xdff6ff, sp: 0.2, up: 1.6, g: -1, s: 0.22, life: 1.1, grow: 0.2 });
  },
  outOfBreath() {
    hud.say('Uma bolha de ar levou você para cima. Respire e tente de novo!', 4500);
  },
};

/* ---------- Missão 1 ---------- */
async function enterPortal() {
  if (!day1) return hud.dialog('Tico', 'Jornada do Éden', ['A jornada ainda está carregando. Tente de novo em um instante!']);
  if (cur()) return;
  await openJourney();
}
/** Mostra os sete dias do Éden e começa o escolhido, de onde a criança parou. */
async function openJourney() {
  if (!day1 || cur()) return;
  const prog = progress();
  const pick = await task.journey(journey(prog), worldProgress(prog));
  const m = pick?.day === 1 ? day1 : pick?.day === 2 ? day2 : (later.find((d) => d.n === pick?.day) ?? null);
  if (!pick || !m) return;
  hud.fade(true);
  await new Promise((r) => setTimeout(r, REDUCED_MOTION ? 0 : 450));
  m.start(pick.replay);
  guideReset(GUIDE);
  clearHelp();
  hud.fade(false);
}
$('goal').onclick = async () => {
  const mission = cur();
  if (!mission || mission.busy || paused()) return;
  const leave = await task.confirm('Tico', 'Sair da missão?', 'Seu progresso fica salvo. Para voltar, é só entrar no portal de novo.', 'Sair', 'Continuar');
  if (leave) mission.exit();
};
/** O que as missões dos dias usam do jogo. */
function missionDeps(day: number): MissionDeps {
  return {
    scene,
    camp,
    fx,
    hud,
    task,
    daylight,
    ambient,
    orbit,
    save: SAVE,
    player: P,
    ped,
    sol,
    place(x, z, face, y) {
      Object.assign(P, { x, z, vx: 0, vz: 0, vy: 0, st: 'ground', boost: null, face });
      P.y = y ?? col.groundAt(x, z, 99);
      Object.assign(TICO, { x: x + 1.2, z: z + 1, y: P.y });
      target = null;
      mark.visible = false;
      orbit.yaw = face + Math.PI;
      orbit.snap(P.x, P.y, P.z);
    },
    camera,
    forceControls(on) {
      // no computador sem toque o teclado já faz tudo: o joystick nunca aparece
      const show = TOUCH && (on || SAVE.data.controls);
      for (const id of ['joy', 'A', 'B']) hud.show(id, show);
      document.body.classList.toggle('ctl', show);
    },
    banner: (text, ms) => hud.banner(text, ms),
    sting: (id) => music.sting(id),
    dressPedrito,
    onExit(done, wantsNext, msg) {
      ped.root.position.set(PED_HOME.x, PED_HOME.y, PED_HOME.z);
      ped.root.rotation.y = PED_HOME.ry;
      ped.body.scale.y = 1;
      const pi = inter.byId('pedrito-npc');
      if (pi) {
        Object.assign(pi, { x: PED_HOME.x, z: PED_HOME.z, y: PED_HOME.y, off: false });
        pi.mesh?.position.set(PED_HOME.x, PED_HOME.y + 1.7, PED_HOME.z);
      }
      guideReset(GUIDE);
      clearHelp();
      if (done && wantsNext) setTimeout(() => void openJourney(), REDUCED_MOTION ? 0 : 700);
      if (done && day === 1) {
        // fim do Dia 1: as moedas aparecem pelo acampamento
        hud.show('coins');
        hud.coins(coins.collected, coins.total);
      }
      const doneMsg = msg ?? (day === 1 ? 'Parabéns! Agora apareceram moedas no acampamento. Vamos pegar?' : 'Parabéns! O céu está limpo. A Capitã Marina deixa você passear de barco quando quiser!');
      if (!(done && wantsNext)) hud.say(done ? doneMsg : 'Tudo bem! Seu progresso ficou salvo. Volte ao portal quando quiser.', 7000);
    },
  };
}
/** O que a Missão 1 do Mundo 2 usa: o mesmo das missões do Éden, mas o fim fica no Vale da Arca. */
function arcaDeps(): MissionDeps {
  return {
    ...missionDeps(8),
    goCamp: (msg) => void travel('camp', msg),
    onExit(done, _wantsNext, msg) {
      ped.root.position.set(PED_HOME.x, PED_HOME.y, PED_HOME.z);
      ped.root.rotation.y = PED_HOME.ry;
      const pi = inter.byId('pedrito-npc');
      if (pi) {
        Object.assign(pi, { x: PED_HOME.x, z: PED_HOME.z, y: PED_HOME.y, off: false });
        pi.mesh?.position.set(PED_HOME.x, PED_HOME.y + 1.7, PED_HOME.z);
      }
      guideReset(GUIDE);
      clearHelp();
      hud.say(done ? (msg ?? 'Parabéns!') : 'Tudo bem! Seu progresso ficou salvo. Fale com Noé quando quiser continuar.', 7000);
    },
  };
}
/** O que as missões do Mundo 3 usam: o mesmo da arca (o fim fica nos Campos de Canaã). */
function joseDeps(): MissionDeps {
  return {
    ...arcaDeps(),
    goCamp: (msg) => void travel('camp', msg),
    onExit(done, _wantsNext, msg) {
      ped.root.position.set(PED_HOME.x, PED_HOME.y, PED_HOME.z);
      ped.root.rotation.y = PED_HOME.ry;
      const pi = inter.byId('pedrito-npc');
      if (pi) {
        Object.assign(pi, { x: PED_HOME.x, z: PED_HOME.z, y: PED_HOME.y, off: false });
        pi.mesh?.position.set(PED_HOME.x, PED_HOME.y + 1.7, PED_HOME.z);
      }
      guideReset(GUIDE);
      clearHelp();
      hud.say(done ? (msg ?? 'Parabéns!') : 'Tudo bem! Seu progresso ficou salvo. Fale com Jacó quando quiser continuar.', 7000);
    },
  };
}
function startJose() {
  const m = nextJose();
  if (!m || cur()) return;
  m.start(false);
  guideReset(GUIDE);
  clearHelp();
}
function startArca() {
  const m = nextArca();
  if (!m || cur()) return;
  m.start(false);
  guideReset(GUIDE);
  clearHelp();
}

/** Troca de mundo pelos portais: o acampamento e o Vale da Arca ficam na mesma cena, um escondido do outro. */
let traveling = false;
async function travel(to: 'camp' | 'vale' | 'canaa' | 'egito', msg?: string) {
  if (traveling || where === to) return;
  traveling = true;
  const m = cur();
  if (m && to === 'camp') m.exit(); // o progresso fica salvo; Noé continua de onde parou
  input.clearMove();
  hud.fade(true);
  await new Promise((r) => setTimeout(r, REDUCED_MOTION ? 0 : 480));
  const cameFrom = where;
  where = to;
  for (const o of campParts) o.visible = to === 'camp';
  vale.group.visible = to === 'vale';
  canaa.group.visible = to === 'canaa';
  egito.group.visible = to === 'egito';
  coins.im.visible = to === 'camp' && coinsOpen();
  hud.show('coins', to === 'camp' && coinsOpen()); // as moedas são do acampamento
  const from = cameFrom === 'canaa' || cameFrom === 'egito' ? WORLD3 : WORLD2;
  const spot =
    to === 'vale'
      ? { x: VALE_ARRIVE.x, z: VALE_ARRIVE.z, face: VALE_ARRIVE.ry ?? Math.PI }
      : to === 'canaa'
        ? { x: CANAA_ARRIVE.x, z: CANAA_ARRIVE.z, face: CANAA_ARRIVE.ry ?? Math.PI }
        : to === 'egito'
          ? { x: EGITO_ARRIVE.x, z: EGITO_ARRIVE.z, face: EGITO_ARRIVE.ry }
          : { x: from.x, z: from.z + 3.4, face: 0 };
  Object.assign(P, { x: spot.x, z: spot.z, vx: 0, vz: 0, vy: 0, st: 'ground', boost: null, face: spot.face });
  P.y = col.groundAt(P.x, P.z, 99);
  Object.assign(TICO, { x: P.x + 1.2, z: P.z + 1, y: P.y });
  target = null;
  mark.visible = false;
  orbit.yaw = spot.face + Math.PI;
  orbit.snap(P.x, P.y, P.z);
  daylight.set(0, 0);
  guideReset(GUIDE);
  clearHelp();
  hud.fade(false);
  traveling = false;
  if (to === 'vale') {
    sfx('yay');
    if (nextArca()) startArca();
    else hud.say(arca?.done ? 'Bem-vindo de volta ao Vale da Arca!' : 'Bem-vindo ao Vale da Arca!', 5000);
  } else if (to === 'canaa') {
    sfx('yay');
    if (nextJose()) startJose();
    else hud.say('Bem-vindo aos Campos de Canaã!', 5000);
  } else if (to === 'egito') {
    sfx('yay');
    hud.say('Bem-vindo ao Egito!', 5000);
  } else hud.say(msg ?? 'De volta ao acampamento!', msg ? 7000 : 4000);
}

const missionReady = Promise.all([loadDay01(), loadDay02().catch(() => null)])
  .then(([{ content, bible }, d2]) => {
    day1 = new Day01Mission(missionDeps(1), content, bible);
    if (d2) day2 = new Day02Mission(missionDeps(2), d2.content, bible, d2.club);
    return d2 ? Promise.all(DAY_KEYS.map((k) => loadDay(k).catch(() => null))).then((days) => ({ days, bible, club: d2.club })) : null;
  })
  .then((r) => {
    if (!r) return;
    const make = [Day03Mission, Day04Mission, Day05Mission, Day06Mission, Day07Mission];
    r.days.forEach((c, i) => {
      if (!c) return;
      try {
        later.push(new make[i](missionDeps(i + 3), c, r.bible, r.club));
      } catch (e) {
        console.error('dia', i + 3, e); // um dia com problema não derruba os outros
      }
    });
    if (SAVE.data.day07?.step === 'done') dressPedrito();
    return loadDay('arca01')
      .then(async (c) => {
        arca = new ArcaMission1(arcaDeps(), c, r.bible, r.club, vale);
        arcas.push(arca);
        const c2 = await loadDay('arca02').catch(() => null);
        if (c2) arcas.push(new ArcaMission2(arcaDeps(), c2, r.bible, r.club, vale, arca.noe));
        const c3 = c2 && (await loadDay('arca03').catch(() => null));
        if (c3) arcas.push(new ArcaMission3(arcaDeps(), c3, r.bible, r.club, vale, arca.noe));
        const c4 = c3 && (await loadDay('arca04').catch(() => null));
        if (c4) arcas.push(new ArcaMission4(arcaDeps(), c4, r.bible, r.club, vale, arkInside, arca.noe));
        const c5 = c4 && (await loadDay('arca05').catch(() => null));
        if (c5) arcas.push(new ArcaMission5(arcaDeps(), c5, r.bible, r.club, vale, arkInside, arca.noe));
        const c6 = c5 && (await loadDay('arca06').catch(() => null));
        if (c6) arcas.push(new ArcaMission6(arcaDeps(), c6, r.bible, r.club, vale, arkInside, arca.noe));
        const c7 = c6 && (await loadDay('arca07').catch(() => null));
        if (c7) arcas.push(new ArcaMission7(arcaDeps(), c7, r.bible, r.club, vale, arkInside, arca.noe));
      })
      .catch((e) => console.error('arca', e)) // sem a missão, o vale continua aberto para passear
      .then(() => loadDay('jose01'))
      .then(async (c) => {
        if (!c) return;
        const j1 = new JoseMission1(joseDeps(), c, r.bible, r.club, canaa);
        joses.push(j1);
        const c2 = await loadDay('jose02').catch(() => null);
        if (c2) joses.push(new JoseMission2(joseDeps(), c2, r.bible, r.club, canaa, j1.jaco, j1));
      })
      .catch((e) => console.error('jose', e)); // sem a missão, os campos continuam abertos para passear
  })
  .catch(() => {
    /* sem a missão, o acampamento continua jogável */
  });

/* ---------- passo do jogo ---------- */
let breathShow = 0;
function step(dt: number) {
  let [ix, iz, m] = input.move(orbit.yaw);
  if (m > 0.1) {
    target = null;
    pendingInter = null;
    mark.visible = false;
  } else if (target) {
    const dx = target.x - P.x,
      dz = target.z - P.z,
      d = Math.hypot(dx, dz);
    if (d < 0.4) {
      target = null;
      mark.visible = false;
      if (pendingInter && dist(pendingInter) < 3.6) interact(pendingInter);
    } else {
      ix = dx / d;
      iz = dz / d;
      m = Math.min(1, d / 1.2 + 0.35); // chega devagar
    }
  }
  if (day2?.riding) day2.drive(ix, iz, m, dt);
  else stepPlayer(P, ix, iz, m, dt, clock, col, events);
  // ninguém atravessa as pessoas
  for (const n of NPCS) {
    const p = n.rig.root.position,
      dx = P.x - p.x,
      dz = P.z - p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.9 && d > 0 && Math.abs(P.y - p.y) < 1.5) {
      P.x = p.x + (dx / d) * 0.9;
      P.z = p.z + (dz / d) * 0.9;
    }
  }
  if (coinsOpen()) coins.step(dt, col, P.x, P.y, P.z, onCollect);

  WORLD2.setOpen(worldProgress(progress()).nextWorldOpen);
  WORLD3.setOpen(arcaDone());
  for (const [w, back] of [['vale', vale.portal], ['canaa', canaa.portal], ['egito', egito.portal]] as const) {
    if (where !== w || paused() || dist(back) >= 1.8 || Math.abs(P.y - back.y) >= 2) continue;
    P.z = back.z - 3.2;
    P.vx = P.vz = 0;
    target = null;
    void travel('camp');
  }
  for (const p of where === 'camp' ? portals : []) {
    if (paused() || dist(p) >= 1.8 || Math.abs(P.y - p.y) >= 2) continue;
    P.z = p.z + 3.2;
    P.vx = P.vz = 0;
    target = null;
    if (p === WORLD2 && p.open) void travel('vale');
    else if (p === WORLD3 && p.open) void travel('canaa');
    else if (p === WORLD3) hud.dialog('Tico', 'Portal trancado', ['Este portal leva aos campos de José, filho de Jacó.', 'Ele abre quando você terminar a Arca de Noé!']);
    else if (p.open) void enterPortal();
    else {
      const w = worldProgress(progress());
      if (w.nextWorldOpen) hud.dialog('Tico', 'Portal do Mundo 2', ['Você completou os sete dias do Éden!', 'O próximo mundo ainda está sendo preparado. Volte em breve!']);
      else hud.dialog('Tico', 'Portal trancado', ['Este portal leva a um novo mundo, com outra história e outro cenário.', `Ele abre quando você terminar os ${w.total} dias do Éden. Você já concluiu ${w.done}!`]);
    }
  }

  const best = inter.nearest(P.x, P.y, P.z);
  // o rótulo pode mudar sem trocar de objeto (Caminho da Luz: pegar, encaixar, girar)
  const want = best && P.st === 'ground' ? (best.rotate ? '\u27f2' : best.label + (best.npc ? ' com ' + best.name.replace('Diretora ', '') : '')) : null;
  if (best !== near || want !== shownAction) {
    near = best;
    shownAction = want;
    hud.action(want && !best?.rotate ? want : null);
    hud.show('rot', !!best?.rotate && P.st === 'ground');
  }

  const obj = objective();
  if (obj) {
    const gs = guideStep(GUIDE, dt, dist(obj));
    if (gs.levels.length && !asked) nudge(true); // tempo sem avançar: só lembra que existe ajuda
    if (gs.arrived || (asked && dist(obj) < GUIDANCE.arrived)) {
      if (asked) hud.hideTico();
      clearHelp();
      guideReset(GUIDE);
    }
    if (hud.compassOn) hud.compass(Math.PI - (Math.atan2(obj.x - P.x, obj.z - P.z) - orbit.yaw));
  } else if (hud.compassOn) clearHelp();
  // o círculo do fôlego aparece no mergulho e, ao sair, fica um instante cheio antes de sumir
  breathShow = P.st === 'dive' || P.breath < 1 ? 0.7 : Math.max(0, breathShow - dt);
  hud.breath(P.breath, breathShow > 0);
}

/* ---------- desenho ---------- */
const UNDER_FOG = new THREE.Color(0x5aa6c8);
function draw(dt: number, t: number) {
  const r = player.root;
  r.position.set(P.x, P.y, P.z);
  r.rotation.y = P.face;
  const tilt = P.boost ? 1.2 : P.st === 'dive' ? 1.25 : P.st === 'swim' ? 0.9 : 0;
  player.body.rotation.x = lerp(player.body.rotation.x, tilt, Math.min(1, dt * 10));
  if (P.pound) player.body.rotation.y += dt * 22;
  else player.body.rotation.y = lerp(player.body.rotation.y, 0, 0.3);
  P.sq = lerp(P.sq, 0, Math.min(1, dt * 10));
  r.scale.set(1 + P.sq * 0.3, 1 - P.sq * 0.6, 1 + P.sq * 0.3);
  const spd = Math.hypot(P.vx, P.vz);
  animate(player, dt, {
    walk: spd > 0.4 && P.st === 'ground',
    speed: spd,
    air: P.st === 'air',
    swim: P.st === 'swim' || P.st === 'dive',
    mode: P.pound || (P.st === 'dive' && P.breath < 0.3) ? 'wow' : 'open',
  });
  const gy = Math.max(col.groundAt(P.x, P.z, P.y), WY);
  shadowBlob.position.set(P.x, gy + 0.04, P.z);
  shadowBlob.visible = P.st !== 'dive';
  shadowBlob.scale.setScalar(clamp(1 - (P.y - gy) * 0.08, 0.4, 1));

  // Tico segue o jogador, mas espera na margem
  let tx = P.x - Math.sin(P.face + 0.8) * 1.6,
    tz = P.z - Math.cos(P.face + 0.8) * 1.6;
  if (isDeep(tx, tz) || H(tx, tz) < WY - 0.2) {
    tx = TICO.x;
    tz = TICO.z;
  }
  const dx = tx - TICO.x,
    dz = tz - TICO.z,
    d = Math.hypot(dx, dz);
  if (d > 0.3) {
    const s = Math.min(Math.min(d * 3, 9) * dt, d);
    TICO.x += (dx / d) * s;
    TICO.z += (dz / d) * s;
    TICO.hop += dt * 12;
    tico.root.rotation.y = angLerp(tico.root.rotation.y, Math.atan2(dx, dz), 0.2);
  } else tico.root.rotation.y = angLerp(tico.root.rotation.y, Math.atan2(P.x - TICO.x, P.z - TICO.z), 0.05);
  if (d > 18) Object.assign(TICO, { x: P.x, z: P.z + 1 });
  TICO.y = lerp(TICO.y, col.groundAt(TICO.x, TICO.z, TICO.y + 0.5), 0.3);
  tico.root.position.set(TICO.x, TICO.y + (d > 0.3 ? Math.abs(Math.sin(TICO.hop)) * 0.35 : 0), TICO.z);
  animate(tico, dt, { walk: d > 0.3, speed: 2, wave: GUIDE.lvl >= 1 && d < 0.5 });

  const nearSol = started && !talking && Math.hypot(P.x - sol.root.position.x, P.z - sol.root.position.z) < 6;
  animate(sol, dt, { wave: talking?.id === 'sol' || nearSol });
  if (!cur()?.drivesPedrito) animate(ped, dt, { wave: talking?.id === 'pedrito', mode: talking?.id === 'pedrito' ? 'wow' : 'open' });
  day1?.update(dt, t);
  day2?.update(dt, t);
  for (const m of later) m.update(dt, t);
  if (where === 'vale') {
    for (const m of arcas) m.update(dt, t);
    vale.update(dt, t);
  }
  if (where === 'canaa') {
    for (const m of joses) m.update(dt, t);
    canaa.update(dt, t);
  }
  if (where === 'egito') egito.update(dt, t);
  if (day2) day2.away = !!later.find((m) => m.n === 5)?.active; // no Dia 5, a Capitã Marina espera na praia do recife
  daylight.update(dt, P.x, P.y, P.z, P.face);
  ambient.enabled = sound;
  ambient.update(P.x, P.z, orbit.yaw);

  uTime.value = t;
  FOCUS.x = P.x;
  FOCUS.z = P.z;
  camp.update(dt, t);
  const open = coinsOpen() && where === 'camp';
  coins.im.visible = open;
  for (const s of stumps) s.ring.visible = open && !s.used;
  if (open) coins.draw(t);
  fx.update(dt, t);
  critters(dt, t, P.x, P.z);
  if (mark.visible) {
    mark.scale.setScalar(lerp(mark.scale.x, 1, 0.15));
    mark.material.opacity = 0.6 + Math.sin(t * 6) * 0.3;
  }
  const obj = objective();
  // a luz e a trilha mostram o próximo objetivo (missão ou portal) desde o começo, sem esperar a ajuda por tempo
  const guideOn = !!obj && started && !paused() && dist(obj) > GUIDANCE.arrived;
  beacon.visible = guideOn;
  if (guideOn && obj) {
    beacon.position.set(obj.x, Math.max(H(obj.x, obj.z), WY) + 9, obj.z);
    beacon.material.opacity = 0.4 + Math.sin(t * 3) * 0.1;
  }
  trail.visible = guideOn && asked > 0; // a trilha até o holofote só com ajuda pedida
  if (trail.visible && obj) {
    const a = trail.geometry.attributes.position as THREE.BufferAttribute,
      ox = obj.x - P.x,
      oz = obj.z + 3 - P.z,
      L = Math.hypot(ox, oz) || 1,
      N = Math.max(1, Math.min(L, 22));
    for (let i = 0; i < a.count; i++) {
      const k = (i / a.count + t * 0.25) % 1,
        x = P.x + (ox / L) * k * N,
        z = P.z + (oz / L) * k * N;
      a.setXYZ(i, x, Math.max(H(x, z), WY) + 0.5 + Math.sin(k * 20 + t * 4) * 0.12, z);
    }
    a.needsUpdate = true;
  }
  // câmera debaixo d'água: névoa azul curta (vale a posição da câmera, que agora entra no lago)
  const under = orbit.underwater;
  fog.near = lerp(fog.near, under ? 1.5 : FOG.near, under ? 0.25 : 0.08);
  fog.far = lerp(fog.far, under ? 24 : FOG.far, under ? 0.25 : 0.08);
  fog.color.lerp(under ? UNDER_FOG : FOG_COLOR, under ? 0.25 : 0.08);
}

/* ---------- telas ---------- */
task.voice = () => sound;
tutorial.voice = () => sound;
task.onRight = () => music.sting('faisca');
hud.voice = () => sound;
let sound = SAVE.data.sound;
setSoundEnabled(sound);
music.setEnabled(SAVE.data.music);
$('bs').setAttribute('aria-pressed', String(sound));
$('bm').setAttribute('aria-pressed', String(SAVE.data.music));
/* botão Música: só a trilha (vozes e efeitos seguem o botão Som) */
$('bm').onclick = () => {
  const on = !SAVE.data.music;
  SAVE.update({ music: on });
  music.setEnabled(on);
  $('bm').setAttribute('aria-pressed', String(on));
  sfx('ui');
};
$('bs').onclick = () => {
  sound = !sound;
  setSoundEnabled(sound);
  SAVE.update({ sound });
  $('bs').setAttribute('aria-pressed', String(sound));
  if (sound) sfx('ui');
  else stopSpeaking();
};
if (!TOUCH) document.body.classList.add('keys'); // computador: some o botão do joystick e a opção na escolha do boneco
function setControls(on: boolean) {
  on = on && TOUCH;
  SAVE.update({ controls: on });
  for (const id of ['joy', 'A', 'B']) hud.show(id, on);
  document.body.classList.toggle('ctl', on); // o botão de ação e o balão sobem acima dos controles
  $('bc').setAttribute('aria-pressed', String(on));
}
$('bc').onclick = () => {
  const on = !SAVE.data.controls;
  setControls(on);
  sfx('ui');
  if (on) hud.say('A pula. A e depois B: pulo alto (andando, vira mergulho no ar). Segure B no pulo: marretada no chão!', 8000);
};
$('act').onclick = () => near && interact(near);
/* "?": rever o tutorial a qualquer momento (o jogo fica parado enquanto ele está aberto) */
$('bq').onclick = () => {
  if (!started || task.open || hud.paused) return;
  sfx('ui');
  input.clearMove();
  void tutorial.play(TOUCH).then(() => $('c').focus());
};
$('rotl').onclick = () => near?.rotate?.(-1);
$('rotr').onclick = () => near?.rotate?.(1);
/* ---------- abertura (docs/INTRO_SEQUENCE.md) ---------- */
let intro: Intro | null = null;
const introReady = loadIntro()
  .then((text) => {
    intro = new Intro(
      {
        scene,
        camera,
        camp,
        daylight,
        fx,
        assembly,
        music,
        player: () => player,
        tico,
        sol,
        ground: (x, z) => H(x, z),
        portraits: () => portraitMap,
        sound: () => sound,
        hidden: [coins.im],
      },
      text,
    );
  })
  .catch(() => {
    /* sem os textos da abertura, o jogo começa direto no acampamento */
  });
$<HTMLButtonElement>('rewatch').hidden = !SAVE.data.introSeen;

/** Escolha do boneco, apelido e, na primeira vez (ou quando pedida), a abertura. */
async function enter(forceIntro: boolean) {
  sfx('ui');
  music.play('festa'); // primeiro toque: a trilha pode começar
  $('title').classList.remove('show');
  const choice = await pickAvatar(avatar, SAVE.data.controls);
  avatar = choice.avatar;
  SAVE.update({ avatar });
  scene.remove(player.root);
  player = makeKid(AV[avatar]);
  scene.add(player.root);
  const girl = !!AV[avatar].skirt;
  const nick = await askNick(SAVE.data.nick, girl);
  SAVE.update({ nick });
  setControls(choice.controls);
  await introReady;
  if (intro && (forceIntro || !SAVE.data.introSeen)) {
    for (const id of ['joy', 'A', 'B']) hud.show(id, false);
    await intro.play(nick, girl);
    SAVE.update({ introSeen: true });
    $<HTMLButtonElement>('rewatch').hidden = false;
    setControls(choice.controls);
    void begin(true);
  } else void begin(false);
}

const controlsTip = () =>
  MOBILE
    ? 'Toque no chão para andar e arraste a tela para olhar em volta.'
    : 'Use as setas para andar e Espaço para pular. Arraste com o mouse para olhar em volta.';

/** Começa a jogar. Depois da abertura, vai direto para o Dia 1 (etapa 1: a lanterna). */
async function begin(fromIntro: boolean) {
  document.body.classList.add('on');
  hud.show('coins', coinsOpen());
  hud.show('top');
  started = true;
  input.enabled = true;
  orbit.yaw = 0;
  orbit.pitch = 0.5;
  orbit.snap(P.x, P.y, P.z);
  $('c').focus();
  hud.coins(coins.collected, coins.total);
  // tutorial dos botões e movimentos: uma vez, depois da abertura e antes do Dia 1 (botão "?" revê)
  if (!SAVE.data.tutorialSeen) {
    await tutorial.play(TOUCH);
    SAVE.update({ tutorialSeen: true });
    $('c').focus();
  }
  if (!fromIntro) {
    sfx('yay');
    hud.say(coinsOpen() ? `Oi! ${controlsTip()}` : `Oi! ${controlsTip()} Vamos ao portal dos sete dias?`, 8000);
    return;
  }
  void missionReady.then(() => {
    if (day1 && !day1.done) return day1.start(false);
    // Dia 1 já concluído: volta ao acampamento de dia, com o Globo aceso
    daylight.set(0, REDUCED_MOTION ? 0 : 1.2);
    camp.setGlobe(day1?.done ? 1 : 0);
    hud.say(`Bem-vindo de volta ao acampamento! ${controlsTip()}`, 7000);
  });
}
/* o primeiro toque libera o áudio (no iPhone, também com a chave no silencioso) */
$('go').onclick = () => {
  unlockAudio();
  primeSpeech();
  void enter(false);
};
$('rewatch').onclick = () => {
  unlockAudio();
  primeSpeech();
  void enter(true);
};

/** Cenário vivo durante a abertura (a câmera e os personagens ficam com a abertura). */
function tickWorld(dt: number, t: number) {
  uTime.value = t;
  FOCUS.x = P.x;
  FOCUS.z = P.z;
  camp.update(dt, t);
  fx.update(dt, t);
  critters(dt, t, camera.position.x, camera.position.z);
  fog.near = FOG.near;
  fog.far = FOG.far;
  fog.color.copy(FOG_COLOR);
  sun.position.set(camera.position.x - 27.5, 38, camera.position.z + 11);
  sun.target.position.set(camera.position.x, 0, camera.position.z - 12);
}

/* ---------- laço ---------- */
const timer = new THREE.Timer();
timer.connect(document);
const _v = new THREE.Vector3();
let fpsT = 0,
  fpsN = 0;
/** qualidade automática: abaixa a resolução se ficar abaixo de 40 quadros por segundo (também na abertura) */
function measure(raw: number) {
  if (!document.body.classList.contains('ready') || document.hidden) return; // a carga inicial não conta
  fpsT += raw;
  fpsN++;
  if (fpsT > 3) {
    if (fpsN / fpsT < 40) gfx.degrade();
    fpsT = fpsN = 0;
  }
}
renderer.setAnimationLoop(() => {
  timer.update();
  const raw = Math.min(Math.max(timer.getDelta(), 0), 0.25);
  const dt = Math.min(raw, 0.05);
  clock += dt;
  measure(raw);
  if (started) {
    // música de fundo do momento e volume (leitura/pergunta bem baixo, falas mais baixo)
    music.play(cueFor({ started, night: daylight.night > 0.5 }));
    const ctx = task.open ? 'reading' : hud.paused || cur()?.busy ? 'speech' : 'normal';
    if (ctx !== musicCtx) music.setContext((musicCtx = ctx));
  }
  if (intro?.active) {
    // a abertura segue o relógio real: num aparelho mais lento ela pula quadros, mas não fica em câmera lenta
    intro.update(Math.min(raw, 0.1));
    tickWorld(dt, clock);
    SEE.r.value = 0;
    renderer.render(scene, camera);
    return;
  }
  orbit.yaw += input.turn() * dt * 2;
  if (!started) {
    orbit.attract(dt);
    sun.position.set(-27.5, 38, 25);
    sun.target.position.set(0, 2, 4);
  } else {
    if (!paused()) step(dt);
    else if (near) {
      near = null;
      shownAction = null;
      hud.action(null);
      hud.show('rot', false);
    }
    // mergulhando, a câmera entra no lago junto (decisão de 23/11/2026)
    const diving = P.st === 'dive' && P.y < WY - 0.9;
    if (!cur()?.cameraOverride(dt)) orbit.follow(dt, P.x, P.y, P.z, col, diving);
    sun.position.set(orbit.tx - 27.5, orbit.ty + 36, orbit.tz + 21);
    sun.target.position.set(orbit.tx, orbit.ty, orbit.tz);
  }
  draw(dt, clock);
  if (started) {
    // furo de visão: o que estiver entre a câmera e o personagem fica vazado
    _v.set(P.x, P.y + 1.2, P.z);
    const depth = -_v.clone().applyMatrix4(camera.matrixWorldInverse).z;
    _v.project(camera);
    const W = renderer.domElement.width,
      Hh = renderer.domElement.height;
    SEE.p.value.set(((_v.x + 1) / 2) * W, ((_v.y + 1) / 2) * Hh);
    SEE.d.value = depth;
    SEE.r.value = Hh * 0.17;
  } else SEE.r.value = 0;
  renderer.render(scene, camera);
});
if (SAVE.data.controls) setControls(true);

/* Tela de carregamento: sai só depois que o acampamento já foi desenhado (dois quadros, com os shaders
   compilados) e a logo da Macro terminou de entrar girando. Assim o título nunca aparece sem o fundo. */
const SPLASH_MIN_MS = 5000; // tempo para a família ler os créditos
requestAnimationFrame(() =>
  requestAnimationFrame(() => setTimeout(() => document.body.classList.add('ready'), Math.max(0, SPLASH_MIN_MS - performance.now()))),
);

/* ---------- depuração: ?debug expõe o estado para testes ---------- */
if (import.meta.env?.DEV || new URLSearchParams(location.search).has('debug')) {
  Object.assign(window, {
    R: renderer,
    scene,
    camp,
    music,
    P,
    CAM: orbit,
    PORT: portals,
    vale,
    canaa,
    egito,
    travel,
    COINS: coins.list,
    STUMPS: stumps,
    GUIDE,
    INTER: inter.list,
    helpLevel,
    interact,
    task,
    tutorial,
    daylight,
    step,
    pressA,
    pressB,
    releaseB,
    /** anda até (x, z) como no toque na tela */
    walkTo: (x: number, z: number) => (target = { x, z }),
  });
  Object.defineProperty(window, 'mission', { get: () => cur() ?? day1 });
  Object.defineProperty(window, 'day2', { get: () => day2 });
  Object.defineProperty(window, 'days', { get: () => later });
  Object.defineProperty(window, 'intro', { get: () => intro });
  Object.defineProperty(window, 'arca', { get: () => arca });
  Object.defineProperty(window, 'arcas', { get: () => arcas });
  Object.defineProperty(window, 'joses', { get: () => joses });
  Object.defineProperty(window, 'where', { get: () => where });
}

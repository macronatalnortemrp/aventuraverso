import { clamp } from '../engine/math';
import { H, worldOut } from './terrain';

/** Caixa no chão: bloqueia por baixo do topo; dá para ficar em pé em cima. */
export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
  /** base de uma plataforma flutuante: quem está embaixo passa livre */
  bottom?: number;
  /** degrau de escada: quem está até STEP_UP abaixo do topo sobe andando, sem pular */
  step?: boolean;
}

/** Tronco de árvore, poste: bloqueio redondo. */
export interface Circle {
  x: number;
  z: number;
  r: number;
  top: number;
}

export interface Body {
  x: number;
  y: number;
  z: number;
}

/** degrau que o personagem sobe sem pular */
export const STEP_UP = 0.42;
/** degrau de escada: um pouco mais de folga, porque a altura do personagem chega ao degrau aos poucos */
export const STAIR_UP = 0.62;
export const BODY_RADIUS = 0.42;
/** altura do corpo (para passar por baixo de plataformas flutuantes) */
export const BODY_HEIGHT = 2.4;

export class Colliders {
  boxes: Box[] = [];
  circles: Circle[] = [];

  solid(x: number, z: number, w: number, d: number, top: number) {
    this.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top });
  }

  /** Tira caixas (plataformas que somem). */
  removeBoxes(list: Box[]) {
    this.boxes = this.boxes.filter((b) => !list.includes(b));
  }

  circle(x: number, z: number, r: number, top: number) {
    this.circles.push({ x, z, r, top });
  }

  /** Altura do chão em (x, z) para quem está na altura y: terreno ou topo de caixa alcançável. */
  groundAt(x: number, z: number, y: number) {
    let g = H(x, z);
    for (const c of this.boxes) {
      if (x > c.x0 - 0.15 && x < c.x1 + 0.15 && z > c.z0 - 0.15 && z < c.z1 + 0.15 && c.top <= y + (c.step ? STAIR_UP : STEP_UP) && c.top > g) g = c.top;
    }
    return g;
  }

  /** Empurra o corpo para fora de caixas e círculos mais altos que ele, e mantém dentro do acampamento. */
  pushOut(p: Body, r = BODY_RADIUS) {
    for (const c of this.boxes) {
      if (p.y >= c.top - 0.05) continue;
      if (c.step && p.y >= c.top - STAIR_UP) continue;
      if (c.bottom !== undefined && p.y + BODY_HEIGHT < c.bottom) continue;
      const nx = clamp(p.x, c.x0, c.x1),
        nz = clamp(p.z, c.z0, c.z1),
        dx = p.x - nx,
        dz = p.z - nz,
        d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-4) {
        p.x = nx + (dx / d) * r;
        p.z = nz + (dz / d) * r;
      } else {
        const px = Math.min(p.x - c.x0, c.x1 - p.x),
          pz = Math.min(p.z - c.z0, c.z1 - p.z);
        if (px < pz) p.x = p.x - c.x0 < c.x1 - p.x ? c.x0 - r : c.x1 + r;
        else p.z = p.z - c.z0 < c.z1 - p.z ? c.z0 - r : c.z1 + r;
      }
    }
    for (const c of this.circles) {
      if (p.y >= c.top) continue;
      const dx = p.x - c.x,
        dz = p.z - c.z,
        d = Math.hypot(dx, dz),
        m = c.r + r;
      if (d < m && d > 0) {
        p.x = c.x + (dx / d) * m;
        p.z = c.z + (dz / d) * m;
      }
    }
    // limite do mundo (acampamento + margem do Lago Grande): volta pelo gradiente da distância
    for (let k = 0; k < 2; k++) {
      const o = worldOut(p.x, p.z) + 1.2;
      if (o <= 0) break;
      const e = 0.05,
        gx = (worldOut(p.x + e, p.z) - worldOut(p.x - e, p.z)) / (2 * e),
        gz = (worldOut(p.x, p.z + e) - worldOut(p.x, p.z - e)) / (2 * e),
        gl = Math.hypot(gx, gz) || 1;
      p.x -= (gx / gl) * o;
      p.z -= (gz / gl) * o;
    }
  }

  /** Câmera não entra em caixas altas (tendas, plataformas). */
  minCameraY(x: number, z: number, y: number) {
    let m = y;
    const ground = H(x, z);
    for (const c of this.boxes) {
      if (c.bottom !== undefined && m < c.bottom - 0.3) continue; // por baixo de plataforma flutuante
      if (x > c.x0 - 0.4 && x < c.x1 + 0.4 && z > c.z0 - 0.4 && z < c.z1 + 0.4 && m < c.top + 0.6 && c.top - ground < 7) m = c.top + 0.6;
    }
    return m;
  }
}

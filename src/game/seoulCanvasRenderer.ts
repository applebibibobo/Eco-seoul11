import {
  CITY_BUILDINGS,
  EcoCityState,
  GameScreenState,
  LAKE_CENTER,
  PlantedTree,
  TREE_CATALOG,
  ToolMode,
  TrashItem,
  TreeSpecies,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  calculateEcoHealth,
  calculateWaterClarity,
  canPlantTreeAt,
  getShorelineY,
} from './ecoEngine';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

interface Ripple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 180;
const POPUP_POOL_SIZE = 24;
const RIPPLE_POOL_SIZE = 24;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, clamped));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, clamped));
  const bl = Math.round(lerp(a & 255, b & 255, clamped));
  return `rgb(${r}, ${g}, ${bl})`;
}

export class SeoulCanvasEffects {
  private particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 3,
    color: '#ffffff',
  }));
  private particleIdx = 0;

  private popups: FloatingPopup[] = Array.from({ length: POPUP_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -28,
    life: 0,
    maxLife: 1,
    text: '',
    color: '#fef08a',
  }));
  private popupIdx = 0;

  private ripples: Ripple[] = Array.from({ length: RIPPLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    radius: 4,
    maxRadius: 34,
    life: 0,
    maxLife: 0.6,
    color: 'rgba(186, 230, 253, 0.7)',
  }));
  private rippleIdx = 0;

  spawnBurst(x: number, y: number, color: string, count = 10): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleIdx];
      this.particleIdx = (this.particleIdx + 1) % PARTICLE_POOL_SIZE;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 28 + Math.random() * 64;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 22;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.35;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = color;
    }
  }

  spawnPopup(x: number, y: number, text: string, color = '#fde047'): void {
    const pop = this.popups[this.popupIdx];
    this.popupIdx = (this.popupIdx + 1) % POPUP_POOL_SIZE;
    pop.active = true;
    pop.x = x;
    pop.y = y - 10;
    pop.vy = -34;
    pop.life = 0;
    pop.maxLife = 1.05;
    pop.text = text;
    pop.color = color;
  }

  spawnRipple(x: number, y: number, color = 'rgba(186, 230, 253, 0.75)', maxRadius = 36): void {
    const r = this.ripples[this.rippleIdx];
    this.rippleIdx = (this.rippleIdx + 1) % RIPPLE_POOL_SIZE;
    r.active = true;
    r.x = x;
    r.y = y;
    r.radius = 6;
    r.maxRadius = maxRadius;
    r.life = 0;
    r.maxLife = 0.55;
    r.color = color;
  }

  update(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
    }

    for (let i = 0; i < POPUP_POOL_SIZE; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
    }

    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      const r = this.ripples[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        continue;
      }
      const prog = r.life / r.maxLife;
      r.radius = lerp(6, r.maxRadius, prog);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      const r = this.ripples[i];
      if (!r.active) continue;
      const alpha = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + 0.4 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < POPUP_POOL_SIZE; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      const alpha = 1 - Math.pow(pop.life / pop.maxLife, 1.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10, 16, 14, 0.9)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  state: EcoCityState;
  screenState: GameScreenState;
  toolMode: ToolMode;
  selectedSpecies: TreeSpecies;
  pointerWorld: { x: number; y: number } | null;
  effects: SeoulCanvasEffects;
}

const BURNED_STUMPS = [
  { x: 112, y: 262 },
  { x: 162, y: 348 },
  { x: 468, y: 274 },
  { x: 545, y: 332 },
  { x: 642, y: 286 },
  { x: 718, y: 355 },
  { x: 810, y: 268 },
  { x: 892, y: 342 },
  { x: 220, y: 374 },
];

export function getWorldTransform(canvasWidth: number, canvasHeight: number) {
  const scale = Math.max(canvasWidth / WORLD_WIDTH, canvasHeight / WORLD_HEIGHT);
  const offsetX = (canvasWidth - WORLD_WIDTH * scale) * 0.5;
  const offsetY = (canvasHeight - WORLD_HEIGHT * scale) * 0.5;
  return { scale, offsetX, offsetY };
}

export function screenToWorld(
  clientX: number,
  clientY: number,
  rect: DOMRect
): { x: number; y: number } {
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  const { scale, offsetX, offsetY } = getWorldTransform(rect.width, rect.height);
  return {
    x: (sx - offsetX) / scale,
    y: (sy - offsetY) / scale,
  };
}

function drawTrashSprite(
  ctx: CanvasRenderingContext2D,
  item: TrashItem,
  time: number,
  isHovered: boolean
): void {
  const bobY = Math.sin(time * 2.2 + item.bobPhase) * 2.5;
  const sway = item.rotation + Math.sin(time * 1.4 + item.bobPhase) * 0.08;

  ctx.save();
  ctx.translate(item.x, item.y + bobY);
  ctx.rotate(sway);

  if (isHovered) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Water ripple ring beneath floating trash
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 5, 13, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  switch (item.kind) {
    case 'plastic_bottle': {
      ctx.fillStyle = '#bae6fd';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-5, -9, 10, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3, -12, 6, 4);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-4.5, -2, 9, 4);
      break;
    }
    case 'plastic_bag': {
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.quadraticCurveTo(-11, -6, -4, -9);
      ctx.lineTo(-2, -4);
      ctx.lineTo(3, -4);
      ctx.lineTo(5, -9);
      ctx.quadraticCurveTo(11, -5, 9, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tire': {
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = '#030712';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'oil_drum': {
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-8, -11, 16, 21, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-7.5, -3, 15, 5);
      break;
    }
    case 'ghost_net': {
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11, -4);
      ctx.lineTo(10, 5);
      ctx.moveTo(-8, 6);
      ctx.lineTo(11, -5);
      ctx.moveTo(-4, -8);
      ctx.lineTo(4, 8);
      ctx.stroke();
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(-9, -4, 2.8, 0, Math.PI * 2);
      ctx.arc(9, 4, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ewaste': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-9, -7, 18, 13, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-5, -3, 6, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3, -3, 3, 5);
      break;
    }
  }

  ctx.restore();
}

function drawPlantedTree(
  ctx: CanvasRenderingContext2D,
  tree: PlantedTree,
  time: number,
  nowMs: number
): void {
  const ageSec = Math.max(0, (nowMs - tree.plantedAt) / 1000);
  // Elastic sprout curve for newly planted trees
  const growth =
    ageSec < 0.45
      ? Math.min(1.12, (ageSec / 0.45) * 1.12)
      : ageSec < 0.7
      ? lerp(1.12, 1.0, (ageSec - 0.45) / 0.25)
      : 1.0;

  const sway = Math.sin(time * 1.8 + tree.swayPhase) * 0.045;
  const spec = TREE_CATALOG[tree.species];

  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.scale(tree.scale * growth, tree.scale * growth);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(10, 20, 14, 0.26)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(sway);

  // Trunk
  ctx.fillStyle = '#5c3d28';
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-3.2, -16, 6.4, 18, 2);
  ctx.fill();
  ctx.stroke();

  if (tree.species === 'pine') {
    const layers = [
      { y: -12, w: 16, h: 16 },
      { y: -22, w: 13, h: 15 },
      { y: -31, w: 9.5, h: 13 },
    ];
    layers.forEach((layer, idx) => {
      ctx.fillStyle = idx === 2 ? spec.highlightColor : spec.canopyColor;
      ctx.strokeStyle = '#113a27';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, layer.y - layer.h);
      ctx.lineTo(-layer.w, layer.y);
      ctx.lineTo(layer.w, layer.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (tree.species === 'mangrove') {
    // Prop roots
    ctx.strokeStyle = '#4a301f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-8, 2);
    ctx.moveTo(2, -6);
    ctx.lineTo(8, 2);
    ctx.stroke();

    ctx.fillStyle = spec.canopyColor;
    ctx.strokeStyle = '#0d3b2f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-6, -20, 10, 0, Math.PI * 2);
    ctx.arc(6, -20, 10, 0, Math.PI * 2);
    ctx.arc(0, -27, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = spec.highlightColor;
    ctx.beginPath();
    ctx.arc(-2, -29, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Oak & Sakura rounded multi-cluster canopy
    ctx.fillStyle = spec.canopyColor;
    ctx.strokeStyle = tree.species === 'sakura' ? '#831843' : '#14532d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-8, -22, 10.5, 0, Math.PI * 2);
    ctx.arc(8, -22, 10.5, 0, Math.PI * 2);
    ctx.arc(0, -31, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = spec.highlightColor;
    ctx.beginPath();
    ctx.arc(-2, -33, 7, 0, Math.PI * 2);
    ctx.arc(5, -25, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderSeoulWorld(params: RenderFrameParams): void {
  const {
    ctx,
    width,
    height,
    time,
    state,
    screenState,
    toolMode,
    selectedSpecies,
    pointerWorld,
    effects,
  } = params;

  const ecoHealth = calculateEcoHealth(state);
  const healthT = ecoHealth / 100;
  const waterT = calculateWaterClarity(state.trash.length) / 100;
  const nowMs = Date.now();

  ctx.clearRect(0, 0, width, height);

  const { scale, offsetX, offsetY } = getWorldTransform(width, height);
  const titlePanX = screenState === 'title' ? Math.sin(time * 0.25) * 14 : 0;
  const titlePanY = screenState === 'title' ? Math.cos(time * 0.2) * 6 : 0;

  ctx.save();
  ctx.translate(offsetX + titlePanX * scale, offsetY + titlePanY * scale);
  ctx.scale(scale, scale);

  // 1. Sky Gradient (Scorched charcoal haze -> Bright crisp Seoul sky)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 210);
  skyGrad.addColorStop(0, lerpColor('#1d1716', '#0284c7', healthT));
  skyGrad.addColorStop(0.6, lerpColor('#3f2d26', '#38bdf8', healthT));
  skyGrad.addColorStop(1, lerpColor('#634739', '#bae6fd', healthT));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-40, -40, WORLD_WIDTH + 80, 260);

  // Sun / Smog Sun
  const sunX = 820;
  const sunY = lerp(88, 62, healthT);
  const sunColor = lerpColor('#ea580c', '#fef08a', healthT);
  ctx.save();
  ctx.globalAlpha = lerp(0.35, 0.85, healthT);
  ctx.fillStyle = sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, lerp(28, 34, healthT), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clouds (appear as air clears)
  if (healthT > 0.2) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, (healthT - 0.2) * 1.1);
    ctx.fillStyle = '#f8fafc';
    for (let c = 0; c < 4; c++) {
      const cx = ((c * 270 + time * 10) % (WORLD_WIDTH + 160)) - 80;
      const cy = 44 + (c % 2) * 28;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 5, 22, 0, Math.PI * 2);
      ctx.arc(cx + 38, cy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Distant Seoul 11 Mountain Ridge
  ctx.fillStyle = lerpColor('#261d1a', '#1e4d3b', healthT);
  ctx.beginPath();
  ctx.moveTo(-40, 200);
  ctx.lineTo(120, 128);
  ctx.lineTo(290, 166);
  ctx.lineTo(480, 108);
  ctx.lineTo(680, 158);
  ctx.lineTo(860, 118);
  ctx.lineTo(WORLD_WIDTH + 40, 178);
  ctx.lineTo(WORLD_WIDTH + 40, 220);
  ctx.lineTo(-40, 220);
  ctx.closePath();
  ctx.fill();

  // 3. Seoul 11 City Skyline
  CITY_BUILDINGS.forEach((b, idx) => {
    const bodyColor = lerpColor('#2a2321', idx % 2 === 0 ? '#334155' : '#475569', healthT);
    const roofColor = lerpColor('#1c1715', '#64748b', healthT);
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = roofColor;
    ctx.fillRect(b.x - 2, b.y - 5, b.w + 4, 6);

    if (b.hasTowerSpire) {
      // Iconic Seoul 11 Observation Tower
      ctx.fillStyle = lerpColor('#3f2f28', '#94a3b8', healthT);
      ctx.fillRect(b.x + b.w / 2 - 4, b.y - 42, 8, 38);
      ctx.fillStyle = lerpColor('#523a28', '#e2e8f0', healthT);
      ctx.beginPath();
      ctx.roundRect(b.x + b.w / 2 - 16, b.y - 52, 32, 12, 4);
      ctx.fill();
      ctx.strokeRect(b.x + b.w / 2 - 16, b.y - 52, 32, 12);
      ctx.fillStyle = lerpColor('#ef4444', '#10b981', healthT);
      ctx.fillRect(b.x + b.w / 2 - 1.5, b.y - 72, 3, 20);
    }

    // Windows
    const cols = Math.max(2, Math.floor(b.w / 18));
    for (let r = 0; r < b.floors; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = b.x + 8 + c * 15;
        const wy = b.y + 10 + r * 12;
        const lit = (r + c + idx) % 3 !== 0;
        ctx.fillStyle = lit
          ? lerpColor('#574438', '#fde68a', healthT)
          : lerpColor('#181412', '#1e293b', healthT);
        ctx.fillRect(wx, wy, 8, 6);
      }
    }

    // Smoke plumes rising from burned buildings when health < 65%
    if (healthT < 0.65 && idx % 3 === 1) {
      ctx.save();
      ctx.globalAlpha = (0.65 - healthT) * 0.48;
      ctx.fillStyle = '#57534e';
      for (let s = 0; s < 3; s++) {
        const lift = ((time * 18 + s * 18 + idx * 9) % 52);
        const sx = b.x + b.w * 0.5 + Math.sin(time + s + idx) * 6;
        const sy = b.y - 8 - lift;
        ctx.beginPath();
        ctx.arc(sx, sy, 7 + lift * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  });

  // 4. City Land / Burned Parkland Surface
  const landGrad = ctx.createLinearGradient(0, 188, 0, 450);
  landGrad.addColorStop(0, lerpColor('#2d2520', '#4d7c43', healthT));
  landGrad.addColorStop(1, lerpColor('#3c3029', '#65a34e', healthT));
  ctx.fillStyle = landGrad;
  ctx.fillRect(-40, 188, WORLD_WIDTH + 80, 275);

  // Subtle paved promenade along the skyline
  ctx.fillStyle = lerpColor('#3a322d', '#cbd5e1', healthT);
  ctx.fillRect(-40, 194, WORLD_WIDTH + 80, 14);

  // Individual lush grass halos beneath every planted tree (fast layered alpha ellipses)
  ctx.save();
  for (let i = 0; i < state.trees.length; i++) {
    const tree = state.trees[i];
    ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
    ctx.beginPath();
    ctx.ellipse(tree.x, tree.y + 2, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
    ctx.beginPath();
    ctx.ellipse(tree.x, tree.y + 1, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Burned ground ash patches & stumps (fade out as city recovers)
  if (healthT < 0.9) {
    ctx.save();
    ctx.globalAlpha = 1 - healthT * 0.95;
    BURNED_STUMPS.forEach((stump) => {
      // Soot patch
      ctx.fillStyle = 'rgba(20, 16, 14, 0.45)';
      ctx.beginPath();
      ctx.ellipse(stump.x, stump.y + 3, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Charred stump
      ctx.fillStyle = '#29201b';
      ctx.fillRect(stump.x - 4, stump.y - 7, 8, 10);
      ctx.fillStyle = '#44352c';
      ctx.beginPath();
      ctx.ellipse(stump.x, stump.y - 7, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // 5. Danau Pusat (Central Lake) & Connecting Canal
  const waterDeep = lerpColor('#3c3b28', '#0284c7', waterT);
  const waterRim = lerpColor('#524a38', '#7dd3fc', waterT);

  // Canal connecting lake to ocean
  ctx.save();
  ctx.fillStyle = waterDeep;
  ctx.strokeStyle = waterRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(336, 310);
  ctx.quadraticCurveTo(342, 375, 334, 434);
  ctx.lineTo(378, 434);
  ctx.quadraticCurveTo(384, 375, 376, 310);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Central Lake
  ctx.save();
  ctx.fillStyle = waterDeep;
  ctx.strokeStyle = waterRim;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx, LAKE_CENTER.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gentle lake shimmer
  ctx.strokeStyle = waterT > 0.5 ? 'rgba(224, 242, 254, 0.35)' : 'rgba(163, 163, 128, 0.25)';
  ctx.lineWidth = 1.5;
  for (let w = 0; w < 3; w++) {
    const wy = LAKE_CENTER.y - 16 + w * 16;
    const wx = LAKE_CENTER.x - 45 + Math.sin(time + w) * 10;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 65, wy);
    ctx.stroke();
  }
  ctx.restore();

  // 6. South Ocean (Teluk Seoul 11)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, getShorelineY(-40));
  for (let x = 0; x <= WORLD_WIDTH + 40; x += 24) {
    ctx.lineTo(x, getShorelineY(x));
  }
  ctx.lineTo(WORLD_WIDTH + 40, WORLD_HEIGHT + 40);
  ctx.lineTo(-40, WORLD_HEIGHT + 40);
  ctx.closePath();

  const oceanGrad = ctx.createLinearGradient(0, 420, 0, WORLD_HEIGHT);
  oceanGrad.addColorStop(0, lerpColor('#4a4933', '#0ea5e9', waterT));
  oceanGrad.addColorStop(1, lerpColor('#26281c', '#0369a1', waterT));
  ctx.fillStyle = oceanGrad;
  ctx.fill();

  // Sandy/charred shoreline foam strip
  ctx.strokeStyle = lerpColor('#6b5e4c', '#e0f2fe', waterT);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-40, getShorelineY(-40));
  for (let x = 0; x <= WORLD_WIDTH + 40; x += 24) {
    ctx.lineTo(x, getShorelineY(x));
  }
  ctx.stroke();

  // Animated ocean wave crests
  ctx.strokeStyle = waterT > 0.5 ? 'rgba(224, 242, 254, 0.32)' : 'rgba(168, 162, 130, 0.2)';
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 4; row++) {
    const baseY = 468 + row * 38;
    for (let col = 0; col < 5; col++) {
      const wx = ((col * 230 + time * (16 + row * 4) + row * 40) % (WORLD_WIDTH + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(wx, baseY);
      ctx.quadraticCurveTo(wx + 24, baseY - 4, wx + 48, baseY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 7. Floating Trash Items (sorted by Y for depth)
  let hoveredTrashId: string | null = null;
  if (screenState === 'playing' && toolMode === 'clean' && pointerWorld) {
    let bestDist = 32;
    for (const item of state.trash) {
      const d = Math.hypot(item.x - pointerWorld.x, item.y - pointerWorld.y);
      if (d <= bestDist) {
        bestDist = d;
        hoveredTrashId = item.id;
      }
    }
  }

  const sortedTrash = [...state.trash].sort((a, b) => a.y - b.y);
  for (const item of sortedTrash) {
    drawTrashSprite(ctx, item, time, item.id === hoveredTrashId);
  }

  // 8. Planted Trees (sorted by Y for natural depth overlap)
  const sortedTrees = [...state.trees].sort((a, b) => a.y - b.y);
  for (const tree of sortedTrees) {
    drawPlantedTree(ctx, tree, time, nowMs);
  }

  // 9. Ambient Life (Ash embers when scorched; Birds/Butterflies when healing!)
  if (healthT < 0.5) {
    ctx.save();
    ctx.fillStyle = '#fb923c';
    ctx.globalAlpha = (0.5 - healthT) * 0.9;
    for (let e = 0; e < 14; e++) {
      const ex = (e * 83 + time * 14) % WORLD_WIDTH;
      const ey = WORLD_HEIGHT - ((time * 28 + e * 59) % WORLD_HEIGHT);
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (healthT > 0.35) {
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    const birdCount = Math.floor(healthT * 6);
    for (let b = 0; b < birdCount; b++) {
      const bx = ((time * 36 + b * 170) % (WORLD_WIDTH + 80)) - 40;
      const by = 68 + Math.sin(time * 2 + b) * 14 + (b % 3) * 22;
      const wing = Math.sin(time * 9 + b) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + wing);
      ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10. Tool Placement Preview in Playing Mode
  if (screenState === 'playing' && pointerWorld) {
    if (toolMode === 'plant') {
      const valid = canPlantTreeAt(pointerWorld.x, pointerWorld.y, state.trees);
      const justPlantedHere = state.trees.some(
        (t) => nowMs - t.plantedAt < 700 && Math.hypot(t.x - pointerWorld.x, t.y - pointerWorld.y) < 24
      );
      if (!justPlantedHere) {
        ctx.save();
        ctx.translate(pointerWorld.x, pointerWorld.y);
        ctx.strokeStyle = valid.ok ? '#4ade80' : 'rgba(248, 113, 113, 0.55)';
        ctx.fillStyle = valid.ok ? 'rgba(74, 222, 128, 0.18)' : 'rgba(248, 113, 113, 0.10)';
        ctx.lineWidth = valid.ok ? 2 : 1.5;
        if (!valid.ok) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (valid.ok) {
          ctx.globalAlpha = 0.7;
          ctx.fillStyle = TREE_CATALOG[selectedSpecies].canopyColor;
          ctx.beginPath();
          ctx.arc(0, -22, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (toolMode === 'clean') {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pointerWorld.x, pointerWorld.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 11. Pooled Particle, Ripple & Floating Coin Popups
  effects.render(ctx);

  ctx.restore();
}

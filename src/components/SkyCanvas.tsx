import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { Wish } from '../types';

const MILKY_WAY_SRC = '/src/assets/images/milky_way_backdrop_1798693139047.jpg';
const CLOUDS_SRC = '/src/assets/images/midnight_clouds_layer_1798693140484.jpg';

export interface SkyCanvasHandle {
  focusOn: (x: number, y: number, zoom?: number) => void;
  resetView: () => void;
  triggerFireworkBurst: () => void;
}

export interface LaunchAnimationPayload {
  wishId: string;
  targetX: number;
  targetY: number;
  starColor: string;
  startedAt: number;
}

interface SkyCanvasProps {
  wishes: Wish[];
  myWishIds: string[];
  selectedWishId: string | null;
  celebrationActive: boolean;
  launchPayload: LaunchAnimationPayload | null;
  onLaunchComplete?: (wishId: string) => void;
  onSelectWish: (wish: Wish) => void;
  interactive: boolean;
  anonymousLabel: string;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
  speed: number;
  depth: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

interface FireworkShell {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
  exploded: boolean;
}

interface LaunchParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  color: string;
}

const STAR_TINTS = ['#F7F3E8', '#E7EEFF', '#FFEBD0', '#D7E5FF', '#FFF6E8', '#E8E3FF'];
const FIREWORK_PALETTE = ['#F4C97A', '#F7F3E8', '#A7D8FF', '#F2B5C7', '#CBB5F7'];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const SkyCanvas = forwardRef<SkyCanvasHandle, SkyCanvasProps>(function SkyCanvas(
  {
    wishes,
    myWishIds,
    selectedWishId,
    celebrationActive,
    launchPayload,
    onLaunchComplete,
    onSelectWish,
    interactive,
    anonymousLabel,
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wishesRef = useRef<Wish[]>(wishes);
  const myWishSetRef = useRef<Set<string>>(new Set(myWishIds));
  const selectedIdRef = useRef<string | null>(selectedWishId);
  const celebrationRef = useRef<boolean>(celebrationActive);
  const launchRef = useRef<LaunchAnimationPayload | null>(launchPayload);
  const launchCompletedIdRef = useRef<string | null>(null);
  const onLaunchCompleteRef = useRef(onLaunchComplete);
  const onSelectWishRef = useRef(onSelectWish);
  const interactiveRef = useRef(interactive);
  const anonymousLabelRef = useRef(anonymousLabel);

  wishesRef.current = wishes;
  myWishSetRef.current = new Set(myWishIds);
  selectedIdRef.current = selectedWishId;
  celebrationRef.current = celebrationActive;
  if (launchPayload && launchPayload.wishId !== launchCompletedIdRef.current) {
    launchRef.current = launchPayload;
  } else if (!launchPayload) {
    launchRef.current = null;
  }
  onLaunchCompleteRef.current = onLaunchComplete;
  onSelectWishRef.current = onSelectWish;
  interactiveRef.current = interactive;
  anonymousLabelRef.current = anonymousLabel;

  const cameraRef = useRef({
    x: 0,
    y: 0,
    zoom: 0.92,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.92,
    vx: 0,
    vy: 0,
  });

  const hoveredWishIdRef = useRef<string | null>(null);
  const shellsRef = useRef<FireworkShell[]>([]);
  const fwParticlesRef = useRef<FireworkParticle[]>([]);
  const launchParticlesRef = useRef<LaunchParticle[]>([]);

  const spawnFireworkShell = (width: number, height: number) => {
    const color = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    const x = width * (0.14 + Math.random() * 0.72);
    const targetY = height * (0.14 + Math.random() * 0.36);
    shellsRef.current.push({
      x,
      y: height + 20,
      vy: -(5.4 + Math.random() * 2.2),
      targetY,
      color,
      exploded: false,
    });
  };

  useImperativeHandle(ref, () => ({
    focusOn(x: number, y: number, zoom = 1.38) {
      const cam = cameraRef.current;
      cam.vx = 0;
      cam.vy = 0;
      cam.targetX = Math.max(-1900, Math.min(1900, x));
      cam.targetY = Math.max(-1050, Math.min(1050, y));
      cam.targetZoom = Math.max(0.5, Math.min(2.6, zoom));
    },
    resetView() {
      const cam = cameraRef.current;
      cam.vx = 0;
      cam.vy = 0;
      cam.targetX = 0;
      cam.targetY = 0;
      cam.targetZoom = window.innerWidth < 768 ? 0.65 : 0.92;
    },
    triggerFireworkBurst() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      for (let i = 0; i < 4; i++) {
        setTimeout(() => spawnFireworkShell(w, h), i * 260);
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const isLowEnd = cores <= 4 || window.innerWidth < 768;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.5 : 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.5 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    if (width < 768) {
      cameraRef.current.zoom = 0.65;
      cameraRef.current.targetZoom = 0.65;
    }

    // Load cosmic artwork layers with graceful fallback
    const milkyWayImg = new Image();
    let milkyWayReady = false;
    milkyWayImg.onload = () => {
      milkyWayReady = true;
    };
    milkyWayImg.src = MILKY_WAY_SRC;

    const cloudsImg = new Image();
    let cloudsReady = false;
    cloudsImg.onload = () => {
      cloudsReady = true;
    };
    cloudsImg.src = CLOUDS_SRC;

    // Adaptive procedural background starfield
    const bgStarCount = prefersReducedMotion
      ? 500
      : isLowEnd
        ? Math.min(950, Math.round((width * height) / 900))
        : Math.min(2000, Math.round((width * height) / 720));

    const bgStars: BgStar[] = [];
    for (let i = 0; i < bgStarCount; i++) {
      const depthRoll = Math.random();
      const depth = depthRoll < 0.62 ? 0.14 : depthRoll < 0.88 ? 0.28 : 0.45;
      bgStars.push({
        x: (Math.random() - 0.5) * 4400,
        y: (Math.random() - 0.5) * 2600,
        r: depth > 0.35 ? 0.9 + Math.random() * 1.1 : 0.45 + Math.random() * 0.85,
        alpha: 0.22 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 1.1,
        depth,
        color: STAR_TINTS[i % STAR_TINTS.length],
      });
    }

    const shootingStars: ShootingStar[] = [];
    let nextShootingAt = performance.now() + 3500 + Math.random() * 4500;
    let nextFireworkAt = performance.now() + 900;

    // Pointer / touch camera controls
    const activePointers = new Map<number, { x: number; y: number }>();
    let isDragging = false;
    let dragDistance = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastPinchDist = 0;

    const screenToWorld = (sx: number, sy: number) => {
      const cam = cameraRef.current;
      return {
        x: (sx - width / 2) / cam.zoom + cam.x,
        y: (sy - height / 2) / cam.zoom + cam.y,
      };
    };

    const worldToScreen = (wx: number, wy: number) => {
      const cam = cameraRef.current;
      return {
        x: (wx - cam.x) * cam.zoom + width / 2,
        y: (wy - cam.y) * cam.zoom + height / 2,
      };
    };

    const findWishAt = (sx: number, sy: number): Wish | null => {
      const list = wishesRef.current;
      let best: Wish | null = null;
      let bestDist = width < 768 ? 30 : 22;

      for (let i = 0; i < list.length; i++) {
        const w = list[i];
        const pos = worldToScreen(w.x, w.y);
        if (pos.x < -40 || pos.x > width + 40 || pos.y < -40 || pos.y > height + 40) {
          continue;
        }
        const d = Math.hypot(pos.x - sx, pos.y - sy);
        if (d < bestDist) {
          bestDist = d;
          best = w;
        }
      }
      return best;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactiveRef.current) return;
      canvas.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        isDragging = true;
        dragDistance = 0;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        cameraRef.current.vx = 0;
        cameraRef.current.vy = 0;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactiveRef.current) return;
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const factor = dist / lastPinchDist;
          const cam = cameraRef.current;
          cam.targetZoom = Math.max(0.5, Math.min(2.6, cam.targetZoom * factor));
        }
        lastPinchDist = dist;
        dragDistance = 999;
        return;
      }

      if (isDragging && activePointers.size === 1) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        dragDistance += Math.hypot(dx, dy);
        lastDragX = e.clientX;
        lastDragY = e.clientY;

        const cam = cameraRef.current;
        cam.targetX = Math.max(-1950, Math.min(1950, cam.targetX - dx / cam.zoom));
        cam.targetY = Math.max(-1080, Math.min(1080, cam.targetY - dy / cam.zoom));
        cam.vx = (-dx / cam.zoom) * 0.45;
        cam.vy = (-dy / cam.zoom) * 0.45;
      } else if (e.pointerType === 'mouse') {
        const hit = findWishAt(e.clientX, e.clientY);
        hoveredWishIdRef.current = hit ? hit.id : null;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = isDragging && activePointers.size === 1;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = 0;
      }
      if (activePointers.size === 0) {
        isDragging = false;
      }

      if (interactiveRef.current && wasDragging && dragDistance < 8) {
        const hit = findWishAt(e.clientX, e.clientY);
        if (hit) {
          onSelectWishRef.current(hit);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!interactiveRef.current) return;
      e.preventDefault();
      const cam = cameraRef.current;
      const before = screenToWorld(e.clientX, e.clientY);
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      const nextZoom = Math.max(0.5, Math.min(2.6, cam.targetZoom * factor));
      cam.targetZoom = nextZoom;

      // Zoom gently toward cursor
      const afterX = (e.clientX - width / 2) / nextZoom + cam.targetX;
      const afterY = (e.clientY - height / 2) / nextZoom + cam.targetY;
      cam.targetX = Math.max(-1950, Math.min(1950, cam.targetX + (before.x - afterX) * 0.35));
      cam.targetY = Math.max(-1080, Math.min(1080, cam.targetY + (before.y - afterY) * 0.35));
    };

    window.addEventListener('resize', resize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const cam = cameraRef.current;
      // Gentle inertia damping when not dragging
      if (!isDragging && activePointers.size === 0) {
        if (Math.abs(cam.vx) > 0.05 || Math.abs(cam.vy) > 0.05) {
          cam.targetX = Math.max(-1950, Math.min(1950, cam.targetX + cam.vx));
          cam.targetY = Math.max(-1080, Math.min(1080, cam.targetY + cam.vy));
          cam.vx *= 0.9;
          cam.vy *= 0.9;
        }
      }

      // Very gentle ambient sky drift on hero landing before exploring
      const idleX = !interactiveRef.current && !prefersReducedMotion ? Math.sin(t * 0.08) * 38 : 0;
      const idleY = !interactiveRef.current && !prefersReducedMotion ? Math.cos(t * 0.06) * 20 : 0;

      const lerpFactor = prefersReducedMotion ? 1 : 0.085;
      cam.x += (cam.targetX + idleX - cam.x) * lerpFactor;
      cam.y += (cam.targetY + idleY - cam.y) * lerpFactor;
      cam.zoom += (cam.targetZoom - cam.zoom) * lerpFactor;

      // 1. Deep midnight sky base gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#03050C');
      bgGrad.addColorStop(0.48, '#060A18');
      bgGrad.addColorStop(1, '#0B0F23');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric indigo-violet warmth in the zenith center
      const nebulaGlow = ctx.createRadialGradient(
        width * 0.52 - cam.x * 0.05,
        height * 0.44 - cam.y * 0.05,
        40,
        width * 0.52 - cam.x * 0.05,
        height * 0.44 - cam.y * 0.05,
        Math.max(width, height) * 0.72,
      );
      nebulaGlow.addColorStop(0, celebrationRef.current ? 'rgba(64, 52, 98, 0.34)' : 'rgba(40, 38, 86, 0.24)');
      nebulaGlow.addColorStop(0.55, 'rgba(18, 24, 54, 0.14)');
      nebulaGlow.addColorStop(1, 'rgba(4, 6, 14, 0)');
      ctx.fillStyle = nebulaGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Milky Way backdrop texture (subtle parallax)
      if (milkyWayReady) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = celebrationRef.current ? 0.62 : 0.46;
        const scale = Math.max((width * 1.35) / milkyWayImg.width, (height * 1.35) / milkyWayImg.height);
        const dw = milkyWayImg.width * scale;
        const dh = milkyWayImg.height * scale;
        const dx = (width - dw) / 2 - cam.x * 0.08;
        const dy = (height - dh) / 2 - cam.y * 0.08;
        ctx.drawImage(milkyWayImg, dx, dy, dw, dh);
        ctx.restore();
      }

      // 3. Multi-depth twinkling procedural background stars
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const px = (s.x - cam.x * s.depth) * (0.78 + cam.zoom * 0.22) + width / 2;
        const py = (s.y - cam.y * s.depth) * (0.78 + cam.zoom * 0.22) + height / 2;
        if (px < -10 || px > width + 10 || py < -10 || py > height + 10) continue;

        const twinkle = prefersReducedMotion
          ? 1
          : 0.72 + Math.sin(t * s.speed + s.phase) * 0.28;
        const celebBoost = celebrationRef.current ? 1.25 : 1;
        const alpha = Math.min(1, s.alpha * twinkle * celebBoost);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(px, py, s.r * (0.85 + Math.min(cam.zoom, 1.4) * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Slowly drifting nocturnal clouds layer
      if (cloudsReady) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const drift = prefersReducedMotion ? 0 : (t * 8) % width;
        const scale = Math.max((width * 1.4) / cloudsImg.width, (height * 0.9) / cloudsImg.height);
        const cw = cloudsImg.width * scale;
        const ch = cloudsImg.height * scale;
        const baseY = height - ch * 0.72 - cam.y * 0.06;

        ctx.globalAlpha = 0.24;
        ctx.drawImage(cloudsImg, -drift * 0.35 - cam.x * 0.06, baseY, cw, ch);
        ctx.globalAlpha = 0.16;
        ctx.drawImage(cloudsImg, width - drift * 0.35 - cam.x * 0.06, baseY - 22, cw, ch);
        ctx.restore();
      }

      // 5. Occasional shooting stars
      if (!prefersReducedMotion && now > nextShootingAt) {
        const startX = Math.random() * width * 0.75;
        const startY = Math.random() * height * 0.38;
        const angle = 0.42 + Math.random() * 0.25;
        const speed = 560 + Math.random() * 280;
        shootingStars.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          length: 90 + Math.random() * 90,
        });
        nextShootingAt = now + 5200 + Math.random() * 6800;
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.life += dt;
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        const progress = ss.life / ss.maxLife;
        if (progress >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const fade = Math.sin(progress * Math.PI);
        const mag = Math.hypot(ss.vx, ss.vy);
        const tailX = ss.x - (ss.vx / mag) * ss.length;
        const tailY = ss.y - (ss.vy / mag) * ss.length;

        const grad = ctx.createLinearGradient(ss.x, ss.y, tailX, tailY);
        grad.addColorStop(0, `rgba(247, 243, 232, ${fade * 0.85})`);
        grad.addColorStop(0.28, `rgba(195, 220, 255, ${fade * 0.35})`);
        grad.addColorStop(1, 'rgba(195, 220, 255, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 252, 242, ${fade})`;
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Real interactive database wish stars
      const wishList = wishesRef.current;
      const mySet = myWishSetRef.current;
      const selectedId = selectedIdRef.current;
      const hoveredId = hoveredWishIdRef.current;
      const launching = launchRef.current;

      for (let i = 0; i < wishList.length; i++) {
        const wish = wishList[i];
        if (launching && wish.id === launching.wishId) continue;

        const pos = worldToScreen(wish.x, wish.y);
        if (pos.x < -70 || pos.x > width + 70 || pos.y < -70 || pos.y > height + 70) {
          continue;
        }

        const isMine = mySet.has(wish.id);
        const isSelected = wish.id === selectedId;
        const isHovered = wish.id === hoveredId;

        const phase = (wish.x * 0.017 + wish.y * 0.013) % (Math.PI * 2);
        const twinkle = prefersReducedMotion ? 1 : 0.86 + Math.sin(t * 1.9 + phase) * 0.14;
        const reactionBoost = Math.min(0.65, wish.reactionCount * 0.04);
        const celebBoost = celebrationRef.current ? 1.28 : 1;
        const coreSize =
          (2.4 + wish.brightness * 1.6 + reactionBoost * 2.2) *
          Math.pow(cam.zoom, 0.35) *
          (isSelected || isHovered ? 1.28 : 1);
        const glowRadius = coreSize * (6.2 + reactionBoost * 3) * celebBoost;

        // Soft multi-stop radial bloom
        const bloom = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, glowRadius);
        bloom.addColorStop(0, hexToRgba('#FFFFFF', Math.min(1, 0.92 * twinkle)));
        bloom.addColorStop(0.18, hexToRgba(wish.starColor, Math.min(1, 0.72 * twinkle)));
        bloom.addColorStop(0.45, hexToRgba(wish.starColor, Math.min(1, 0.2 * twinkle * celebBoost)));
        bloom.addColorStop(1, hexToRgba(wish.starColor, 0));

        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Delicate 4-point diffraction spikes for radiant / selected / mine / popular stars
        if (wish.reactionCount >= 2 || isSelected || isHovered || isMine || wish.brightness > 1.08) {
          const spikeLen = coreSize * (isSelected || isHovered ? 4.8 : 3.2);
          ctx.strokeStyle = hexToRgba(wish.starColor, Math.min(0.75, 0.42 * twinkle));
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(pos.x - spikeLen, pos.y);
          ctx.lineTo(pos.x + spikeLen, pos.y);
          ctx.moveTo(pos.x, pos.y - spikeLen);
          ctx.lineTo(pos.x, pos.y + spikeLen);
          ctx.stroke();
        }

        // Crisp luminous core
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, Math.max(1.4, coreSize * 0.62), 0, Math.PI * 2);
        ctx.fill();

        // Subtle locator ring for user's own stars or selected/hovered star
        if (isSelected || isHovered || isMine) {
          const ringRadius =
            coreSize * 3.4 + (prefersReducedMotion ? 0 : Math.sin(t * 2.4) * 1.6);
          ctx.strokeStyle = isSelected
            ? hexToRgba(wish.starColor, 0.85)
            : isMine
              ? hexToRgba('#F4C97A', 0.48)
              : hexToRgba(wish.starColor, 0.55);
          ctx.lineWidth = isSelected ? 1.25 : 0.9;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Subtle hover tooltip drawn on canvas (no extra DOM nodes)
        if (isHovered && interactiveRef.current) {
          const author = wish.isAnonymous || !wish.displayName ? anonymousLabelRef.current : wish.displayName;
          const preview =
            wish.message.length > 42 ? `${wish.message.slice(0, 42).trim()}…` : wish.message;
          const label = wish.country ? `${author} · ${wish.country}` : author;

          ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
          const w1 = ctx.measureText(label).width;
          ctx.font = 'italic 13px "Cormorant Garamond", Georgia, serif';
          const w2 = ctx.measureText(`“${preview}”`).width;
          const boxW = Math.min(280, Math.max(w1, w2) + 28);
          const boxH = 48;
          const bx = Math.max(12, Math.min(width - boxW - 12, pos.x - boxW / 2));
          const by = pos.y - boxH - 18 < 12 ? pos.y + 20 : pos.y - boxH - 18;

          ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
          ctx.strokeStyle = 'rgba(244, 241, 234, 0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 10);
          ctx.fill();
          ctx.stroke();

          ctx.textBaseline = 'top';
          ctx.fillStyle = wish.starColor;
          ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillText(label, bx + 14, by + 9, boxW - 28);

          ctx.fillStyle = 'rgba(244, 241, 234, 0.9)';
          ctx.font = 'italic 13px "Cormorant Garamond", Georgia, serif';
          ctx.fillText(`“${preview}”`, bx + 14, by + 26, boxW - 28);
        }
      }

      // 7. Wish Launch Animation (floating glowing letter -> star)
      if (launching) {
        const elapsed = (now - launching.startedAt) / 1000;
        const duration = prefersReducedMotion ? 0.45 : 2.35;
        const rawP = Math.min(1, elapsed / duration);
        // Smooth easeOutCubic
        const p = 1 - Math.pow(1 - rawP, 3);

        const targetScreen = worldToScreen(launching.targetX, launching.targetY);
        const startX = width * 0.5;
        const startY = height * 0.86;
        const ctrlX = (startX + targetScreen.x) * 0.5 + (targetScreen.x > startX ? -70 : 70);
        const ctrlY = height * 0.48;

        const inv = 1 - p;
        const lx = inv * inv * startX + 2 * inv * p * ctrlX + p * p * targetScreen.x;
        const ly = inv * inv * startY + 2 * inv * p * ctrlY + p * p * targetScreen.y;

        // Emit golden particle trail
        if (!prefersReducedMotion && rawP < 0.92) {
          for (let k = 0; k < 2; k++) {
            launchParticlesRef.current.push({
              x: lx + (Math.random() - 0.5) * 10,
              y: ly + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 28,
              vy: 18 + Math.random() * 34,
              alpha: 0.9,
              size: 1.4 + Math.random() * 2.2,
              color: launching.starColor,
            });
          }
        }

        // Glow halo around ascending letter
        const haloR = (1 - p) * 56 + p * 28;
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, haloR);
        lg.addColorStop(0, hexToRgba('#FFFFFF', 0.95));
        lg.addColorStop(0.35, hexToRgba(launching.starColor, 0.58));
        lg.addColorStop(1, hexToRgba(launching.starColor, 0));
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Envelope glyph morphing into pinpoint star
        if (rawP < 0.82) {
          const letterScale = 1 - rawP * 0.82;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.scale(letterScale, letterScale);
          ctx.rotate(Math.sin(rawP * Math.PI * 2) * 0.08);
          ctx.fillStyle = 'rgba(255, 250, 238, 0.95)';
          ctx.strokeStyle = launching.starColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(-22, -14, 44, 28, 4);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-21, -13);
          ctx.lineTo(0, 3);
          ctx.lineTo(21, -13);
          ctx.stroke();
          ctx.restore();
        } else {
          const burst = (rawP - 0.82) / 0.18;
          ctx.strokeStyle = hexToRgba(launching.starColor, (1 - burst) * 0.85);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(targetScreen.x, targetScreen.y, 6 + burst * 52, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (rawP >= 1) {
          launchCompletedIdRef.current = launching.wishId;
          launchRef.current = null;
          onLaunchCompleteRef.current?.(launching.wishId);
        }
      }

      // Render launch trail particles
      for (let i = launchParticlesRef.current.length - 1; i >= 0; i--) {
        const pt = launchParticlesRef.current[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.alpha -= dt * 1.15;
        if (pt.alpha <= 0) {
          launchParticlesRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = hexToRgba(pt.color, pt.alpha);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Global New Year 2027 fireworks celebration
      if (celebrationRef.current && !prefersReducedMotion && now > nextFireworkAt) {
        spawnFireworkShell(width, height);
        nextFireworkAt = now + 750 + Math.random() * 1100;
      }

      for (let i = shellsRef.current.length - 1; i >= 0; i--) {
        const sh = shellsRef.current[i];
        sh.y += sh.vy;
        sh.vy += 0.06;

        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (sh.y <= sh.targetY || sh.vy >= 0) {
          const count = isLowEnd ? 36 : 64;
          for (let k = 0; k < count; k++) {
            const angle = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.12;
            const speed = 1.2 + Math.random() * 3.4;
            fwParticlesRef.current.push({
              x: sh.x,
              y: sh.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              alpha: 1,
              decay: 0.42 + Math.random() * 0.35,
              color: sh.color,
              size: 1.2 + Math.random() * 1.8,
            });
          }
          shellsRef.current.splice(i, 1);
        }
      }

      for (let i = fwParticlesRef.current.length - 1; i >= 0; i--) {
        const fp = fwParticlesRef.current[i];
        fp.x += fp.vx;
        fp.y += fp.vy;
        fp.vy += 0.032; // gentle gravity
        fp.vx *= 0.985;
        fp.vy *= 0.985;
        fp.alpha -= fp.decay * dt;
        if (fp.alpha <= 0) {
          fwParticlesRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = hexToRgba(fp.color, Math.max(0, fp.alpha));
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, fp.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive Dear 2027 night sky"
      className="fixed inset-0 h-full w-full touch-none select-none"
    />
  );
});

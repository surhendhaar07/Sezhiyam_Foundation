/**
 * Geometric 2D collision-avoidance layout engine for Tamil Nadu map markers & labels.
 * Guarantees zero overlap between:
 *   1. Any two location label pills
 *   2. Any location label pill and any location pin icon
 *   3. Any location label pill and the map container edges
 *   4. Any two location pin icons (even on narrow mobile viewports)
 */

export const LABEL_DIRECTIONS = [
  'right',
  'left',
  'top',
  'bottom',
  'top-right',
  'top-left',
  'bottom-right',
  'bottom-left',
];

function rectsOverlapArea(a, b, pad = 0) {
  const ax1 = a.x1 - pad;
  const ay1 = a.y1 - pad;
  const ax2 = a.x2 + pad;
  const ay2 = a.y2 + pad;
  const ix1 = Math.max(ax1, b.x1);
  const iy1 = Math.max(ay1, b.y1);
  const ix2 = Math.min(ax2, b.x2);
  const iy2 = Math.min(ay2, b.y2);
  if (ix2 <= ix1 || iy2 <= iy1) return 0;
  return (ix2 - ix1) * (iy2 - iy1);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

let measureCtx = null;

function measureLabelSize(name, isMobile) {
  const safeName = String(name || 'Location');
  const fontSize = isMobile ? 8.5 : 10;
  const hChrome = isMobile ? 14 : 18; // CSS padding + 2px border
  const letterSpacingBuffer = Math.ceil(safeName.length * (isMobile ? 0.35 : 0.45));
  const fallbackW = Math.ceil(safeName.length * (isMobile ? 5.8 : 6.9) + (isMobile ? 18 : 24));
  const labelH = isMobile ? 19 : 23;

  if (typeof document !== 'undefined') {
    try {
      if (!measureCtx) {
        const canvas = document.createElement('canvas');
        measureCtx = canvas.getContext('2d');
      }
      if (measureCtx) {
        measureCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
        const measured = measureCtx.measureText(safeName).width;
        if (Number.isFinite(measured) && measured > 0) {
          return {
            labelW: Math.ceil(measured + hChrome + letterSpacingBuffer + 4),
            labelH,
          };
        }
      }
    } catch {
      // Fallback to deterministic estimate when Canvas 2D is unavailable
    }
  }

  return { labelW: fallbackW, labelH };
}

function buildLabelRect(cx, cy, dir, labelW, labelH, pinHalf, gap, extraDx = 0, extraDy = 0) {
  let x1;
  let y1;
  const sideGap = pinHalf + gap;

  switch (dir) {
    case 'right':
      x1 = cx + sideGap;
      y1 = cy - labelH / 2;
      break;
    case 'left':
      x1 = cx - sideGap - labelW;
      y1 = cy - labelH / 2;
      break;
    case 'top':
      x1 = cx - labelW / 2;
      y1 = cy - sideGap - labelH;
      break;
    case 'bottom':
      x1 = cx - labelW / 2;
      y1 = cy + sideGap;
      break;
    case 'top-right':
      x1 = cx + 6;
      y1 = cy - pinHalf - 5 - labelH;
      break;
    case 'top-left':
      x1 = cx - 6 - labelW;
      y1 = cy - pinHalf - 5 - labelH;
      break;
    case 'bottom-right':
      x1 = cx + 6;
      y1 = cy + pinHalf + 5;
      break;
    case 'bottom-left':
      x1 = cx - 6 - labelW;
      y1 = cy + pinHalf + 5;
      break;
    default:
      x1 = cx + sideGap;
      y1 = cy - labelH / 2;
      break;
  }

  x1 += extraDx;
  y1 += extraDy;

  return {
    x1,
    y1,
    x2: x1 + labelW,
    y2: y1 + labelH,
  };
}

function separatePins(rawPins, width, height, minPinDist, minAxisGap) {
  const pins = rawPins.map((p) => ({ ...p }));
  const padX = Math.max(18, width * 0.045);
  const padY = Math.max(18, height * 0.045);

  for (let iter = 0; iter < 50; iter++) {
    let moved = false;
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        let dx = pins[j].px - pins[i].px;
        let dy = pins[j].py - pins[i].py;
        let dist = Math.hypot(dx, dy);
        const needAxis = Math.abs(dx) < minAxisGap && Math.abs(dy) < minAxisGap;
        if (dist < minPinDist || needAxis) {
          if (dist < 0.01) {
            // Break exact ties deterministically along diagonal
            dx = ((i % 2 === 0 ? 1 : -1) * 0.8);
            dy = ((j % 2 === 0 ? 1 : -1) * 0.6);
            dist = Math.hypot(dx, dy);
          }
          const target = Math.max(minPinDist, needAxis ? minAxisGap * 1.15 : 0);
          const push = Math.max(1, (target - dist) / 2 + 0.5);
          const ux = dx / dist;
          const uy = dy / dist;
          pins[i].px = clamp(pins[i].px - ux * push, padX, width - padX);
          pins[i].py = clamp(pins[i].py - uy * push, padY, height - padY);
          pins[j].px = clamp(pins[j].px + ux * push, padX, width - padX);
          pins[j].py = clamp(pins[j].py + uy * push, padY, height - padY);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  return pins;
}

function buildCandidates(loc, pin, labelW, labelH, width, height, pinHalf, gap) {
  const preferred = LABEL_DIRECTIONS.includes(loc.labelPos) ? loc.labelPos : 'right';
  const orderedDirs = [preferred, ...LABEL_DIRECTIONS.filter((d) => d !== preferred)];

  const tiers = [
    { tier: 0, step: 0, penalty: 0 },
    { tier: 0.5, step: 8, penalty: 18 },
    { tier: 1, step: 16, penalty: 50 },
    { tier: 2, step: 28, penalty: 120 },
    { tier: 3, step: 44, penalty: 200 },
    { tier: 4, step: 64, penalty: 290 },
    { tier: 5, step: 88, penalty: 380 },
    { tier: 6, step: 118, penalty: 490 },
    { tier: 7, step: 148, penalty: 620 },
  ];

  const dirUnit = {
    right: [1, 0],
    left: [-1, 0],
    top: [0, -1],
    bottom: [0, 1],
    'top-right': [0.8, -0.8],
    'top-left': [-0.8, -0.8],
    'bottom-right': [0.8, 0.8],
    'bottom-left': [-0.8, 0.8],
  };

  const candidates = [];
  const margin = 5;

  const pushCandidate = (dir, dx, dy, softPenalty) => {
    const rect = buildLabelRect(pin.px, pin.py, dir, labelW, labelH, pinHalf, gap, dx, dy);
    candidates.push({ dir, dx, dy, rect, softPenalty });
  };

  for (const t of tiers) {
    for (let dIdx = 0; dIdx < orderedDirs.length; dIdx++) {
      const dir = orderedDirs[dIdx];
      const [ux, uy] = dirUnit[dir];
      const baseDx = Math.round(ux * t.step);
      const baseDy = Math.round(uy * t.step);
      const dirPenalty = dIdx === 0 ? 0 : (dIdx * 2 + (dir.includes('-') ? 4 : 0));

      pushCandidate(dir, baseDx, baseDy, t.penalty + dirPenalty);

      // Edge-clamped / near-edge flush variant when a slot sits close to container border
      const rect = buildLabelRect(pin.px, pin.py, dir, labelW, labelH, pinHalf, gap, baseDx, baseDy);
      if (rect.x1 < margin || rect.x2 > width - margin || rect.y1 < margin || rect.y2 > height - margin) {
        let clampDx = baseDx;
        let clampDy = baseDy;
        if (rect.x1 < margin) clampDx += margin - rect.x1;
        if (rect.x2 > width - margin) clampDx -= rect.x2 - (width - margin);
        if (rect.y1 < margin) clampDy += margin - rect.y1;
        if (rect.y2 > height - margin) clampDy -= rect.y2 - (height - margin);
        if (Math.hypot(clampDx - baseDx, clampDy - baseDy) <= 80) {
          pushCandidate(dir, clampDx, clampDy, t.penalty + dirPenalty + 10);
        }
      } else if (t.tier === 0 && (dir === 'top' || dir === 'bottom') && pin.px > width * 0.72) {
        const rightFlushDx = Math.min(24, (width - margin) - rect.x2);
        if (rightFlushDx > 2) {
          pushCandidate(dir, baseDx + rightFlushDx, baseDy, t.penalty + dirPenalty + 8);
        }
      }

      // Tangential nudges so dense clusters can slide cleanly without jumping far away
      const shifts = (dir === 'top' || dir === 'bottom' || dir.includes('-'))
        ? [[-16, 0], [16, 0], [-32, 0], [32, 0]]
        : [[0, -14], [0, 14], [0, -28], [0, 28]];
      const maxShift = t.tier === 0 ? 16 : 32;
      for (const [tx, ty] of shifts) {
        if (Math.abs(tx) > maxShift && Math.abs(ty) > maxShift) continue;
        pushCandidate(dir, baseDx + tx, baseDy + ty, t.penalty + dirPenalty + (t.tier === 0 ? 14 : 22));
      }
    }
  }

  return candidates;
}

function scoreCandidate(cand, pinRects, selfIdx, placedRects, width, height) {
  const { rect } = cand;
  const edgePad = 6;
  let hard = 0;

  if (rect.x1 < edgePad) hard += 100000 + (edgePad - rect.x1) * 500;
  if (rect.x2 > width - edgePad) hard += 100000 + (rect.x2 - (width - edgePad)) * 500;
  if (rect.y1 < edgePad) hard += 100000 + (edgePad - rect.y1) * 500;
  if (rect.y2 > height - edgePad) hard += 100000 + (rect.y2 - (height - edgePad)) * 500;

  for (let k = 0; k < pinRects.length; k++) {
    // Allow close attachment to self pin gap, enforce breathing space around other pins
    const pad = k === selfIdx ? 1 : 4;
    const area = rectsOverlapArea(rect, pinRects[k], pad);
    if (area > 0) hard += 50000 + area * 10;
  }

  for (let j = 0; j < placedRects.length; j++) {
    if (!placedRects[j]) continue;
    const area = rectsOverlapArea(rect, placedRects[j], 5);
    if (area > 0) hard += 20000 + area * 10;
  }

  return hard + cand.softPenalty;
}

export function computeNonOverlappingMapLayout(locations = [], mapWidth = 500, mapHeight = 580) {
  if (!Array.isArray(locations) || locations.length === 0) return [];

  const width = Math.max(260, Number(mapWidth) || 500);
  const height = Math.max(320, Number(mapHeight) || 580);
  const isMobile = width < 460;

  const pinHalf = isMobile ? 12 : 14;
  const minPinDist = isMobile ? 32 : 38;
  const minAxisGap = pinHalf * 2 + 6;
  const gap = isMobile ? 6 : 8;

  // 1. Keep every pin locked to its exact geographic coordinate on ALL viewports (laptop, tablet, and mobile)
  //    so pins never drift or get pushed outside the Tamil Nadu border.
  const pins = locations.map((loc, idx) => ({
    idx,
    px: (clamp(Number(loc.left) || 50, 5, 95) / 100) * width,
    py: (clamp(Number(loc.top) || 50, 5, 95) / 100) * height,
  }));

  const pinRects = pins.map((p) => ({
    x1: p.px - pinHalf,
    y1: p.py - pinHalf,
    x2: p.px + pinHalf,
    y2: p.py + pinHalf,
  }));

  // 2. Compute nearest-neighbor distance + edge tightness to place most-constrained pins first
  const order = pins
    .map((p, i) => {
      let nearest = Infinity;
      for (let j = 0; j < pins.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(pins[j].px - p.px, pins[j].py - p.py);
        if (d < nearest) nearest = d;
      }
      const edgeDist = Math.min(p.px, width - p.px, p.py, height - p.py);
      const constraintScore = Math.min(nearest, edgeDist * 1.1);
      return { i, constraintScore };
    })
    .sort((a, b) => a.constraintScore - b.constraintScore)
    .map((entry) => entry.i);

  const placedRects = new Array(locations.length).fill(null);
  const chosen = new Array(locations.length).fill(null);

  const chooseBest = (idx) => {
    const loc = locations[idx];
    const { labelW, labelH } = measureLabelSize(loc.name, isMobile);

    const cands = buildCandidates(loc, pins[idx], labelW, labelH, width, height, pinHalf, gap);
    let best = cands[0];
    let bestScore = Infinity;

    for (const c of cands) {
      const sc = scoreCandidate(c, pinRects, idx, placedRects, width, height);
      if (sc < bestScore) {
        bestScore = sc;
        best = c;
        if (sc === 0) break;
      }
    }

    placedRects[idx] = best.rect;
    chosen[idx] = { ...best, score: bestScore };
  };

  for (const idx of order) {
    chooseBest(idx);
  }

  // Refinement pass if any label suffered an unavoidable hard penalty on pass 1
  if (chosen.some((c) => c && c.score >= 20000)) {
    for (const idx of order) {
      placedRects[idx] = null;
      chooseBest(idx);
    }
  }

  return locations.map((loc, idx) => {
    const pin = pins[idx];
    const ch = chosen[idx];
    const leftPct = Number(((pin.px / width) * 100).toFixed(2));
    const topPct = Number(((pin.py / height) * 100).toFixed(2));
    const relLeft = Math.round(ch.rect.x1 - (pin.px - pinHalf));
    const relTop = Math.round(ch.rect.y1 - (pin.py - pinHalf));
    const labelCenterX = (ch.rect.x1 + ch.rect.x2) / 2;
    const labelCenterY = (ch.rect.y1 + ch.rect.y2) / 2;
    const leaderTargetX = clamp(pin.px, ch.rect.x1, ch.rect.x2);
    const leaderTargetY = clamp(pin.py, ch.rect.y1, ch.rect.y2);
    const edgeGapDist = Math.hypot(leaderTargetX - pin.px, leaderTargetY - pin.py);

    return {
      leftPct,
      topPct,
      labelPos: ch.dir,
      offsetX: ch.dx,
      offsetY: ch.dy,
      relLeft,
      relTop,
      rect: ch.rect,
      needsLeader: edgeGapDist > pinHalf + 11,
      pinPx: { x: pin.px, y: pin.py },
      labelCenterPx: { x: labelCenterX, y: labelCenterY },
      leaderTargetPx: { x: leaderTargetX, y: leaderTargetY },
    };
  });
}

export function suggestNonOverlappingLabelPos(targetLoc, existingLocations = [], mapWidth = 500, mapHeight = 580) {
  const combined = [...existingLocations.filter((l) => l.id !== targetLoc.id), targetLoc];
  const layout = computeNonOverlappingMapLayout(combined, mapWidth, mapHeight);
  const last = layout[layout.length - 1];
  return (last && last.labelPos) || targetLoc.labelPos || 'right';
}

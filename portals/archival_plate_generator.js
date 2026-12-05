/**
 * Universal Archival Plate Overlay (`portals/archival_plate_generator.js`)
 *
 * Provides museum-framed archival plates for every curated and Gemini-generated
 * historical monument so `Show Plate` <-> `Reveal 3D`, chronological playback,
 * negative-space placards, and drag-to-orbit release work identically to the
 * calibrated Eiffel Tower glass plates:
 *
 *   1. Stop 1 (`elevation_plate`): Procedural architectural ink-on-vellum Elevation
 *      Drafting Plate tailored to the building's archetype, footprint, and whole-meter height.
 *   2. Completion plate (`stop.useHeroPhoto && spec.heroPhotoUrl`): Curated archival
 *      silver-gelatin photograph with crisp gallery framing.
 *   3. Construction phase plates (`construction_plate`): Exact pixel-aligned silver-gelatin
 *      plate captured directly from the live 3D model at that stop's camera pose & step.
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function drawArchetypeElevation(ctx, spec, cx, baseY, drawW, drawH) {
  const arch = spec?.archetype || 'classical_temple';
  const a = spec?.architecture || {};
  const topY = baseY - drawH;

  ctx.save();
  ctx.strokeStyle = '#1d1c1a';
  ctx.fillStyle = 'rgba(28, 27, 25, 0.06)';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const left = cx - drawW * 0.5;
  const right = cx + drawW * 0.5;

  if (arch === 'amphitheatre') {
    const tiers = 4;
    const tierH = drawH / tiers;
    ctx.fillRect(left, topY, drawW, drawH);
    ctx.strokeRect(left, topY, drawW, drawH);
    for (let t = 0; t < tiers; t++) {
      const y0 = baseY - t * tierH;
      const y1 = y0 - tierH;
      ctx.beginPath();
      ctx.moveTo(left - 6, y1);
      ctx.lineTo(right + 6, y1);
      ctx.stroke();

      const cols = 14;
      const bayW = drawW / cols;
      for (let i = 0; i < cols; i++) {
        const bx = left + i * bayW;
        if (t < 3) {
          const aw = bayW * 0.54;
          const ah = tierH * 0.68;
          const ax = bx + (bayW - aw) * 0.5;
          ctx.beginPath();
          ctx.moveTo(ax, y0);
          ctx.lineTo(ax, y0 - ah * 0.62);
          ctx.arc(ax + aw * 0.5, y0 - ah * 0.62, aw * 0.5, Math.PI, 0);
          ctx.lineTo(ax + aw, y0);
          ctx.stroke();
        } else {
          // Attic pilasters & tiny windows
          ctx.strokeRect(bx + bayW * 0.34, y1 + tierH * 0.34, bayW * 0.32, tierH * 0.3);
        }
      }
    }
    // Velarium masts
    for (let i = 0; i <= 14; i++) {
      const mx = left + (i / 14) * drawW;
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx, topY - drawH * 0.08);
      ctx.stroke();
    }
  } else if (arch === 'mausoleum_dome' || arch === 'basilica_dome') {
    const plinthH = drawH * 0.12;
    const bodyH = drawH * 0.42;
    const bodyW = drawW * 0.62;
    const bodyLeft = cx - bodyW * 0.5;
    const bodyTop = baseY - plinthH - bodyH;

    // Plinth
    ctx.fillRect(left, baseY - plinthH, drawW, plinthH);
    ctx.strokeRect(left, baseY - plinthH, drawW, plinthH);

    // Main body
    ctx.fillRect(bodyLeft, bodyTop, bodyW, bodyH);
    ctx.strokeRect(bodyLeft, bodyTop, bodyW, bodyH);

    // Central pointed iwan / portal arch
    const iwanW = bodyW * 0.34;
    const iwanH = bodyH * 0.78;
    ctx.beginPath();
    ctx.moveTo(cx - iwanW * 0.5, baseY - plinthH);
    ctx.lineTo(cx - iwanW * 0.5, baseY - plinthH - iwanH * 0.62);
    ctx.quadraticCurveTo(cx - iwanW * 0.48, baseY - plinthH - iwanH * 0.92, cx, baseY - plinthH - iwanH);
    ctx.quadraticCurveTo(cx + iwanW * 0.48, baseY - plinthH - iwanH * 0.92, cx + iwanW * 0.5, baseY - plinthH - iwanH * 0.62);
    ctx.lineTo(cx + iwanW * 0.5, baseY - plinthH);
    ctx.stroke();

    // Flanking recessed arches
    for (const s of [-1, 1]) {
      const fx = cx + s * bodyW * 0.32;
      for (let tier = 0; tier < 2; tier++) {
        const ny = baseY - plinthH - tier * bodyH * 0.46;
        const nw = bodyW * 0.12;
        const nh = bodyH * 0.34;
        ctx.beginPath();
        ctx.moveTo(fx - nw * 0.5, ny);
        ctx.lineTo(fx - nw * 0.5, ny - nh * 0.65);
        ctx.arc(fx, ny - nh * 0.65, nw * 0.5, Math.PI, 0);
        ctx.lineTo(fx + nw * 0.5, ny);
        ctx.stroke();
      }
    }

    // Drum + Onion/Hemispherical Dome
    const drumW = bodyW * 0.42;
    const drumH = drawH * 0.14;
    const drumTop = bodyTop - drumH;
    ctx.fillRect(cx - drumW * 0.5, drumTop, drumW, drumH);
    ctx.strokeRect(cx - drumW * 0.5, drumTop, drumW, drumH);

    const domeH = drawH * 0.24;
    const domeTop = drumTop - domeH;
    ctx.beginPath();
    if (arch === 'mausoleum_dome') {
      ctx.moveTo(cx - drumW * 0.48, drumTop);
      ctx.bezierCurveTo(cx - drumW * 0.66, drumTop - domeH * 0.45, cx - drumW * 0.34, domeTop + domeH * 0.15, cx, domeTop);
      ctx.bezierCurveTo(cx + drumW * 0.34, domeTop + domeH * 0.15, cx + drumW * 0.66, drumTop - domeH * 0.45, cx + drumW * 0.48, drumTop);
    } else {
      ctx.arc(cx, drumTop, drumW * 0.5, Math.PI, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Finial
    ctx.beginPath();
    ctx.moveTo(cx, domeTop);
    ctx.lineTo(cx, topY);
    ctx.stroke();

    // Corner minarets / flanking domes
    if (arch === 'mausoleum_dome' || (a.towerCount || 0) >= 2) {
      const mW = drawW * 0.045;
      const mH = drawH * 0.62;
      for (const s of [-1, 1]) {
        const mx = cx + s * drawW * 0.45;
        ctx.fillRect(mx - mW * 0.5, baseY - plinthH - mH, mW, mH);
        ctx.strokeRect(mx - mW * 0.5, baseY - plinthH - mH, mW, mH);
        ctx.beginPath();
        ctx.arc(mx, baseY - plinthH - mH - mW * 0.4, mW * 0.55, Math.PI, 0);
        ctx.stroke();
      }
    }
  } else if (arch === 'classical_temple') {
    const stepH = drawH * 0.15;
    const colH = drawH * 0.52;
    const entH = drawH * 0.14;
    const pedH = drawH * 0.19;

    // 3-step crepidoma
    for (let s = 0; s < 3; s++) {
      const w = drawW * (1 - s * 0.03);
      const h = stepH / 3;
      const y = baseY - (s + 1) * h;
      ctx.fillRect(cx - w * 0.5, y, w, h);
      ctx.strokeRect(cx - w * 0.5, y, w, h);
    }

    const styloY = baseY - stepH;
    const cols = clamp(Number(a.bayCountX) || 8, 4, 12);
    const spanW = drawW * 0.88;
    for (let i = 0; i < cols; i++) {
      const t = cols > 1 ? i / (cols - 1) : 0.5;
      const x = cx - spanW * 0.5 + t * spanW;
      const cw = (spanW / cols) * 0.34;
      ctx.fillRect(x - cw * 0.5, styloY - colH, cw, colH);
      ctx.strokeRect(x - cw * 0.5, styloY - colH, cw, colH);
      // Capital
      ctx.strokeRect(x - cw * 0.72, styloY - colH - 4, cw * 1.44, 4);
    }

    // Entablature
    const entY = styloY - colH - entH;
    ctx.fillRect(cx - drawW * 0.47, entY, drawW * 0.94, entH);
    ctx.strokeRect(cx - drawW * 0.47, entY, drawW * 0.94, entH);
    ctx.beginPath();
    ctx.moveTo(cx - drawW * 0.47, entY + entH * 0.5);
    ctx.lineTo(cx + drawW * 0.47, entY + entH * 0.5);
    ctx.stroke();

    // Triangular pediment
    ctx.beginPath();
    ctx.moveTo(cx - drawW * 0.49, entY);
    ctx.lineTo(cx, entY - pedH);
    ctx.lineTo(cx + drawW * 0.49, entY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (arch === 'gothic_cathedral') {
    const towerW = drawW * 0.28;
    const towerH = drawH * 0.72;
    const midW = drawW * 0.34;
    const midH = drawH * 0.56;

    // Central nave elevation
    ctx.fillRect(cx - midW * 0.5, baseY - midH, midW, midH);
    ctx.strokeRect(cx - midW * 0.5, baseY - midH, midW, midH);

    // Twin West Towers
    for (const s of [-1, 1]) {
      const tx = cx + s * (midW * 0.5 + towerW * 0.5) - s * 2;
      ctx.fillRect(tx - towerW * 0.5, baseY - towerH, towerW, towerH);
      ctx.strokeRect(tx - towerW * 0.5, baseY - towerH, towerW, towerH);

      // Louvered belfry lancets
      for (const ls of [-0.22, 0.22]) {
        const lx = tx + ls * towerW;
        const lw = towerW * 0.22;
        const lh = towerH * 0.24;
        ctx.strokeRect(lx - lw * 0.5, baseY - towerH * 0.9, lw, lh);
      }
      // Portal
      const pw = towerW * 0.48;
      const ph = towerH * 0.2;
      ctx.beginPath();
      ctx.moveTo(tx - pw * 0.5, baseY);
      ctx.lineTo(tx - pw * 0.5, baseY - ph * 0.6);
      ctx.lineTo(tx, baseY - ph);
      ctx.lineTo(tx + pw * 0.5, baseY - ph * 0.6);
      ctx.lineTo(tx + pw * 0.5, baseY);
      ctx.stroke();
    }

    // Rose Window
    const roseR = midW * 0.26;
    const roseY = baseY - midH * 0.58;
    ctx.beginPath();
    ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, roseY);
      ctx.lineTo(cx + Math.cos(ang) * roseR, roseY + Math.sin(ang) * roseR);
      ctx.stroke();
    }

    // Central crossing spire
    ctx.beginPath();
    ctx.moveTo(cx - midW * 0.14, baseY - midH);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + midW * 0.14, baseY - midH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (arch === 'stepped_pyramid') {
    const tiers = clamp(Number(a.tierCount) || 7, 4, 12);
    const tierH = (drawH * 0.88) / tiers;
    for (let t = 0; t < tiers; t++) {
      const w = drawW * (1 - (t / tiers) * 0.78);
      const y = baseY - (t + 1) * tierH;
      ctx.fillRect(cx - w * 0.5, y, w, tierH);
      ctx.strokeRect(cx - w * 0.5, y, w, tierH);
    }
    // Summit temple & central stair
    const topW = drawW * 0.16;
    ctx.fillRect(cx - topW * 0.5, topY, topW, drawH * 0.12);
    ctx.strokeRect(cx - topW * 0.5, topY, topW, drawH * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx - drawW * 0.08, baseY);
    ctx.lineTo(cx - topW * 0.35, baseY - drawH * 0.88);
    ctx.lineTo(cx + topW * 0.35, baseY - drawH * 0.88);
    ctx.lineTo(cx + drawW * 0.08, baseY);
    ctx.stroke();
  } else if (arch === 'skyscraper_tower' || arch === 'iron_lattice_tower') {
    const tiers = 4;
    let curY = baseY;
    for (let t = 0; t < tiers; t++) {
      const w = drawW * Math.pow(0.72, t);
      const h = (drawH * 0.78) / tiers;
      ctx.fillRect(cx - w * 0.5, curY - h, w, h);
      ctx.strokeRect(cx - w * 0.5, curY - h, w, h);
      // Vertical mullions
      const muls = Math.max(3, 8 - t * 2);
      for (let m = 1; m < muls; m++) {
        const mx = cx - w * 0.5 + (m / muls) * w;
        ctx.beginPath();
        ctx.moveTo(mx, curY);
        ctx.lineTo(mx, curY - h);
        ctx.stroke();
      }
      curY -= h;
    }
    // Spire
    ctx.beginPath();
    ctx.moveTo(cx - drawW * 0.08, curY);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + drawW * 0.08, curY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (arch === 'pagoda_tiered') {
    const tiers = clamp(Number(a.tierCount) || 5, 3, 7);
    const tierH = (drawH * 0.84) / tiers;
    for (let t = 0; t < tiers; t++) {
      const w = drawW * (0.78 - t * 0.08);
      const y = baseY - (t + 1) * tierH;
      ctx.fillRect(cx - w * 0.38, y + tierH * 0.35, w * 0.76, tierH * 0.65);
      ctx.strokeRect(cx - w * 0.38, y + tierH * 0.35, w * 0.76, tierH * 0.65);
      // Swept eaves roof
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.55, y + tierH * 0.38);
      ctx.quadraticCurveTo(cx - w * 0.35, y + tierH * 0.28, cx - w * 0.25, y);
      ctx.lineTo(cx + w * 0.25, y);
      ctx.quadraticCurveTo(cx + w * 0.35, y + tierH * 0.28, cx + w * 0.55, y + tierH * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, baseY - drawH * 0.84);
    ctx.lineTo(cx, topY);
    ctx.stroke();
  } else if (arch === 'suspension_bridge') {
    const deckY = baseY - drawH * 0.3;
    const tLeft = cx - drawW * 0.28;
    const tRight = cx + drawW * 0.28;
    // Deck
    ctx.strokeRect(left, deckY, drawW, 7);
    // Towers
    for (const tx of [tLeft, tRight]) {
      ctx.fillRect(tx - 8, topY, 16, drawH);
      ctx.strokeRect(tx - 8, topY, 16, drawH);
    }
    // Parabolic main cables
    ctx.beginPath();
    ctx.moveTo(left, deckY);
    ctx.quadraticCurveTo(left + (tLeft - left) * 0.5, deckY, tLeft, topY + 6);
    ctx.quadraticCurveTo(cx, deckY - 6, tRight, topY + 6);
    ctx.quadraticCurveTo(tRight + (right - tRight) * 0.5, deckY, right, deckY);
    ctx.stroke();
    // Vertical suspenders
    for (let i = 1; i < 16; i++) {
      const sx = left + (i / 16) * drawW;
      ctx.beginPath();
      ctx.moveTo(sx, deckY);
      ctx.lineTo(sx, deckY - drawH * 0.35);
      ctx.stroke();
    }
  } else {
    // Palace courtyard / general monumental architecture
    const plinthH = drawH * 0.14;
    const bodyH = drawH * 0.68;
    ctx.fillRect(left, baseY - plinthH, drawW, plinthH);
    ctx.strokeRect(left, baseY - plinthH, drawW, plinthH);
    ctx.fillRect(left + drawW * 0.04, baseY - plinthH - bodyH, drawW * 0.92, bodyH);
    ctx.strokeRect(left + drawW * 0.04, baseY - plinthH - bodyH, drawW * 0.92, bodyH);
    const bays = 9;
    for (let i = 0; i < bays; i++) {
      const bx = left + drawW * 0.08 + (i / bays) * drawW * 0.84;
      ctx.strokeRect(bx, baseY - plinthH - bodyH * 0.78, drawW * 0.05, bodyH * 0.56);
    }
    // Central pavilion roof
    ctx.beginPath();
    ctx.moveTo(cx - drawW * 0.18, baseY - plinthH - bodyH);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + drawW * 0.18, baseY - plinthH - bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Generates an offline, high-resolution architectural ink-on-vellum Elevation Drafting Plate
 * data URL for Stop 1 of any non-Eiffel historical monument.
 */
export function renderElevationDraftingPlateDataUrl(spec, lang = 'en') {
  const W = 1440;
  const H = 920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Warm archival rag vellum paper background
  ctx.fillStyle = '#f3f1ec';
  ctx.fillRect(0, 0, W, H);

  // Subtle fine paper grain
  ctx.fillStyle = 'rgba(20, 19, 17, 0.018)';
  for (let i = 0; i < 1600; i++) {
    const gx = (i * 197.3) % W;
    const gy = (i * 353.7) % H;
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }

  // Outer double museum plate drafting border
  ctx.strokeStyle = '#33312e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = '#8b877f';
  ctx.lineWidth = 0.75;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Architectural drafting grid in right/center area (leaving left margin clear for placard)
  const plotLeft = 420;
  const plotRight = W - 110;
  const plotTop = 100;
  const plotBottom = H - 150;

  ctx.strokeStyle = 'rgba(40, 38, 35, 0.07)';
  ctx.lineWidth = 1;
  for (let x = plotLeft; x <= plotRight; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, plotTop);
    ctx.lineTo(x, plotBottom);
    ctx.stroke();
  }
  for (let y = plotTop; y <= plotBottom; y += 48) {
    ctx.beginPath();
    ctx.moveTo(plotLeft, y);
    ctx.lineTo(plotRight, y);
    ctx.stroke();
  }

  // Monument proportions inside right-center drafting field
  const realW = Math.max(15, Number(spec?.widthMeters) || 80);
  const realH = Math.max(10, Number(spec?.heightMeters) || 50);
  const aspect = realW / realH;
  const maxDrawW = (plotRight - plotLeft) * 0.76;
  const maxDrawH = (plotBottom - plotTop) * 0.72;
  let drawW = maxDrawW;
  let drawH = drawW / Math.max(0.32, Math.min(3.2, aspect));
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = drawH * Math.max(0.32, Math.min(3.2, aspect));
  }

  const cx = (plotLeft + plotRight) * 0.5;
  const baseY = plotBottom - 26;

  // Ground datum baseline
  ctx.strokeStyle = '#1e1d1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plotLeft - 18, baseY);
  ctx.lineTo(plotRight + 18, baseY);
  ctx.stroke();

  // Draw the archetype architectural elevation
  drawArchetypeElevation(ctx, spec, cx, baseY, drawW, drawH);

  // Vertical elevation scale ticks on right edge
  const scaleX = plotRight + 26;
  ctx.strokeStyle = '#474540';
  ctx.fillStyle = '#33312e';
  ctx.lineWidth = 1;
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';

  ctx.beginPath();
  ctx.moveTo(scaleX, baseY);
  ctx.lineTo(scaleX, baseY - drawH);
  ctx.stroke();

  const ticks = [0, 0.25, 0.5, 0.75, 1.0];
  for (const frac of ticks) {
    const ty = baseY - frac * drawH;
    const mVal = Math.round(realH * frac);
    ctx.beginPath();
    ctx.moveTo(scaleX - 6, ty);
    ctx.lineTo(scaleX + 6, ty);
    ctx.stroke();
    ctx.fillText(`${mVal} m`, scaleX + 10, ty + 4);

    if (frac > 0 && frac < 1) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(50, 48, 44, 0.22)';
      ctx.beginPath();
      ctx.moveTo(plotLeft, ty);
      ctx.lineTo(scaleX - 10, ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Horizontal width dimension callout below baseline
  const dimY = baseY + 34;
  ctx.strokeStyle = '#474540';
  ctx.beginPath();
  ctx.moveTo(cx - drawW * 0.5, dimY);
  ctx.lineTo(cx + drawW * 0.5, dimY);
  ctx.moveTo(cx - drawW * 0.5, dimY - 6);
  ctx.lineTo(cx - drawW * 0.5, dimY + 6);
  ctx.moveTo(cx + drawW * 0.5, dimY - 6);
  ctx.lineTo(cx + drawW * 0.5, dimY + 6);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b2926';
  ctx.fillText(`${Math.round(realW)} m`, cx, dimY + 18);

  // Quiet cartouche / architectural title block in bottom-right corner
  const name = spec?.name?.[lang] || spec?.name?.en || 'Historical Monument';
  const city = spec?.city?.[lang] || spec?.city?.en || '';
  const years = spec?.yearRange || '';
  const styleLabel = spec?.architecturalStyle?.[lang] || spec?.architecturalStyle?.en || '';

  ctx.textAlign = 'right';
  ctx.fillStyle = '#181715';
  ctx.font = '24px "Iowan Old Style", Georgia, serif';
  ctx.fillText(name, W - 64, H - 84);

  ctx.fillStyle = '#5a5751';
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  const metaParts = [city, years, styleLabel, `${Math.round(realH)} m`].filter(Boolean);
  ctx.fillText(metaParts.join(' · ').toUpperCase(), W - 64, H - 62);

  // Subtle top-right plate mark
  ctx.fillStyle = '#6b6860';
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(
    lang === 'fr' ? 'PLANCHE I · ÉLÉVATION ARCHITECTURALE' : 'PLATE I · ARCHITECTURAL ELEVATION',
    W - 64,
    68
  );

  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Captures the live WebGL canvas right after rendering from a stop's exact camera pose,
 * and applies an archival monochrome silver-gelatin tonal treatment so `Show Plate` <->
 * `Reveal 3D` aligns pixel-for-pixel.
 */
function captureMonochromeSilverGelatinPlate(renderer, scene, camera, spec, stop, lang) {
  try {
    renderer.render(scene, camera);
    const glCanvas = renderer.domElement;
    const srcW = Math.max(1, glCanvas.width);
    const srcH = Math.max(1, glCanvas.height);

    const outW = Math.min(1280, srcW);
    const outH = Math.max(1, Math.round((outW * srcH) / srcW));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(glCanvas, 0, 0, outW, outH);

    // Silver-gelatin monochrome tonal curve + gentle archival vignette
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // S-curve contrast for crisp architectural plate clarity
      const norm = lum / 255;
      const curved = norm < 0.5
        ? 2 * norm * norm * 0.94 + norm * 0.06
        : 1 - 2 * (1 - norm) * (1 - norm) * 0.94 - (1 - norm) * 0.06;
      const v = Math.max(12, Math.min(246, Math.round(curved * 255)));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = Math.max(10, v - 2);
    }
    ctx.putImageData(imgData, 0, 0);

    // Crisp gallery plate inner rule & quiet bottom-right archive inscription
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(14, 14, outW - 28, outH - 28);

    const dateStr = stop?.dateLabel?.[lang] || stop?.dateLabel?.en || '';
    const titleStr = spec?.name?.[lang] || spec?.name?.en || '';
    if (dateStr || titleStr) {
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(245, 245, 245, 0.72)';
      ctx.fillText(`${titleStr} · ${dateStr}`.toUpperCase(), outW - 26, outH - 24);
    }

    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return renderElevationDraftingPlateDataUrl(spec, lang);
  }
}

export class MonumentPlateOverlay {
  constructor(overlayRoot) {
    this.overlayRoot = overlayRoot;
    this._cache = new Map();
    this._opacity = 0;
    this._visible = false;
    this._mode = 'hidden'; // 'elevation' | 'hero_photo' | 'aligned_capture' | 'hidden'
    this._rect = null;

    this._wrap = document.createElement('div');
    this._wrap.className = 'monument-plate-layer';
    this._wrap.hidden = true;
    this._wrap.style.opacity = '0';

    this._frame = document.createElement('div');
    this._frame.className = 'monument-plate-frame';

    this._img = document.createElement('img');
    this._img.className = 'monument-plate-img';
    this._img.alt = '';
    this._img.referrerPolicy = 'no-referrer';
    this._img.draggable = false;

    this._frame.appendChild(this._img);
    this._wrap.appendChild(this._frame);

    if (this.overlayRoot) {
      this.overlayRoot.appendChild(this._wrap);
    }
  }

  _computeRect(mode) {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

    if (mode === 'aligned_capture') {
      // Exact full-viewport alignment with live 3D canvas for pixel-perfect Reveal 3D!
      return { x: 0, y: 0, width: vw, height: vh };
    }

    // Framed archival monograph plate centered cleanly in viewport
    const topSafe = 64;
    const bottomSafe = 96;
    const sidePad = vw <= 720 ? 16 : 44;
    const availW = Math.max(240, vw - sidePad * 2);
    const availH = Math.max(200, vh - topSafe - bottomSafe);
    const targetAspect = mode === 'elevation' ? 1440 / 920 : 4 / 3;

    let w = availW;
    let h = w / targetAspect;
    if (h > availH) {
      h = availH;
      w = h * targetAspect;
    }
    const x = Math.round((vw - w) * 0.5);
    const y = Math.round(topSafe + (availH - h) * 0.5);
    return { x, y, width: Math.round(w), height: Math.round(h) };
  }

  _applyFrameGeometry() {
    if (!this._visible) return;
    const rect = this._computeRect(this._mode);
    this._rect = rect;
    this._frame.classList.toggle('is-fullbleed', this._mode === 'aligned_capture');
    this._frame.style.left = `${rect.x}px`;
    this._frame.style.top = `${rect.y}px`;
    this._frame.style.width = `${rect.width}px`;
    this._frame.style.height = `${rect.height}px`;
  }

  showForStop({ spec, stop, lang = 'en', renderer, scene, camera, opacity = 1.0 } = {}) {
    if (!spec || !stop || !stop.primaryPhotoId) {
      this.hide();
      return null;
    }

    let src = null;
    let mode = 'aligned_capture';

    if (stop.kind === 'elevation_plate') {
      mode = 'elevation';
      const cacheKey = `elev:${spec.id}:${lang}`;
      if (!this._cache.has(cacheKey)) {
        this._cache.set(cacheKey, renderElevationDraftingPlateDataUrl(spec, lang));
      }
      src = this._cache.get(cacheKey);
    } else if (stop.useHeroPhoto && spec.heroPhotoUrl) {
      mode = 'hero_photo';
      src = spec.heroPhotoUrl;
    } else {
      mode = 'aligned_capture';
      // Capture immediately from live WebGL view at the exact camera & step so Reveal 3D aligns 1:1
      const vwBucket = Math.round((window.innerWidth || 1440) / 80);
      const vhBucket = Math.round((window.innerHeight || 900) / 80);
      const cacheKey = `cap:${spec.id}:${stop.stopId}:${lang}:${vwBucket}x${vhBucket}`;
      if (!this._cache.has(cacheKey) && renderer && scene && camera) {
        this._cache.set(
          cacheKey,
          captureMonochromeSilverGelatinPlate(renderer, scene, camera, spec, stop, lang)
        );
      }
      src = this._cache.get(cacheKey) || renderElevationDraftingPlateDataUrl(spec, lang);
    }

    this._mode = mode;
    this._visible = true;
    this._wrap.hidden = false;
    this._applyFrameGeometry();

    this._img.onerror = () => {
      if (renderer && scene && camera) {
        this._mode = 'aligned_capture';
        this._applyFrameGeometry();
        this._img.src = captureMonochromeSilverGelatinPlate(renderer, scene, camera, spec, stop, lang);
      }
    };
    this._img.src = src;
    this.setOpacity(opacity);
    return this._rect;
  }

  setOpacity(alpha) {
    const a = clamp(Number(alpha) || 0, 0, 1);
    this._opacity = a;
    if (!this._visible) return;
    this._wrap.style.opacity = a.toFixed(3);
    this._wrap.hidden = a <= 0.004;
  }

  getOpacity() {
    return this._opacity;
  }

  hide() {
    this._visible = false;
    this._mode = 'hidden';
    this._opacity = 0;
    this._rect = null;
    this._wrap.style.opacity = '0';
    this._wrap.hidden = true;
  }

  getOverlayRect() {
    if (!this._visible || !this._rect) return null;
    if (this._mode === 'aligned_capture') return null;
    return { ...this._rect };
  }

  onResize() {
    if (this._visible) {
      this._applyFrameGeometry();
    }
  }

  clearCache() {
    this._cache.clear();
  }

  dispose() {
    this._cache.clear();
    if (this._wrap && this._wrap.parentNode) {
      this._wrap.parentNode.removeChild(this._wrap);
    }
  }
}

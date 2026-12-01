// render.js — semua gambar Taman Embun digambar vektor di canvas:
// langit dan rumput berubah tiap musim, bedengan tanah, tanaman 4 tahap
// yang beda jelas per jenis, sumur, panel benih/panen, kalender musim,
// toko benih, penyiram di tangan, dan layar judul/akhir.
import { CROPS, CROP_ORDER, DAYS_PER_SEASON, LAYOUT, SEASONS, VIEW_H, VIEW_W, plotRect, wellRect } from './config.js';
import { isReady, previewValue, seasonDay, seasonOf, stageOf, totalHarvestCount } from './world.js';

export function topButtons() {
  return {
    sound: { x: 1016, y: 10, w: 72, h: 34, label: 'Suara' },
    pause: { x: 1094, y: 10, w: 72, h: 34, label: 'Jeda' },
    help: { x: 1172, y: 10, w: 80, h: 34, label: 'Bantuan' },
  };
}

export function shopButtonRects() {
  const rects = [];
  for (let i = 0; i < 4; i++) {
    rects.push({ x: 116 + i * 158, y: 420, w: 150, h: 46, crop: CROP_ORDER[i] });
  }
  return rects;
}

export function startButtonRect() {
  return { x: 490, y: 330, w: 300, h: 52 };
}

export function restartButtonRect() {
  return { x: 490, y: 352, w: 300, h: 52 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitAt(world, x, y) {
  // Mengembalikan apa yang ada di titik (x, y): petak, sumur, tombol, kartu.
  const buttons = topButtons();
  for (const key of Object.keys(buttons)) {
    if (inRect(x, y, buttons[key])) return { kind: 'button', id: key };
  }
  if (world.screen === 'title' && inRect(x, y, startButtonRect())) return { kind: 'button', id: 'start' };
  if (world.screen === 'over' && inRect(x, y, restartButtonRect())) return { kind: 'button', id: 'restart' };
  if (world.helpOpen) return { kind: 'help' };
  if (world.screen !== 'play') return { kind: 'none' };
  for (const r of shopButtonRects()) {
    if (inRect(x, y, r)) return { kind: 'shop', id: r.crop };
  }
  if (inRect(x, y, wellRect())) return { kind: 'well' };
  for (let i = 0; i < 24; i++) {
    if (inRect(x, y, plotRect(i))) return { kind: 'plot', index: i };
  }
  const lp = LAYOUT.leftPanel;
  for (let i = 0; i < 4; i++) {
    const card = { x: lp.x + 8, y: 104 + i * 62, w: lp.w - 16, h: 56 };
    if (inRect(x, y, card)) return { kind: 'seed', id: CROP_ORDER[i] };
  }
  return { kind: 'none' };
}

// ---- gambar tanaman ----

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, cropId, stage, cx, baseY, scale, t) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2 * scale;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Benih: tiga titik benih di tanah.
    ctx.fillStyle = '#5d3a1a';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * scale, baseY - 4 * scale, 3.5 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Tunas: dua daun kecil.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 12 * scale);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - 12 * scale, 12 * scale, -0.7, '#7ed957');
    drawLeaf(ctx, cx, baseY - 12 * scale, 12 * scale, -2.4, '#7ed957');
  } else if (stage === 2) {
    // Tumbuh: batang + daun, bentuk khas tiap tanaman.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    if (cropId === 'bunga') ctx.quadraticCurveTo(cx + 4 * scale, baseY - 18 * scale, cx, baseY - 34 * scale);
    else ctx.lineTo(cx, baseY - 24 * scale);
    ctx.stroke();
    const topY = cropId === 'bunga' ? baseY - 34 * scale : baseY - 24 * scale;
    drawLeaf(ctx, cx, topY + 8 * scale, 18 * scale, -0.6, crop.leaf);
    drawLeaf(ctx, cx, topY + 8 * scale, 18 * scale, -2.5, crop.leaf);
    if (cropId === 'tomat') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(cx - 10 * scale, baseY - 10 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 10 * scale, baseY - 8 * scale, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'labu') {
      drawLeaf(ctx, cx, baseY - 6 * scale, 22 * scale, -1.2, crop.leaf);
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(cx + 12 * scale, baseY - 6 * scale, 8 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'wortel') {
      for (const a of [-1.1, -1.57, -2.0]) drawLeaf(ctx, cx, topY + 2 * scale, 16 * scale, a, crop.leaf);
    } else if (cropId === 'bunga') {
      drawLeaf(ctx, cx, baseY - 16 * scale, 16 * scale, -0.5, crop.leaf);
      drawLeaf(ctx, cx, baseY - 16 * scale, 16 * scale, -2.6, crop.leaf);
    }
  } else {
    // Siap panen: tanaman penuh + buah khas + kilau.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    if (cropId === 'bunga') ctx.quadraticCurveTo(cx + 5 * scale, baseY - 22 * scale, cx, baseY - 44 * scale);
    else if (cropId === 'labu') ctx.lineTo(cx, baseY - 18 * scale);
    else ctx.lineTo(cx, baseY - 28 * scale);
    ctx.stroke();
    const topY = cropId === 'bunga' ? baseY - 44 * scale : cropId === 'labu' ? baseY - 18 * scale : baseY - 28 * scale;
    drawLeaf(ctx, cx, topY + 10 * scale, 20 * scale, -0.6, crop.leaf);
    drawLeaf(ctx, cx, topY + 10 * scale, 20 * scale, -2.5, crop.leaf);
    if (cropId === 'tomat') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(cx - 12 * scale, baseY - 12 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 12 * scale, baseY - 10 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.arc(cx, baseY - 20 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-11, -14], [10, -16], [0, -6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * scale, baseY + dy * scale, 6.5 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff8a7a';
        ctx.beginPath();
        ctx.arc(cx + dx * scale - 2, baseY + dy * scale - 2, 2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.color;
      }
    } else if (cropId === 'wortel') {
      for (const a of [-1.0, -1.35, -1.75, -2.1]) drawLeaf(ctx, cx, topY + 4 * scale, 18 * scale, a, crop.leaf);
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.moveTo(cx - 6 * scale, baseY - 2 * scale);
      ctx.lineTo(cx + 6 * scale, baseY - 2 * scale);
      ctx.lineTo(cx, baseY + 12 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (cropId === 'labu') {
      drawLeaf(ctx, cx, baseY - 8 * scale, 24 * scale, -1.2, crop.leaf);
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(cx + 4 * scale, baseY - 6 * scale, 15 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97b00';
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(cx + 4 * scale, baseY - 16 * scale);
      ctx.lineTo(cx + 4 * scale, baseY + 4 * scale);
      ctx.stroke();
    } else if (cropId === 'bunga') {
      drawLeaf(ctx, cx, baseY - 20 * scale, 18 * scale, -0.5, crop.leaf);
      drawLeaf(ctx, cx, baseY - 20 * scale, 18 * scale, -2.6, crop.leaf);
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 13 * scale, topY + Math.sin(a) * 13 * scale, 6 * scale, 3.5 * scale, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a19';
      ctx.beginPath();
      ctx.arc(cx, topY, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Kilau "siap panen" — hanya di petak penuh, bukan ikon mini di kartu benih.
    if (scale >= 0.9) {
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + cx);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * tw})`;
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ SIAP ✦', cx, baseY - 52 * scale);
    }
  }
  ctx.restore();
}

function drawPest(ctx, cx, cy, t) {
  const wig = Math.sin(t * 8) * 2;
  ctx.fillStyle = '#58b368';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(cx - 12 + i * 8, cy + Math.sin(t * 8 + i) * 2 + wig * 0.3, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2f7d3a';
  ctx.beginPath();
  ctx.arc(cx + 20, cy + wig * 0.3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx + 22, cy - 2 + wig * 0.3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(cx + 22.5, cy - 2 + wig * 0.3, 1, 0, Math.PI * 2);
  ctx.fill();
}

function drawWell(ctx, rect, t) {
  const { cx, cy, r } = rect;
  ctx.fillStyle = '#8d8d8d';
  ctx.beginPath();
  ctx.arc(cx, cy + 6, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f6f6f';
  ctx.beginPath();
  ctx.arc(cx, cy + 6, r - 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7fb8';
  ctx.beginPath();
  ctx.arc(cx, cy + 6, r - 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - 5, cy + 1, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Atap kayu + tiang.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(cx - r - 2, cy - r - 8, 5, r + 4);
  ctx.fillRect(cx + r - 3, cy - r - 8, 5, r + 4);
  ctx.fillStyle = '#a34d2d';
  ctx.beginPath();
  ctx.moveTo(cx - r - 8, cy - r - 6);
  ctx.lineTo(cx, cy - r - 24);
  ctx.lineTo(cx + r + 8, cy - r - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUMUR', cx, cy + r + 12);
}

function drawWateringCan(ctx, x, y, scale, tilt, drops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Badan penyiram.
  ctx.fillStyle = '#4da3d8';
  rr(ctx, -16, -12, 32, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#3b8ac2';
  rr(ctx, -16, 2, 32, 10, 5);
  ctx.fill();
  // Pegangan.
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Moncong.
  ctx.strokeStyle = '#4da3d8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -18);
  ctx.stroke();
  ctx.fillStyle = '#2f6da3';
  ctx.beginPath();
  ctx.arc(31, -19, 4, 0, Math.PI * 2);
  ctx.fill();
  // Tetesan air.
  if (drops) {
    ctx.fillStyle = '#7cc4f0';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(34 + i * 4, -8 + i * 9, 2.5, 4, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- gambar utama ----

export function render(ctx, world, mouse) {
  const season = seasonOf(world);
  const t = world.elapsed;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Langit + rumput musim ini.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 54, VIEW_W, VIEW_H - 54);
  // Matahari / salju kecil sesuai musim.
  if (world.seasonIndex === 1) {
    ctx.fillStyle = '#ffdf4d';
    ctx.beginPath();
    ctx.arc(1220, 40, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.seasonIndex === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 137.5 + t * 12) % 1280);
      const sy = ((i * 89.3 + t * 26) % 480);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (world.seasonIndex === 0) {
    ctx.fillStyle = season.accent;
    for (let i = 0; i < 6; i++) {
      const px = 60 + i * 210 + Math.sin(t + i) * 8;
      ctx.beginPath();
      ctx.arc(px, 70 + (i % 2) * 320, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawGarden(ctx, world, season, t);
  drawLeftPanel(ctx, world, season, t);
  drawRightPanel(ctx, world);
  drawTopBar(ctx, world, season);
  drawBottomBar(ctx, world, season);

  // Penyiram di tangan (kursor) saat bermain.
  if (world.screen === 'play' && mouse.inside) {
    const hover = hitAt(world, mouse.x, mouse.y);
    const overPlant = hover.kind === 'plot' && world.plots[hover.index].crop && !isReady(world.plots[hover.index]);
    drawWateringCan(ctx, mouse.x + 8, mouse.y - 6, 1, overPlant ? -0.35 : -0.1, overPlant && world.water > 0);
    // Label kecil di bawah kursor.
    if (hover.kind === 'plot') {
      const plot = world.plots[hover.index];
      ctx.fillStyle = 'rgba(20,40,20,0.85)';
      rr(ctx, mouse.x + 14, mouse.y + 16, 132, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      const label = !plot.crop ? `Tanam ${CROPS[world.selectedSeed].name}` : isReady(plot) ? 'Klik: Panen!' : 'Klik: Siram';
      ctx.fillText(label, mouse.x + 20, mouse.y + 30);
    }
  }

  drawToasts(ctx, world);

  if (world.helpOpen) drawHelp(ctx);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'over') drawEnd(ctx, world);
  if (world.paused && world.screen === 'play') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan P untuk lanjut', VIEW_W / 2, VIEW_H / 2);
  }
}

function drawGarden(ctx, world, season, t) {
  const g = LAYOUT.garden;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  rr(ctx, g.x, g.y, g.w, g.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, g.x + 3, g.y + 3, g.w - 6, g.h - 6, 10);
  ctx.fill();

  for (let i = 0; i < 24; i++) {
    const plot = world.plots[i];
    const r = plotRect(i);
    const wet = plot.moisture > 0.25;
    ctx.fillStyle = wet ? '#5e3a1e' : season.soil;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    // Alur tanah.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 4) * k);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * k);
      ctx.stroke();
    }
    if (wet) {
      ctx.fillStyle = '#7cc4f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧', r.x + r.w - 6, r.y + 14);
    }
    if (plot.crop) {
      const stage = stageOf(plot);
      drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 10, 1, t);
      // Bilah tumbuh.
      const bw = r.w - 24;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 12, r.y + r.h - 8, bw, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = isReady(plot) ? '#ffd21f' : '#7ed957';
      rr(ctx, r.x + 12, r.y + r.h - 8, bw * Math.max(0.06, plot.growth), 5, 2.5);
      ctx.fill();
    }
    if (plot.pest) {
      drawPest(ctx, r.x + r.w / 2 - 6, r.y + 18, t);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ULAT! klik!', r.x + r.w / 2, r.y + 34);
    }
  }
  drawWell(ctx, wellRect(), t);
}

function drawLeftPanel(ctx, world, season, t) {
  const p = LAYOUT.leftPanel;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 BENIH', p.x + 10, p.y + 20);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#5a7a4a';
  ctx.fillText('klik kartu = pilih benih', p.x + 10, p.y + 36);

  for (let i = 0; i < 4; i++) {
    const crop = CROPS[CROP_ORDER[i]];
    const card = { x: p.x + 8, y: 104 + i * 62, w: p.w - 16, h: 56 };
    const selected = world.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#e8f7d8' : '#f4f1e6';
    rr(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#2f8f3a' : '#c9c2a8';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.stroke();
    // Ikon tanaman mini.
    drawPlant(ctx, crop.id, 3, card.x + 24, card.y + 46, 0.55, t);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, card.x + 44, card.y + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText(`Stok: ${world.seeds[crop.id]}  •  ${crop.seedPrice} koin`, card.x + 44, card.y + 34);
    ctx.fillStyle = crop.favoriteSeason === season.id ? '#b3541e' : '#777';
    ctx.font = '10px system-ui, sans-serif';
    const favName = SEASONS.find((s) => s.id === crop.favoriteSeason).name;
    ctx.fillText(`Panen ${previewValue(world, crop.id)} • Suka ${favName}`, card.x + 44, card.y + 49);
    if (selected) {
      ctx.fillStyle = '#2f8f3a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('✓ DIPILIH', card.x + card.w - 8, card.y + 18);
    }
  }

  // Penyiram + level air.
  const wy = p.y + 292;
  ctx.fillStyle = '#dcefff';
  rr(ctx, p.x + 8, wy, p.w - 16, 38, 8);
  ctx.fill();
  drawWateringCan(ctx, p.x + 28, wy + 22, 0.8, -0.15, false);
  ctx.fillStyle = '#1d4e79';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`AIR  ${world.water}/${10}`, p.x + 52, wy + 16);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  rr(ctx, p.x + 52, wy + 22, 96, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#4da3d8';
  rr(ctx, p.x + 52, wy + 22, 96 * (world.water / 10), 8, 4);
  ctx.fill();
}

function drawRightPanel(ctx, world) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 PANEN', p.x + 10, p.y + 20);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#5a7a4a';
  ctx.fillText('hasil panenmu', p.x + 10, p.y + 36);

  for (let i = 0; i < 4; i++) {
    const crop = CROPS[CROP_ORDER[i]];
    const y = 104 + i * 40;
    ctx.fillStyle = '#f4f1e6';
    rr(ctx, p.x + 8, y, p.w - 16, 34, 8);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(p.x + 24, y + 17, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.short, p.x + 38, y + 16);
    ctx.fillStyle = '#555';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`x ${world.harvest[crop.id]}`, p.x + p.w - 16, y + 16);
    ctx.textAlign = 'left';
  }
  const sy = 272;
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('Statistik kebun', p.x + 10, sy);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#333';
  const rows = [
    ['Ditanam', `${world.planted} tanaman`],
    ['Dipanen', `${world.harvested} (${world.harvestedValue} koin)`],
    ['Ulat diusir', `${world.pestShooed} ekor`],
    ['Dimakan ulat', `${world.pestEaten} tanaman`],
  ];
  rows.forEach(([label, value], i) => {
    ctx.fillStyle = '#555';
    ctx.fillText(label, p.x + 10, sy + 22 + i * 20);
    ctx.fillStyle = '#222';
    ctx.textAlign = 'right';
    ctx.fillText(value, p.x + p.w - 10, sy + 22 + i * 20);
    ctx.textAlign = 'left';
  });
}

function drawTopBar(ctx, world, season) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(24,52,18,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TAMAN EMBUN', 16, 24);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8a8';
  ctx.fillText('Kebun 4 Musim', 16, 42);

  // Koin + skor.
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath();
  ctx.arc(300, 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a19';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', 300, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${world.coins}`, 316, 28);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8a8';
  ctx.fillText('koin', 316, 43);
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath();
  ctx.arc(428, 22, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${world.score}`, 444, 28);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8a8';
  ctx.fillText('skor', 444, 43);

  // Kalender musim: 4 kotak musim + hari + tahun.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Hari ${seasonDay(world)}/${DAYS_PER_SEASON} • Tahun ${world.year}`, 560, 18);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8a8';
  ctx.fillText('kalender musim', 560, 34);
  SEASONS.forEach((s, i) => {
    const bx = 680 + i * 82;
    const current = i === world.seasonIndex;
    ctx.fillStyle = current ? s.accent : 'rgba(255,255,255,0.25)';
    rr(ctx, bx, 8, 76, 26, 7);
    ctx.fill();
    ctx.fillStyle = current ? '#222' : '#e8f2e0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name.toUpperCase(), bx + 38, 26);
    if (i < world.seasonIndex) {
      ctx.fillStyle = '#7ed957';
      ctx.fillText('✓', bx + 66, 26);
    }
  });
  // Bilah kemajuan musim.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 680, 40, 322, 6, 3);
  ctx.fill();
  ctx.fillStyle = season.accent;
  rr(ctx, 680, 40, 322 * (world.seasonTime / 60), 6, 3);
  ctx.fill();

  // Tombol kanan.
  const buttons = topButtons();
  for (const key of Object.keys(buttons)) {
    const btn = buttons[key];
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = key === 'sound' ? (world.muted ? 'Suara: OFF' : 'Suara: ON') : key === 'pause' ? (world.paused ? 'Lanjut' : 'Jeda') : btn.label;
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + 22);
  }
}

function drawBottomBar(ctx, world, season) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = 'rgba(24,52,18,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOKO BENIH', 16, 428);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8a8';
  ctx.fillText('klik: beli 1', 16, 446);
  ctx.fillText('fav: panen x1,5', 16, 462);

  for (const r of shopButtonRects()) {
    const crop = CROPS[r.crop];
    const afford = world.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#2f8f3a' : 'rgba(255,255,255,0.14)';
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 12, r.y + 19);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#d8f0c8';
    ctx.fillText(`${crop.seedPrice} koin  •  panen ${previewValue(world, crop.id)}`, r.x + 12, r.y + 36);
  }

  // Kemajuan tahun: 4 musim = 1 tahun.
  const px = 790;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TAHUN 1 • koin terbanyak menang!', px, 428);
  SEASONS.forEach((s, i) => {
    const sx = px + i * 52;
    ctx.fillStyle = i < world.seasonIndex || world.yearsDone > 0 ? s.accent : 'rgba(255,255,255,0.25)';
    rr(ctx, sx, 438, 46, 12, 6);
    ctx.fill();
  });
  ctx.fillStyle = '#bfe8a8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`Musim ${season.name} • tumbuh x${season.growth} • panen x${season.value}`, px, 466);

  // Sumur di pojok kebun — pengingat isi air.
  ctx.fillStyle = '#dcefff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('Air habis? Klik SUMUR pojok kebun.', 1030, 428);
  ctx.fillStyle = '#bfe8a8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('1-4 pilih benih • P jeda • M suara • R ulang', 1030, 446);
  ctx.fillText(`Panen: ${totalHarvestCount(world)} • Tahun selesai: ${world.yearsDone}`, 1030, 462);
}

function drawToasts(ctx, world) {
  const now = world.elapsed;
  const visible = world.toasts.filter((m) => now - m.at < 4);
  visible.forEach((m, i) => {
    const age = now - m.at;
    const alpha = age > 3 ? 4 - age : 1;
    ctx.fillStyle = `rgba(20,40,20,${0.85 * alpha})`;
    const w = ctx.measureText(m.text).width + 24;
    rr(ctx, VIEW_W / 2 - w / 2, 372 - i * 24, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.text, VIEW_W / 2, 386 - i * 24);
  });
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,30,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = { x: 340, y: 56, w: 600, h: 368 };
  ctx.fillStyle = '#fdfbf2';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#2f8f3a';
  ctx.lineWidth = 3;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.stroke();
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAMAN EMBUN', 640, 118);
  ctx.fillStyle = '#b3541e';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('— Kebun 4 Musim —', 640, 146);
  ctx.fillStyle = '#333';
  ctx.font = '15px system-ui, sans-serif';
  const lines = [
    'Tanam benih di 24 petak kebun, siram dengan penyiram,',
    'panen saat tanaman siap — sebelum 1 tahun berlalu.',
    'Musim berganti tiap 60 detik dan mengubah kecepatan',
    'tumbuh serta nilai panen. Usir ulat sebelum ia makan',
    'tanamanmu, dan isi air di sumur pojok kebun!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 182 + i * 22));
  ctx.fillStyle = '#2f8f3a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Tomat • Wortel • Labu • Bunga Matahari', 640, 306);
  const btn = startButtonRect();
  ctx.fillStyle = '#2f8f3a';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('MULAI BERKEBUN', 640, btn.y + 34);
  ctx.fillStyle = '#777';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Klik petak untuk menanam / menyiram / memanen', 640, 408);
}

function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(10,30,10,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = { x: 340, y: 48, w: 600, h: 392 };
  ctx.fillStyle = '#fdfbf2';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 3;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.stroke();
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANEN RAYA!', 640, 108);
  ctx.fillStyle = '#b3541e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('1 tahun berlalu — 4 musim sudah dilewati', 640, 136);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Koin akhir: ${world.coins}   •   Skor: ${world.score}`, 640, 180);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#333';
  const rows = [
    ['Tanaman ditanam', `${world.planted}`],
    ['Panen berhasil', `${world.harvested} tanaman • ${world.harvestedValue} koin`],
    ['Ulat diusir', `${world.pestShooed} ekor`],
    ['Tanaman dimakan ulat', `${world.pestEaten}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 216 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#555';
    ctx.fillText(label, 420, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#222';
    ctx.fillText(value, 860, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Tahun tercapai: 1  •  Main lagi dan kalahkan skormu!', 640, 336);
  const btn = restartButtonRect();
  ctx.fillStyle = '#2f8f3a';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('MAIN LAGI', 640, btn.y + 34);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,30,10,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const panel = { x: 390, y: 80, w: 500, h: 320 };
  ctx.fillStyle = '#fdfbf2';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.fillStyle = '#2c5d1e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Cara Bermain', 640, 120);
  ctx.fillStyle = '#333';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1. Pilih benih di panel kiri (atau tombol 1-4).',
    '2. Klik petak kosong untuk menanam.',
    '3. Klik tanaman untuk menyiram (air terbatas!).',
    '4. Klik tanaman siap panen (tanda ✦ SIAP ✦).',
    '5. Beli benih di Toko Benih bawah dengan koin.',
    '6. Klik ulat untuk mengusirnya sebelum makan.',
    '7. Klik SUMUR di pojok kebun untuk isi air.',
    '8. Musim berganti tiap 60 detik — tiap musim',
    '    mengubah kecepatan tumbuh & nilai panen.',
    '9. 1 tahun = 4 musim. Kumpulkan koin terbanyak!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 420, 152 + i * 22));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#777';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Klik di mana saja untuk menutup', 640, 382);
}

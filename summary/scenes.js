/* Nand2Tetris V2：共用發光／粒子引擎與 8 層故事化 Canvas 2D 場景 */
(() => {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const rgba = (rgb, a) => `rgba(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])},${a})`;
  const unitScale = (w, h) => clamp(Math.min(w >= 900 ? w * 0.62 : w * 0.92, w >= 900 ? h * 0.8 : h * 0.56) / 520, 0.52, 1.32);

  function rbox(ctx, x, y, w, h, r, fill, stroke, lw, glowCol, blur) {
    ctx.save();
    if (glowCol && blur) { ctx.shadowColor = glowCol; ctx.shadowBlur = blur; }
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.6; ctx.stroke(); }
    ctx.restore();
  }

  function orb(ctx, x, y, r, color, core) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, core || '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function txt(ctx, text, x, y, color, size, align, glowCol) {
    ctx.save();
    if (glowCol) { ctx.shadowColor = glowCol; ctx.shadowBlur = 10; }
    ctx.fillStyle = color || '#e2e8f0';
    ctx.font = `700 ${Math.round(size || 13)}px "JetBrains Mono", "PingFang TC", "Microsoft JhengHei", monospace`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y); ctx.restore();
  }

  function badge(ctx, text, x, y, accent, s) {
    const fs = Math.max(10, 12 * s);
    ctx.save();
    ctx.font = `700 ${Math.round(fs)}px "JetBrains Mono", "Microsoft JhengHei", monospace`;
    const bh = 24 * s, bw = ctx.measureText(text).width + 24 * s;
    rbox(ctx, x - bw / 2, y - bh / 2, bw, bh, bh / 2, 'rgba(6,10,20,0.78)', accent, 1.3, accent, 10);
    ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5); ctx.restore();
  }

  function lineGlow(ctx, x1, y1, x2, y2, color, lw, blur) {
    ctx.save();
    if (blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }

  function drawCube3D(ctx, x, y, w, h, d, accent, label, s, glowBlur) {
    ctx.save();
    if (glowBlur) { ctx.shadowColor = accent; ctx.shadowBlur = glowBlur; }
    ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(139,92,246,0.28)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d, y - d * 0.65); ctx.lineTo(x + w + d, y - d * 0.65); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(91,33,182,0.45)';
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + d, y - d * 0.65); ctx.lineTo(x + w + d, y + h - d * 0.65); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(20,16,44,0.92)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6 * s); ctx.fill(); ctx.stroke();
    ctx.restore();
    txt(ctx, label, x + w / 2, y + h / 2, '#f5f3ff', 13 * s, 'center', accent);
  }

  /* 全域環境光暈與穿梭流光特效 */
  window.N2T_FX = {
    drawAmbient(ctx, w, h, cx, cy, rgbA, rgbB, mix, t) {
      const rgb = [lerp(rgbA[0], rgbB[0], mix), lerp(rgbA[1], rgbB[1], mix), lerp(rgbA[2], rgbB[2], mix)];
      ctx.fillStyle = '#05070e'; ctx.fillRect(0, 0, w, h);
      const rad = Math.max(w, h) * 0.72 * (1 + 0.04 * Math.sin(t * 1.1));
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
      grad.addColorStop(0, rgba(rgb, 0.24)); grad.addColorStop(0.42, rgba(rgb, 0.08)); grad.addColorStop(1, 'rgba(5,7,14,0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const seed = i * 137.5;
        const px = ((seed * 19 + t * (8 + (i % 5) * 4)) % (w + 40)) - 20;
        const py = ((seed * 31 + Math.sin(t * 0.6 + i) * 28) % (h + 40) + h + 40) % (h + 40) - 20;
        ctx.fillStyle = rgba(rgb, clamp(0.14 + 0.18 * Math.sin(t * 1.7 + i), 0.05, 0.4));
        ctx.beginPath(); ctx.arc(px, py, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      return rgb;
    },

    drawWarp(ctx, w, h, cx, cy, prog, dir, rgb) {
      const intensity = Math.sin(clamp(prog, 0, 1) * Math.PI);
      if (intensity <= 0.01) return;
      const maxR = Math.hypot(w, h) * 0.78;
      ctx.save();
      for (let i = 0; i < 34; i++) {
        const ang = (i / 34) * Math.PI * 2 + (i % 3) * 0.04;
        const phase = ((prog * 1.45 * dir + (i * 0.17)) % 1 + 1) % 1;
        const r1 = 36 + phase * maxR * 0.65;
        const r2 = r1 + (70 + (i % 4) * 35) * intensity;
        const x1 = cx + Math.cos(ang) * r1, y1 = cy + Math.sin(ang) * r1;
        const x2 = cx + Math.cos(ang) * r2, y2 = cy + Math.sin(ang) * r2;
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, rgba(rgb, 0));
        g.addColorStop(0.5, rgba(rgb, 0.55 * intensity));
        g.addColorStop(1, `rgba(255,255,255,${0.7 * intensity})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.2 + (i % 3) * 0.7;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      orb(ctx, cx, cy, 120 * intensity, rgba(rgb, 0.42 * intensity), `rgba(255,255,255,${0.55 * intensity})`);
      ctx.restore();
    },
  };

  /* 8 個故事化發光場景 */
  window.N2T_SCENES = {
    /* L0: 暖琥珀金 #f59e0b — 電源插座、電弧火花、交流正弦波整流成 5V/0V 方波 */
    power(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const GOLD = '#f59e0b', WARM = '#fde68a';
      const sx = cx - 220 * s, rectX = cx - 28 * s, endX = cx + 235 * s;

      /* 具象發光電源插座 */
      rbox(ctx, sx - 38 * s, cy - 52 * s, 76 * s, 104 * s, 16 * s, 'rgba(30,20,8,0.88)', GOLD, 2, GOLD, 22);
      rbox(ctx, sx - 16 * s, cy - 26 * s, 8 * s, 26 * s, 3 * s, '#09090b', WARM, 1.4);
      rbox(ctx, sx + 8 * s, cy - 26 * s, 8 * s, 26 * s, 3 * s, '#09090b', WARM, 1.4);
      ctx.beginPath(); ctx.arc(sx, cy + 20 * s, 9 * s, Math.PI, 0);
      ctx.lineTo(sx + 9 * s, cy + 29 * s); ctx.lineTo(sx - 9 * s, cy + 29 * s); ctx.closePath();
      ctx.fillStyle = '#09090b'; ctx.fill(); ctx.strokeStyle = WARM; ctx.lineWidth = 1.4; ctx.stroke();

      /* 電弧火花 */
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 16; ctx.strokeStyle = WARM; ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) {
        ctx.beginPath();
        let ax = sx + 38 * s, ay = cy + (a - 1) * 18 * s;
        ctx.moveTo(ax, ay);
        for (let k = 1; k <= 5; k++) {
          ax += 9 * s;
          ay += Math.sin(t * 22 + a * 7 + k * 5) * 9 * s;
          ctx.lineTo(ax, ay);
        }
        ctx.stroke();
      }
      ctx.restore();

      /* 交流正弦波 → 整流器 */
      const acStart = sx + 48 * s, acEnd = rectX - 30 * s, amp = 56 * s;
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.strokeStyle = GOLD; ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 70; i++) {
        const u = i / 70, x = lerp(acStart, acEnd, u);
        const y = cy + Math.sin(u * Math.PI * 5 - t * 5.2) * amp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();

      /* 整流模組 */
      rbox(ctx, rectX - 30 * s, cy - 64 * s, 60 * s, 128 * s, 12 * s, 'rgba(245,158,11,0.14)', WARM, 2, GOLD, 24);
      txt(ctx, '整流', rectX, cy - 10 * s, WARM, 13 * s, 'center', GOLD);
      txt(ctx, '門檻', rectX, cy + 12 * s, GOLD, 11 * s);

      /* 5V / 0V 方波與脈衝粒子 */
      const dcStart = rectX + 32 * s, dcEnd = endX - 24 * s;
      const hiY = cy - 48 * s, loY = cy + 48 * s;
      ctx.save(); ctx.setLineDash([5, 6]);
      lineGlow(ctx, dcStart, hiY, dcEnd, hiY, 'rgba(253,230,138,0.28)', 1);
      lineGlow(ctx, dcStart, loY, dcEnd, loY, 'rgba(245,158,11,0.22)', 1);
      ctx.restore();

      const steps = 10, stepW = (dcEnd - dcStart) / steps;
      const shift = Math.floor(t * 4 + p * 6);
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 18; ctx.strokeStyle = WARM; ctx.lineWidth = 3;
      ctx.beginPath();
      let prevBit = 1;
      for (let i = 0; i < steps; i++) {
        const bit = ((i + shift) * 7 + (i % 2)) % 3 === 0 ? 0 : 1;
        const x1 = dcStart + i * stepW, x2 = x1 + stepW, y = bit ? hiY : loY;
        if (i === 0) ctx.moveTo(x1, y);
        else { if (bit !== prevBit) ctx.lineTo(x1, y); ctx.lineTo(x1, y); }
        ctx.lineTo(x2, y);
        prevBit = bit;
      }
      ctx.stroke(); ctx.restore();

      /* 湧向中央的脈衝粒子 */
      for (let k = 0; k < 7; k++) {
        const u = (k / 7 + t * 0.42 + p * 0.5) % 1;
        const px = lerp(dcStart, endX, u);
        const py = lerp(u > 0.7 ? cy : (k % 2 ? hiY : loY), cy, smooth(0.65, 1, u));
        orb(ctx, px, py, 11 * s, GOLD, '#ffffff');
      }
      orb(ctx, endX, cy, (22 + 8 * p) * s, GOLD, '#fffbeb');

      txt(ctx, '5V [1]', dcEnd + 4 * s, hiY - 16 * s, WARM, 11 * s, 'right');
      txt(ctx, '0V [0]', dcEnd + 4 * s, loY + 16 * s, GOLD, 11 * s, 'right');
      badge(ctx, '插座 ~110V AC', sx, cy + 78 * s, GOLD, s);
      badge(ctx, '數位脈衝 5V / 0V', (dcStart + dcEnd) / 2, cy + 88 * s, WARM, s);
    },

    /* L1: 電光青 #06b6d4 — NAND 晶片核心 → PCB 走線 → RAM16K 矩陣與軟體模擬掃描波紋 */
    gates(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const CYAN = '#06b6d4', ICE = '#67e8f9';
      const chipX = cx - 195 * s, midX = cx - 45 * s;

      /* NAND 晶片核心與針腳 */
      for (let i = -2; i <= 2; i++) {
        lineGlow(ctx, chipX + i * 16 * s, cy - 54 * s, chipX + i * 16 * s, cy - 40 * s, ICE, 2.2, 6);
        lineGlow(ctx, chipX + i * 16 * s, cy + 40 * s, chipX + i * 16 * s, cy + 54 * s, ICE, 2.2, 6);
      }
      rbox(ctx, chipX - 48 * s, cy - 40 * s, 96 * s, 80 * s, 12 * s, 'rgba(8,36,48,0.92)', CYAN, 2.2, CYAN, 24);
      orb(ctx, chipX, cy, 34 * s, 'rgba(6,182,212,0.35)', 'rgba(103,232,249,0.2)');
      txt(ctx, 'NAND', chipX, cy - 6 * s, '#ecfeff', 16 * s, 'center', CYAN);
      txt(ctx, '萬用邏輯閘', chipX, cy + 16 * s, ICE, 10 * s);

      /* PCB 走線與中繼閘門 */
      const gates = ['NOT', 'AND', 'MUX', 'ALU'];
      const ramX = cx + 48 * s, ramY = cy - 92 * s, cols = 10, rows = 7, cell = 19 * s;
      const ramW = cols * cell, ramH = rows * cell;
      gates.forEach((name, i) => {
        const ny = cy - 78 * s + i * 52 * s;
        const on = p >= i * 0.16;
        ctx.save();
        ctx.strokeStyle = on ? CYAN : 'rgba(6,182,212,0.22)';
        ctx.lineWidth = on ? 2.2 : 1.3;
        if (on) { ctx.shadowColor = CYAN; ctx.shadowBlur = 10; }
        ctx.beginPath();
        ctx.moveTo(chipX + 48 * s, cy);
        ctx.bezierCurveTo(chipX + 86 * s, cy, midX - 52 * s, ny, midX - 30 * s, ny);
        ctx.moveTo(midX + 30 * s, ny);
        ctx.lineTo(ramX - 10 * s, ny);
        ctx.stroke(); ctx.restore();
        if (on) {
          const u = (t * 0.7 + i * 0.23) % 1;
          orb(ctx, lerp(midX + 30 * s, ramX - 10 * s, u), ny, 7 * s, CYAN, '#fff');
        }
        rbox(ctx, midX - 30 * s, ny - 15 * s, 60 * s, 30 * s, 7 * s,
          on ? 'rgba(6,182,212,0.2)' : 'rgba(15,23,42,0.8)', on ? ICE : 'rgba(148,163,184,0.25)', 1.5, on ? CYAN : null, 10);
        txt(ctx, name, midX, ny, on ? '#ecfeff' : '#64748b', 11 * s);
      });

      /* RAM16K 記憶矩陣 */
      rbox(ctx, ramX - 10 * s, ramY - 26 * s, ramW + 20 * s, ramH + 40 * s, 14 * s,
        'rgba(6,22,34,0.9)', CYAN, 1.8, CYAN, 18);
      txt(ctx, 'RAM 16K 記憶矩陣', ramX + ramW / 2, ramY - 10 * s, ICE, 11 * s, 'center', CYAN);
      const litCells = Math.floor(cols * rows * (0.18 + 0.82 * p));
      const scanU = (t * 0.42) % 1;
      const scanX = ramX + scanU * ramW;
      for (let i = 0; i < cols * rows; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const bx = ramX + c * cell, by = ramY + 6 * s + r * cell;
        const nearScan = Math.abs(bx + cell / 2 - scanX) < cell * 1.1;
        const on = i < litCells;
        const fill = nearScan ? '#67e8f9' : on ? 'rgba(6,182,212,0.34)' : 'rgba(148,163,184,0.08)';
        rbox(ctx, bx + 2, by + 2, cell - 4, cell - 4, 3 * s, fill, on ? 'rgba(103,232,249,0.5)' : null, 1);
      }

      /* 軟體模擬掃描光波 */
      const sg = ctx.createLinearGradient(scanX - 24 * s, ramY, scanX + 8 * s, ramY);
      sg.addColorStop(0, 'rgba(6,182,212,0)');
      sg.addColorStop(0.85, 'rgba(103,232,249,0.45)');
      sg.addColorStop(1, 'rgba(255,255,255,0.9)');
      ctx.fillStyle = sg;
      ctx.fillRect(scanX - 24 * s, ramY + 4 * s, 32 * s, ramH + 4 * s);

      badge(ctx, 'SIMULATION OK · 先軟體模擬再實作', cx + 18 * s, cy + 124 * s, ICE, s);
    },

    /* L2: 科技藍 #3b82f6 — Hack CPU 核心、A/D/M 三能量暫存器、高速匯流排光封包與 16-bit 指令 */
    cpu(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const BLUE = '#3b82f6', SKY = '#93c5fd';

      /* 頂部 16-bit 指令流 */
      const bits = (Math.floor(t * 2.4 + p * 6) % 2 === 0) ? '1110110001010010' : '0100000000000000';
      const bitY = cy - 154 * s;
      rbox(ctx, cx - 178 * s, bitY - 19 * s, 356 * s, 38 * s, 10 * s, 'rgba(10,20,44,0.88)', BLUE, 1.6, BLUE, 16);
      for (let i = 0; i < 16; i++) {
        const bx = cx - 154 * s + i * 20.5 * s;
        const isOne = bits[i] === '1';
        txt(ctx, bits[i], bx, bitY, isOne ? '#ffffff' : '#475569', 14 * s, 'center', isOne ? BLUE : null);
      }
      txt(ctx, '16-BIT INSTRUCTION STREAM', cx, bitY - 28 * s, SKY, 10.5 * s);

      /* CPU 外框與 ALU 六角核心 */
      rbox(ctx, cx - 220 * s, cy - 104 * s, 440 * s, 224 * s, 18 * s, 'rgba(8,15,34,0.72)', 'rgba(59,130,246,0.42)', 1.5);
      const regs = [
        { k: 'A 定址', sub: '0x4000', x: cx - 148 * s, y: cy - 46 * s },
        { k: 'D 運算', sub: '0x002A', x: cx - 148 * s, y: cy + 56 * s },
        { k: 'M 記憶', sub: 'RAM[A]', x: cx + 148 * s, y: cy - 46 * s },
        { k: 'PC 計數', sub: '0x' + String(Math.floor(p * 128 + t * 4) % 256).padStart(4, '0'), x: cx + 148 * s, y: cy + 56 * s },
      ];
      const aluX = cx, aluY = cy + 6 * s;

      /* 高速匯流排與光封包 */
      const routes = [
        [regs[0].x, regs[0].y, aluX, aluY],
        [regs[1].x, regs[1].y, aluX, aluY],
        [aluX, aluY, regs[2].x, regs[2].y],
        [aluX, aluY, regs[3].x, regs[3].y],
        [regs[0].x, regs[0].y, regs[2].x, regs[2].y],
      ];
      routes.forEach(([x1, y1, x2, y2], i) => {
        lineGlow(ctx, x1, y1, x2, y2, 'rgba(59,130,246,0.38)', 2.4, 8);
        const u = (t * 0.75 + p * 1.4 + i * 0.21) % 1;
        orb(ctx, lerp(x1, x2, u), lerp(y1, y2, u), 9 * s, BLUE, '#ffffff');
      });

      /* 繪製 ALU 六角能量核 */
      ctx.save(); ctx.shadowColor = BLUE; ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(37,99,235,0.28)'; ctx.strokeStyle = SKY; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = aluX + Math.cos(a) * 48 * s, py = aluY + Math.sin(a) * 48 * s;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      txt(ctx, 'ALU', aluX, aluY - 6 * s, '#ffffff', 17 * s, 'center', BLUE);
      txt(ctx, 'D + M', aluX, aluY + 14 * s, SKY, 11 * s);

      /* 三座能量暫存器 + PC */
      const phase = Math.floor((t * 1.2 + p * 3) % 3);
      regs.forEach((r, i) => {
        const hi = i === phase || i === 0;
        rbox(ctx, r.x - 56 * s, r.y - 30 * s, 112 * s, 60 * s, 12 * s,
          hi ? 'rgba(59,130,246,0.24)' : 'rgba(15,23,42,0.9)', hi ? SKY : BLUE, 1.8, hi ? BLUE : null, 18);
        const fillW = (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.5 + i))) * 88 * s;
        rbox(ctx, r.x - 44 * s, r.y + 14 * s, fillW, 5 * s, 3 * s, SKY, null, 0, BLUE, 8);
        txt(ctx, r.k, r.x, r.y - 11 * s, '#eff6ff', 13 * s, 'center', BLUE);
        txt(ctx, r.sub, r.x, r.y + 4 * s, SKY, 10.5 * s);
      });

      const cycle = ['FETCH 取指', 'DECODE 解碼', 'EXECUTE 執行'][phase];
      badge(ctx, 'HACK CPU CYCLE · ' + cycle, cx, cy + 148 * s, SKY, s);
    },

    /* L3: 駭客翠綠 #10b981 — 二進位光雨穿過 Assembler 稜鏡折射成清晰組語 */
    asm(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const GRN = '#10b981', MINT = '#6ee7b7';
      const prismX = cx - 18 * s;

      /* 左側密集二進位光雨 */
      const rainCols = 8;
      for (let c = 0; c < rainCols; c++) {
        const rx = cx - 235 * s + c * 22 * s;
        for (let r = 0; r < 11; r++) {
          const yOff = ((r * 28 + t * (46 + (c % 3) * 18)) % 280) - 140;
          const ry = cy + yOff * s;
          const bit = ((c * 13 + r * 7 + Math.floor(t * 3)) % 2) ? '1' : '0';
          const alpha = clamp(1 - Math.abs(yOff) / 145, 0.1, 0.85);
          txt(ctx, bit, rx, ry, `rgba(16,185,129,${alpha.toFixed(2)})`, 12 * s, 'center', r === 0 ? GRN : null);
        }
      }
      /* 匯聚光束至稜鏡 */
      for (let i = -2; i <= 2; i++) {
        lineGlow(ctx, cx - 80 * s, cy + i * 34 * s, prismX - 38 * s, cy, 'rgba(16,185,129,0.45)', 1.8, 10);
      }

      /* 中央 Assembler 晶體稜鏡 */
      ctx.save(); ctx.shadowColor = GRN; ctx.shadowBlur = 28;
      const pg = ctx.createLinearGradient(prismX - 42 * s, cy - 64 * s, prismX + 42 * s, cy + 64 * s);
      pg.addColorStop(0, 'rgba(110,231,183,0.34)');
      pg.addColorStop(0.5, 'rgba(16,185,129,0.16)');
      pg.addColorStop(1, 'rgba(5,46,22,0.88)');
      ctx.fillStyle = pg; ctx.strokeStyle = MINT; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(prismX, cy - 72 * s);
      ctx.lineTo(prismX + 52 * s, cy);
      ctx.lineTo(prismX, cy + 72 * s);
      ctx.lineTo(prismX - 52 * s, cy);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      txt(ctx, 'ASM', prismX, cy - 8 * s, '#ecfdf5', 16 * s, 'center', GRN);
      txt(ctx, '稜鏡', prismX, cy + 14 * s, MINT, 11 * s);

      /* 右側折射展開成發光人類組語 */
      const cmds = [
        ['@SCREEN', '16384 螢幕位址'],
        ['D=A', '載入指標'],
        ['@i', '變數符號'],
        ['M=D', '寫入記憶體'],
        ['@LOOP', '跳躍標籤'],
        ['0;JMP', '無條件跳轉'],
      ];
      const activeCnt = clamp(Math.ceil((0.2 + 0.85 * p) * cmds.length), 1, cmds.length);
      cmds.forEach(([op, note], i) => {
        const y = cy - 110 * s + i * 44 * s;
        const tx = cx + 145 * s, on = i < activeCnt;
        lineGlow(ctx, prismX + 44 * s, cy, tx - 82 * s, y, on ? 'rgba(110,231,183,0.55)' : 'rgba(16,185,129,0.12)', on ? 1.8 : 1, on ? 10 : 0);
        rbox(ctx, tx - 82 * s, y - 16 * s, 178 * s, 32 * s, 8 * s,
          on ? 'rgba(16,185,129,0.18)' : 'rgba(10,18,24,0.65)', on ? MINT : 'rgba(148,163,184,0.2)', 1.5, on ? GRN : null, 12);
        txt(ctx, op, tx - 68 * s, y, on ? '#ffffff' : '#64748b', 13 * s, 'left', on ? GRN : null);
        txt(ctx, note, tx + 86 * s, y, on ? MINT : '#475569', 10 * s, 'right');
      });

      badge(ctx, '二進位光雨 → 符號表解碼 → 人類組語', cx, cy + 150 * s, MINT, s);
    },

    /* L4: 霓虹紫 #8b5cf6 — 立體堆疊方塊 push 7 / push 8 → add 碰撞爆光融合 15 → pop 飛升 */
    vm(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const VIO = '#8b5cf6', LIL = '#c4b5fd';
      const sx = cx - 96 * s, sw = 128 * s, baseY = cy + 108 * s, bh = 42 * s, d = 14 * s;

      /* Stack 槽玻璃軌道 */
      ctx.save(); ctx.shadowColor = VIO; ctx.shadowBlur = 16; ctx.strokeStyle = LIL; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, baseY - 210 * s); ctx.lineTo(sx - 12 * s, baseY + 10 * s);
      ctx.lineTo(sx + sw + 22 * s, baseY + 10 * s); ctx.lineTo(sx + sw + 22 * s, baseY - 210 * s);
      ctx.stroke(); ctx.restore();
      txt(ctx, 'STACK 堆疊槽', sx + sw / 2, baseY + 30 * s, LIL, 11.5 * s);

      /* 連續敘事階段：融合滾動進度與慢速微動畫確保停駐也生動 */
      const phase = (p * 0.85 + ((t * 0.14) % 1) * 0.15) % 1;
      let spY = baseY - bh;
      let stateTag = 'push 7 · push 8';

      if (phase < 0.45) {
        const u1 = smooth(0.0, 0.22, phase);
        const u2 = smooth(0.18, 0.42, phase);
        drawCube3D(ctx, sx, lerp(baseY - 220 * s, baseY - bh, u1), sw, bh - 4 * s, d, VIO, 'push 7', s, 16);
        if (phase > 0.15) {
          drawCube3D(ctx, sx, lerp(baseY - 240 * s, baseY - bh * 2 - 4 * s, u2), sw, bh - 4 * s, d, '#a78bfa', 'push 8', s, 18);
          spY = baseY - bh * 2 - 12 * s;
        }
      } else if (phase < 0.72) {
        const u = smooth(0.45, 0.72, phase);
        stateTag = 'add → 7 + 8 = 15';
        const meetY = baseY - bh * 1.45;
        if (u < 0.45) {
          const m = u / 0.45;
          drawCube3D(ctx, sx, lerp(baseY - bh, meetY, m), sw, bh - 4 * s, d, VIO, '7', s, 20);
          drawCube3D(ctx, sx, lerp(baseY - bh * 2 - 4 * s, meetY, m), sw, bh - 4 * s, d, LIL, '8', s, 20);
        } else {
          const burst = (u - 0.45) / 0.55;
          ctx.save(); ctx.strokeStyle = `rgba(196,181,253,${(1 - burst).toFixed(2)})`;
          ctx.lineWidth = 3; ctx.beginPath();
          ctx.arc(sx + sw / 2, meetY + bh / 2, (24 + burst * 92) * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          orb(ctx, sx + sw / 2, meetY + bh / 2, (46 * (1 - burst * 0.5)) * s, VIO, '#ffffff');
          drawCube3D(ctx, sx, baseY - bh, sw, bh - 4 * s, d, '#e879f9', '15', s, 28);
        }
        spY = baseY - bh - 12 * s;
      } else {
        const u = smooth(0.72, 1.0, phase);
        stateTag = 'pop 15 ↑ 飛升輸出';
        const flyY = lerp(baseY - bh, baseY - 255 * s, u);
        lineGlow(ctx, sx + sw / 2, baseY - bh, sx + sw / 2, flyY + bh, 'rgba(232,121,249,0.6)', 3, 16);
        drawCube3D(ctx, sx, flyY, sw, bh - 4 * s, d, '#e879f9', '15  ↑', s, 26);
        spY = baseY - 12 * s;
      }
      txt(ctx, 'SP →', sx - 26 * s, spY, LIL, 12 * s, 'right', VIO);

      /* 右側 Call Frame 指標面板 */
      const fx = cx + 148 * s;
      rbox(ctx, fx - 76 * s, cy - 92 * s, 152 * s, 186 * s, 14 * s, 'rgba(18,12,38,0.84)', 'rgba(139,92,246,0.45)', 1.5);
      txt(ctx, 'CALL FRAME', fx, cy - 68 * s, LIL, 11 * s);
      ['LCL · 區域變數', 'ARG · 函式參數', 'THIS · 物件指標', 'THAT · 陣列基底'].forEach((lbl, i) => {
        const y = cy - 30 * s + i * 36 * s, hi = i === Math.floor(t * 1.4) % 4;
        rbox(ctx, fx - 64 * s, y - 13 * s, 128 * s, 26 * s, 7 * s,
          hi ? 'rgba(139,92,246,0.3)' : 'rgba(148,163,184,0.06)', hi ? LIL : null, 1.3);
        txt(ctx, lbl, fx, y, hi ? '#ffffff' : '#94a3b8', 10.5 * s);
      });

      badge(ctx, 'VM STACK · ' + stateTag, cx, cy + 162 * s, LIL, s);
    },

    /* L5: 紫紅金 #ec4899 / #fbbf24 — AST 語法樹綻放與現代語言光環星體 */
    compiler(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const PINK = '#ec4899', GOLD = '#fbbf24', ROSE = '#f9a8d4';
      const rootX = cx, rootY = cy + 128 * s, trunkTopY = cy + 28 * s;

      /* Jack Compiler 發光主幹與 AST 分支 */
      lineGlow(ctx, rootX, rootY, rootX, trunkTopY, GOLD, 4, 18);
      const ast = [
        { x: cx - 108 * s, y: cy - 18 * s, l: 'while (x)' },
        { x: cx, y: cy - 38 * s, l: 'AST · 語法樹' },
        { x: cx + 108 * s, y: cy - 18 * s, l: 'do draw()' },
      ];
      ast.forEach((n, i) => {
        ctx.save(); ctx.strokeStyle = i === 1 ? GOLD : PINK; ctx.lineWidth = 2.2;
        ctx.shadowColor = PINK; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(rootX, trunkTopY);
        ctx.quadraticCurveTo(rootX, n.y + 24 * s, n.x, n.y); ctx.stroke(); ctx.restore();
        const u = (t * 0.65 + i * 0.3) % 1;
        orb(ctx, lerp(rootX, n.x, u), lerp(trunkTopY, n.y, u), 7 * s, GOLD, '#fff');
        rbox(ctx, n.x - 52 * s, n.y - 16 * s, 104 * s, 32 * s, 16 * s, 'rgba(30,10,28,0.9)', i === 1 ? GOLD : PINK, 1.8, PINK, 14);
        txt(ctx, n.l, n.x, n.y, '#fdf2f8', 11 * s);
      });
      rbox(ctx, rootX - 74 * s, rootY - 18 * s, 148 * s, 36 * s, 18 * s, 'rgba(236,72,153,0.2)', GOLD, 2, GOLD, 18);
      txt(ctx, 'Jack Compiler', rootX, rootY, '#fffbeb', 12.5 * s, 'center', GOLD);

      /* 三座現代語言星體 */
      const stars = [
        { x: cx - 168 * s, y: cy - 118 * s, name: 'C++ / Rust', sub: '原生高速光束', col: GOLD },
        { x: cx, y: cy - 144 * s, name: 'Python', sub: '直譯動態軌道', col: PINK },
        { x: cx + 168 * s, y: cy - 118 * s, name: 'Lean 4', sub: '形式數學證明', col: '#c084fc' },
      ];
      stars.forEach((st, i) => {
        const on = p >= i * 0.22;
        lineGlow(ctx, ast[i].x, ast[i].y - 16 * s, st.x, st.y + 26 * s, on ? st.col : 'rgba(236,72,153,0.18)', on ? 2.2 : 1, on ? 12 : 0);
        orb(ctx, st.x, st.y, (on ? 44 : 26) * s, on ? st.col : 'rgba(236,72,153,0.2)', '#ffffff');
        /* 星體獨特光環幾何 */
        ctx.save(); ctx.translate(st.x, st.y); ctx.strokeStyle = st.col; ctx.lineWidth = 1.6;
        if (i === 0) {
          lineGlow(ctx, -38 * s, 16 * s, 38 * s, -16 * s, GOLD, 2.2, 12);
          lineGlow(ctx, -32 * s, -18 * s, 32 * s, 18 * s, ROSE, 1.8, 10);
        } else if (i === 1) {
          ctx.rotate(t * 0.5); ctx.beginPath(); ctx.ellipse(0, 0, 44 * s, 17 * s, 0.35, 0, Math.PI * 2); ctx.stroke();
          orb(ctx, Math.cos(t * 2.2) * 42 * s, Math.sin(t * 2.2) * 16 * s, 6 * s, GOLD, '#fff');
        } else {
          ctx.rotate(-t * 0.4); ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            k === 0 ? ctx.moveTo(Math.cos(a) * 32 * s, Math.sin(a) * 32 * s) : ctx.lineTo(Math.cos(a) * 32 * s, Math.sin(a) * 32 * s);
          }
          ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
        txt(ctx, st.name, st.x, st.y - 46 * s, '#ffffff', 13 * s, 'center', st.col);
        txt(ctx, st.sub, st.x, st.y + 42 * s, ROSE, 10.5 * s);
      });
    },

    /* L6: 復古螢光綠 #22c55e — 雷射掃描點亮經典 Pong 螢幕 ＋ 下方 Memory Heap 動態光條 */
    os(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const PHOS = '#22c55e', LIME = '#86efac';
      const sw = 380 * s, sh = 200 * s, sx = cx - sw / 2, sy = cy - 134 * s;

      /* CRT 復古螢幕外框與掃描線背景 */
      rbox(ctx, sx - 10 * s, sy - 10 * s, sw + 20 * s, sh + 20 * s, 16 * s, 'rgba(4,20,10,0.92)', PHOS, 2.2, PHOS, 22);
      rbox(ctx, sx, sy, sw, sh, 8 * s, '#031208', 'rgba(34,197,94,0.45)', 1.2);
      ctx.save(); ctx.strokeStyle = 'rgba(34,197,94,0.08)'; ctx.lineWidth = 1;
      for (let y = sy + 6; y < sy + sh; y += 6 * s) { ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sw, y); ctx.stroke(); }
      ctx.restore();

      /* 中線與比分 */
      ctx.save(); ctx.setLineDash([6 * s, 6 * s]);
      lineGlow(ctx, cx, sy + 12 * s, cx, sy + sh - 12 * s, 'rgba(134,239,172,0.45)', 2);
      ctx.restore();
      txt(ctx, '03', cx - 34 * s, sy + 28 * s, LIME, 20 * s, 'center', PHOS);
      txt(ctx, '02', cx + 34 * s, sy + 28 * s, LIME, 20 * s, 'center', PHOS);

      /* 動態 Pong 球拍與反彈光球 */
      const cycle = (t * 0.55 + p * 1.2) % 2;
      const bxFrac = cycle < 1 ? cycle : 2 - cycle;
      const byFrac = 0.5 + 0.36 * Math.sin(t * 2.4 + p * 5);
      const bx = lerp(sx + 34 * s, sx + sw - 34 * s, bxFrac);
      const by = lerp(sy + 18 * s, sy + sh - 18 * s, byFrac);
      const lpY = clamp(by - 24 * s, sy + 10 * s, sy + sh - 58 * s);
      const rpY = clamp(sy + sh * (0.5 + 0.25 * Math.cos(t * 1.9)) - 24 * s, sy + 10 * s, sy + sh - 58 * s);
      rbox(ctx, sx + 18 * s, lpY, 10 * s, 48 * s, 3 * s, LIME, null, 0, PHOS, 14);
      rbox(ctx, sx + sw - 28 * s, rpY, 10 * s, 48 * s, 3 * s, LIME, null, 0, PHOS, 14);
      for (let k = 4; k >= 1; k--) {
        const tx = bx - (cycle < 1 ? 1 : -1) * k * 9 * s;
        rbox(ctx, tx - 4 * s, by - 4 * s, 8 * s, 8 * s, 2, `rgba(34,197,94,${(0.38 - k * 0.08).toFixed(2)})`);
      }
      rbox(ctx, bx - 6 * s, by - 6 * s, 12 * s, 12 * s, 3 * s, '#ffffff', LIME, 1.5, PHOS, 18);

      /* 雷射掃描線 */
      const scanY = sy + ((t * 0.38) % 1) * sh;
      lineGlow(ctx, sx + 2, scanY, sx + sw - 2, scanY, 'rgba(134,239,172,0.85)', 2, 12);

      /* 下方 Memory Heap 動態配置光條 */
      const hy = cy + 104 * s, hw = sw, hh = 34 * s;
      txt(ctx, 'MEMORY HEAP · Memory.alloc() 動態配置', cx, hy - 14 * s, LIME, 11 * s);
      rbox(ctx, sx, hy, hw, hh, 8 * s, 'rgba(4,20,10,0.88)', 'rgba(34,197,94,0.45)', 1.4);
      const dyn = 0.08 * Math.sin(t * 2.2 + p * 4);
      const segs = [
        ['OS', 0.18, 'rgba(34,197,94,0.55)'],
        ['Screen', 0.28 + dyn, 'rgba(74,222,128,0.45)'],
        ['Pong Obj', 0.22 - dyn * 0.5, 'rgba(134,239,172,0.38)'],
        ['Free Heap', 0.32 - dyn * 0.5, 'rgba(34,197,94,0.12)'],
      ];
      let curX = sx + 4 * s;
      segs.forEach(([name, ratio, col]) => {
        const bw = (hw - 8 * s) * ratio - 3 * s;
        rbox(ctx, curX, hy + 4 * s, Math.max(20 * s, bw), hh - 8 * s, 5 * s, col, PHOS, 1);
        txt(ctx, name, curX + bw / 2, hy + hh / 2, '#ecfdf5', 10 * s);
        curX += bw + 4 * s;
      });
      badge(ctx, 'Jack OS · 螢幕像素驅動 ＋ 堆積記憶體管理', cx, hy + 58 * s, LIME, s);
    },

    /* L7: 虹彩青紫 #38bdf8 / #a855f7 — 3D 無限透視霓虹網格星空 ＋ 懸浮微光網頁卡片 ＋ HTML 門戶 */
    html(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h);
      const CYAN = '#38bdf8', PURP = '#a855f7';
      const horizon = cy + 18 * s;

      /* 星空微光 */
      for (let i = 0; i < 32; i++) {
        const sx = ((i * 97.3) % w), sy = ((i * 53.7) % Math.max(80, horizon));
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i));
        ctx.fillStyle = i % 2 ? `rgba(56,189,248,${a.toFixed(2)})` : `rgba(192,132,252,${a.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      /* 3D 透視無限霓虹網格 */
      ctx.save();
      for (let i = -9; i <= 9; i++) {
        const gx1 = cx + i * 24 * s, gx2 = cx + i * 165 * s;
        const g = ctx.createLinearGradient(gx1, horizon, gx2, h);
        g.addColorStop(0, 'rgba(168,85,247,0.08)');
        g.addColorStop(0.5, 'rgba(56,189,248,0.34)');
        g.addColorStop(1, 'rgba(168,85,247,0.65)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(gx1, horizon); ctx.lineTo(gx2, h); ctx.stroke();
      }
      for (let j = 0; j < 8; j++) {
        const u = ((j / 8) + t * 0.22 + p * 0.35) % 1;
        const y = lerp(horizon, h, u * u);
        lineGlow(ctx, 0, y, w, y, `rgba(56,189,248,${(0.12 + u * 0.45).toFixed(2)})`, 1.2);
      }
      ctx.restore();

      /* 懸浮微光網頁卡片（3D 視差漂浮） */
      const floaters = [
        [-210 * s, -72 * s, 96 * s, 58 * s, '<dom>'],
        [204 * s, -84 * s, 102 * s, 60 * s, 'Canvas 2D'],
        [-195 * s, 86 * s, 106 * s, 54 * s, 'CSS Glass'],
        [198 * s, 82 * s, 100 * s, 54 * s, 'WebGPU'],
      ];
      floaters.forEach(([ox, oy, fw, fh, lbl], i) => {
        const fy = cy + oy + Math.sin(t * 1.4 + i * 1.5) * 9 * s;
        const fx = cx + ox;
        rbox(ctx, fx - fw / 2, fy - fh / 2, fw, fh, 10 * s, 'rgba(15,23,42,0.58)', i % 2 ? PURP : CYAN, 1.3, i % 2 ? PURP : CYAN, 14);
        txt(ctx, lbl, fx, fy, '#e0f2fe', 11 * s);
      });

      /* 中央虹彩發光 HTML 視窗門戶 */
      const pw = 310 * s, ph = 196 * s, px = cx - pw / 2, py = cy - ph / 2 - 12 * s;
      const borderGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
      borderGrad.addColorStop(0, CYAN); borderGrad.addColorStop(1, PURP);
      rbox(ctx, px, py, pw, ph, 16 * s, 'rgba(9,13,26,0.88)', borderGrad, 2.6, CYAN, 28);
      rbox(ctx, px, py, pw, 30 * s, [16 * s, 16 * s, 0, 0], 'rgba(56,189,248,0.14)');
      orb(ctx, px + 18 * s, py + 15 * s, 5 * s, '#f43f5e', '#fff');
      orb(ctx, px + 34 * s, py + 15 * s, 5 * s, '#fbbf24', '#fff');
      orb(ctx, px + 50 * s, py + 15 * s, 5 * s, '#22c55e', '#fff');
      txt(ctx, 'index.html · 無限畫布門戶', cx + 18 * s, py + 15 * s, '#bae6fd', 10.5 * s);

      /* 遞迴無限內框光暈 */
      for (let k = 1; k <= 3; k++) {
        const kSc = 1 - k * 0.2 + 0.04 * Math.sin(t * 1.8 - k);
        const rw = (pw - 36 * s) * kSc, rh = (ph - 52 * s) * kSc;
        rbox(ctx, cx - rw / 2, py + 38 * s + (ph - 52 * s - rh) / 2, rw, rh, 10 * s, null,
          k % 2 ? 'rgba(56,189,248,0.42)' : 'rgba(168,85,247,0.42)', 1.3);
      }
      txt(ctx, '你此刻正看著的 HTML', cx, py + ph * 0.56, '#ffffff', 18 * s, 'center', CYAN);
      txt(ctx, '從電出發 · 親手造出的頂層畫布', cx, py + ph * 0.74, '#c4b5fd', 11.5 * s);
    },
  };
})();

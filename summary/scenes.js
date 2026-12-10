/* Nand2Tetris V2.1：視差空間背景、雙向穿梭流光與 7+8=15 全層故事化場景 */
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

  function energyCore(ctx, cx, cy, r, color, t) {
    const pulse = 1 + 0.08 * Math.sin(t * 2.6);
    orb(ctx, cx, cy, r * 1.55 * pulse, color, 'rgba(255,255,255,0.22)');
    ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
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
    rbox(ctx, x - bw / 2, y - bh / 2, bw, bh, bh / 2, 'rgba(6,10,20,0.82)', accent, 1.3, accent, 10);
    ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5); ctx.restore();
  }

  function lineGlow(ctx, x1, y1, x2, y2, color, lw, blur) {
    ctx.save();
    if (blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }

  function packet(ctx, x1, y1, x2, y2, u, color, text, s) {
    const px = lerp(x1, x2, u), py = lerp(y1, y2, u);
    orb(ctx, px, py, 9 * s, color, '#ffffff');
    if (text) txt(ctx, text, px, py - 13 * s, '#ffffff', 10 * s, 'center', color);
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

  /* 全域空間背景與雙向穿梭流光 */
  window.N2T_FX = {
    drawAmbient(ctx, w, h, cx, cy, rgbA, rgbB, mix, t) {
      const rgb = [lerp(rgbA[0], rgbB[0], mix), lerp(rgbA[1], rgbB[1], mix), lerp(rgbA[2], rgbB[2], mix)];
      ctx.fillStyle = '#05070e'; ctx.fillRect(0, 0, w, h);
      const rad = Math.max(w, h) * 0.76 * (1 + 0.04 * Math.sin(t * 1.1));
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
      grad.addColorStop(0, rgba(rgb, 0.25)); grad.addColorStop(0.45, rgba(rgb, 0.08)); grad.addColorStop(1, 'rgba(5,7,14,0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      return rgb;
    },

    /* 共用視差電路星點與漂浮資料微光 */
    drawBackdrop(ctx, w, h, cx, cy, globalP, rgb, t) {
      ctx.save();
      const step = 92;
      const offX = ((globalP * 180 + t * 6) % step + step) % step;
      const offY = ((globalP * 110 + t * 4) % step + step) % step;
      ctx.strokeStyle = rgba(rgb, 0.045);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -step + offX; x < w + step; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = -step + offY; y < h + step; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();

      /* 遠近兩層視差星點與微弱電路節點 */
      for (let i = 0; i < 42; i++) {
        const depth = 0.35 + (i % 4) * 0.22;
        const rawX = (i * 197.3 + globalP * 420 * depth + t * 10 * depth) % (w + 80);
        const rawY = (i * 113.7 + globalP * 260 * depth + Math.sin(t * 0.5 + i) * 18) % (h + 80);
        const px = rawX - 40, py = ((rawY + h + 80) % (h + 80)) - 40;
        const a = clamp(0.12 + 0.24 * Math.sin(t * 1.5 + i) * depth, 0.05, 0.42);
        ctx.fillStyle = rgba(rgb, a);
        ctx.beginPath(); ctx.arc(px, py, 1.1 + depth * 1.5, 0, Math.PI * 2); ctx.fill();
        if (i % 6 === 0) {
          ctx.strokeStyle = rgba(rgb, a * 0.55); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 22 * depth, py);
          ctx.lineTo(px + 30 * depth, py - 8 * depth); ctx.stroke();
        }
      }

      /* 中央微弱同心座標環（跨層視覺錨點） */
      ctx.strokeStyle = rgba(rgb, 0.09); ctx.setLineDash([4, 10]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.36, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    },

    /* 雙向穿梭流光：'out' 向核心收束（正述拉遠），'in' 向外放射（倒述深入） */
    drawWarp(ctx, w, h, cx, cy, prog, direction, rgb) {
      const intensity = Math.sin(clamp(prog, 0, 1) * Math.PI);
      if (intensity <= 0.01) return;
      const maxR = Math.hypot(w, h) * 0.78;
      const isOut = direction === 'out';
      ctx.save();
      for (let i = 0; i < 38; i++) {
        const ang = (i / 38) * Math.PI * 2 + (i % 3) * 0.035;
        const seed = (i * 0.19) % 1;
        const phase = isOut ? ((1 - prog * 1.35 + seed) % 1 + 1) % 1 : (prog * 1.35 + seed) % 1;
        const len = (68 + (i % 4) * 34) * intensity;
        const rHead = 28 + phase * maxR * 0.72;
        const rTail = isOut ? rHead + len : Math.max(16, rHead - len);
        const hx = cx + Math.cos(ang) * rHead, hy = cy + Math.sin(ang) * rHead;
        const tx = cx + Math.cos(ang) * rTail, ty = cy + Math.sin(ang) * rTail;
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, rgba(rgb, 0));
        g.addColorStop(0.55, rgba(rgb, 0.52 * intensity));
        g.addColorStop(1, `rgba(255,255,255,${0.78 * intensity})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.2 + (i % 3) * 0.75;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      }
      orb(ctx, cx, cy, 118 * intensity, rgba(rgb, 0.42 * intensity), `rgba(255,255,255,${0.52 * intensity})`);
      ctx.restore();
    },
  };

  /* 8 個故事化發光場景（統一對焦 (cx, cy) 與 7+8=15 訊號流） */
  window.N2T_SCENES = {
    /* L0: ORIGIN · 物理電源 — 插座電弧 → 交流正弦波 → 整流門檻 → 5V/0V 方波注入核心 */
    power(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), GOLD = '#f59e0b', WARM = '#fde68a';
      const sx = cx - 222 * s, rectX = cx - 44 * s, endX = cx + 220 * s;
      energyCore(ctx, cx, cy, 38 * s, GOLD, t);

      rbox(ctx, sx - 36 * s, cy - 50 * s, 72 * s, 100 * s, 16 * s, 'rgba(30,20,8,0.88)', GOLD, 2, GOLD, 22);
      rbox(ctx, sx - 15 * s, cy - 25 * s, 8 * s, 25 * s, 3 * s, '#09090b', WARM, 1.4);
      rbox(ctx, sx + 7 * s, cy - 25 * s, 8 * s, 25 * s, 3 * s, '#09090b', WARM, 1.4);
      ctx.beginPath(); ctx.arc(sx, cy + 19 * s, 9 * s, Math.PI, 0);
      ctx.lineTo(sx + 9 * s, cy + 28 * s); ctx.lineTo(sx - 9 * s, cy + 28 * s); ctx.closePath();
      ctx.fillStyle = '#09090b'; ctx.fill(); ctx.strokeStyle = WARM; ctx.lineWidth = 1.4; ctx.stroke();

      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 16; ctx.strokeStyle = WARM; ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) {
        ctx.beginPath(); let ax = sx + 36 * s, ay = cy + (a - 1) * 18 * s; ctx.moveTo(ax, ay);
        for (let k = 1; k <= 5; k++) { ax += 8 * s; ay += Math.sin(t * 22 + a * 7 + k * 5) * 8 * s; ctx.lineTo(ax, ay); }
        ctx.stroke();
      }
      ctx.restore();

      const acStart = sx + 44 * s, acEnd = rectX - 28 * s, amp = 52 * s;
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 70; i++) {
        const u = i / 70, x = lerp(acStart, acEnd, u), y = cy + Math.sin(u * Math.PI * 5 - t * 5.2) * amp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();

      rbox(ctx, rectX - 28 * s, cy - 62 * s, 56 * s, 124 * s, 12 * s, 'rgba(245,158,11,0.16)', WARM, 2, GOLD, 24);
      txt(ctx, '整流', rectX, cy - 10 * s, WARM, 13 * s, 'center', GOLD);
      txt(ctx, '門檻', rectX, cy + 12 * s, GOLD, 11 * s);

      const dcStart = rectX + 30 * s, dcEnd = endX - 20 * s, hiY = cy - 46 * s, loY = cy + 46 * s;
      ctx.save(); ctx.setLineDash([5, 6]);
      lineGlow(ctx, dcStart, hiY, dcEnd, hiY, 'rgba(253,230,138,0.28)', 1);
      lineGlow(ctx, dcStart, loY, dcEnd, loY, 'rgba(245,158,11,0.22)', 1);
      ctx.restore();

      const pattern = [0, 1, 1, 1, 1, 0, 0, 0];
      const stepW = (dcEnd - dcStart) / pattern.length;
      const shift = Math.floor(t * 3 + p * 4);
      ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 18; ctx.strokeStyle = WARM; ctx.lineWidth = 3;
      ctx.beginPath();
      let prevBit = 0;
      pattern.forEach((_, i) => {
        const bit = pattern[(i + shift) % pattern.length];
        const x1 = dcStart + i * stepW, x2 = x1 + stepW, y = bit ? hiY : loY;
        if (i === 0) ctx.moveTo(x1, y);
        else { if (bit !== prevBit) ctx.lineTo(x1, y); ctx.lineTo(x1, y); }
        ctx.lineTo(x2, y); prevBit = bit;
      });
      ctx.stroke(); ctx.restore();

      for (let k = 0; k < 6; k++) {
        const u = (k / 6 + t * 0.4 + p * 0.45) % 1;
        orb(ctx, lerp(dcStart, endX, u), lerp(k % 2 ? hiY : loY, cy, smooth(0.65, 1, u)), 10 * s, GOLD, '#ffffff');
      }
      txt(ctx, '5V [1]', dcEnd + 4 * s, hiY - 16 * s, WARM, 11 * s, 'right');
      txt(ctx, '0V [0]', dcEnd + 4 * s, loY + 16 * s, GOLD, 11 * s, 'right');
      badge(ctx, '插座 AC 110V → 5V / 0V 方波脈衝', cx, cy + 108 * s, WARM, s);
    },

    /* L1: 5. GATES · 邏輯閘與模擬 — 多節點 NAND 拓樸攜帶 0111/1000 ＋ SIMULATION PASS 掃描網格 */
    gates(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), CYAN = '#06b6d4', ICE = '#67e8f9';
      energyCore(ctx, cx, cy, 44 * s, CYAN, t);

      /* 軟體模擬驗證背景測試網格與橫掃波紋 */
      const gw = 440 * s, gh = 228 * s, gx = cx - gw / 2, gy = cy - gh / 2 - 6 * s;
      rbox(ctx, gx, gy, gw, gh, 16 * s, 'rgba(5,20,30,0.62)', 'rgba(6,182,212,0.34)', 1.5);
      ctx.save(); ctx.strokeStyle = 'rgba(6,182,212,0.1)'; ctx.lineWidth = 1;
      for (let x = gx + 28 * s; x < gx + gw; x += 28 * s) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke(); }
      for (let y = gy + 28 * s; y < gy + gh; y += 28 * s) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke(); }
      ctx.restore();

      const scanX = gx + ((t * 0.36 + p * 0.3) % 1) * gw;
      const sg = ctx.createLinearGradient(scanX - 36 * s, gy, scanX + 6 * s, gy);
      sg.addColorStop(0, 'rgba(6,182,212,0)'); sg.addColorStop(0.82, 'rgba(103,232,249,0.28)'); sg.addColorStop(1, 'rgba(255,255,255,0.85)');
      ctx.fillStyle = sg; ctx.fillRect(scanX - 36 * s, gy + 2, 42 * s, gh - 4);

      /* 多顆發光 NAND / NOT / AND / MUX 邏輯閘拓樸 */
      const nodes = [
        { k: 'NAND A', x: cx - 155 * s, y: cy - 58 * s },
        { k: 'NAND B', x: cx - 155 * s, y: cy + 46 * s },
        { k: 'NOT', x: cx - 44 * s, y: cy - 58 * s },
        { k: 'AND', x: cx - 44 * s, y: cy + 46 * s },
        { k: 'MUX 核心', x: cx + 68 * s, y: cy - 6 * s },
        { k: 'OUT BUS', x: cx + 174 * s, y: cy - 6 * s },
      ];
      const edges = [[0, 2, '0111'], [1, 3, '1000'], [2, 4, '0111'], [3, 4, '1000'], [4, 5, '0111 / 1000']];
      edges.forEach(([a, b, sig], i) => {
        const na = nodes[a], nb = nodes[b], on = p >= i * 0.14;
        lineGlow(ctx, na.x + 34 * s, na.y, nb.x - 34 * s, nb.y, on ? CYAN : 'rgba(6,182,212,0.2)', on ? 2.2 : 1.2, on ? 10 : 0);
        if (on) packet(ctx, na.x + 34 * s, na.y, nb.x - 34 * s, nb.y, (t * 0.65 + p * 0.8 + i * 0.22) % 1, ICE, i < 2 ? sig : '', s);
      });
      nodes.forEach((n, i) => {
        const hi = i === 4 || p >= i * 0.15;
        rbox(ctx, n.x - 38 * s, n.y - 22 * s, 76 * s, 44 * s, 10 * s,
          hi ? 'rgba(6,182,212,0.22)' : 'rgba(10,18,30,0.85)', hi ? ICE : 'rgba(148,163,184,0.28)', 1.8, hi ? CYAN : null, 16);
        txt(ctx, n.k, n.x, n.y, hi ? '#ecfeff' : '#64748b', 11 * s, 'center', hi ? CYAN : null);
      });

      txt(ctx, 'IN: 0111 (7)', cx - 155 * s, cy - 94 * s, ICE, 11 * s, 'center', CYAN);
      txt(ctx, 'IN: 1000 (8)', cx - 155 * s, cy + 84 * s, ICE, 11 * s, 'center', CYAN);
      txt(ctx, 'SIMULATION PASS · HDL 軟體模擬取代實體試錯', cx, gy - 16 * s, ICE, 11.5 * s, 'center', CYAN);
      badge(ctx, '5. GATES · NAND 陣列驗證 → 0111 / 1000', cx, cy + 142 * s, ICE, s);
    },

    /* L2: 4. REGISTER + MEMORY + ALU — 中央 V 型 ALU 核心 ＋ A/D 暫存器 ＋ RAM16K 寫入 1111 (15) */
    cpu(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), BLUE = '#3b82f6', SKY = '#93c5fd';
      energyCore(ctx, cx, cy, 48 * s, BLUE, t);

      /* 左側 A / D 暫存器 */
      const aReg = { x: cx - 185 * s, y: cy - 58 * s, k: 'A Register', v: '0111 (7)' };
      const dReg = { x: cx - 185 * s, y: cy + 56 * s, k: 'D Register', v: '1000 (8)' };
      [aReg, dReg].forEach((r, i) => {
        rbox(ctx, r.x - 56 * s, r.y - 30 * s, 112 * s, 60 * s, 12 * s, 'rgba(15,28,58,0.9)', SKY, 1.8, BLUE, 16);
        txt(ctx, r.k, r.x, r.y - 10 * s, '#eff6ff', 11.5 * s, 'center', BLUE);
        txt(ctx, r.v, r.x, r.y + 12 * s, SKY, 11.5 * s, 'center', BLUE);
        const ty = i === 0 ? cy - 28 * s : cy + 28 * s;
        lineGlow(ctx, r.x + 56 * s, r.y, cx - 50 * s, ty, BLUE, 2.4, 10);
        packet(ctx, r.x + 56 * s, r.y, cx - 50 * s, ty, (t * 0.72 + p * 0.9 + i * 0.35) % 1, SKY, i === 0 ? '0111' : '1000', s);
      });

      /* 中央醒目 V 型發光 ALU 核心 */
      ctx.save(); ctx.shadowColor = BLUE; ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(37,99,235,0.28)'; ctx.strokeStyle = SKY; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 52 * s, cy - 64 * s); ctx.lineTo(cx - 52 * s, cy - 18 * s);
      ctx.lineTo(cx - 28 * s, cy); ctx.lineTo(cx - 52 * s, cy + 18 * s); ctx.lineTo(cx - 52 * s, cy + 64 * s);
      ctx.lineTo(cx + 52 * s, cy + 32 * s); ctx.lineTo(cx + 52 * s, cy - 32 * s); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
      txt(ctx, 'ALU', cx + 4 * s, cy - 12 * s, '#ffffff', 17 * s, 'center', BLUE);
      txt(ctx, '0111+1000', cx + 4 * s, cy + 8 * s, SKY, 10 * s);
      txt(ctx, '= 1111 (15)', cx + 4 * s, cy + 24 * s, '#fde68a', 11 * s, 'center', BLUE);

      /* ALU 爆發 1111 (15) 光波寫入右側 RAM16K */
      const ramX = cx + 108 * s, ramY = cy - 72 * s, cols = 6, rows = 5, cell = 24 * s;
      const burst = (t * 0.7 + p * 1.1) % 1;
      lineGlow(ctx, cx + 52 * s, cy, ramX - 10 * s, cy, '#60a5fa', 2.8, 14);
      packet(ctx, cx + 52 * s, cy, ramX - 10 * s, cy, burst, '#fde68a', '1111 (15)', s);

      rbox(ctx, ramX - 10 * s, ramY - 24 * s, cols * cell + 20 * s, rows * cell + 34 * s, 14 * s,
        'rgba(8,18,40,0.9)', BLUE, 1.8, BLUE, 18);
      txt(ctx, 'RAM 16K 記憶晶格', ramX + (cols * cell) / 2, ramY - 10 * s, SKY, 10.5 * s);
      for (let i = 0; i < cols * rows; i++) {
        const c = i % cols, r = Math.floor(i / cols), isTarget = i === 0;
        const bx = ramX + c * cell, by = ramY + 4 * s + r * cell;
        const lit = isTarget || i < Math.floor(cols * rows * p * 0.5);
        rbox(ctx, bx + 2, by + 2, cell - 4, cell - 4, 4 * s,
          isTarget ? 'rgba(251,191,36,0.45)' : lit ? 'rgba(59,130,246,0.28)' : 'rgba(148,163,184,0.08)',
          isTarget ? '#fde68a' : lit ? SKY : null, isTarget ? 1.8 : 1, isTarget ? '#fbbf24' : null, isTarget ? 14 : 0);
        if (isTarget) txt(ctx, '15', bx + cell / 2, by + cell / 2, '#ffffff', 10 * s);
      }
      txt(ctx, 'RAM[0] = 15', ramX + (cols * cell) / 2, ramY + rows * cell + 24 * s, '#fde68a', 11 * s);
      badge(ctx, '4. REGISTER + MEMORY + ALU · D=15 → RAM[0]', cx, cy + 142 * s, SKY, s);
    },

    /* L3: 3. MACHINE · CPU+MEM+DISK+IO — 系統匯流排串聯 ROM/Disk、Real CPU、RAM 與 Keyboard+Screen IO */
    asm(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), GRN = '#10b981', MINT = '#6ee7b7';
      energyCore(ctx, cx, cy, 46 * s, GRN, t);

      const disk = { x: cx - 178 * s, y: cy - 78 * s, w: 138 * s, h: 74 * s };
      const ram = { x: cx - 178 * s, y: cy + 78 * s, w: 138 * s, h: 66 * s };
      const io = { x: cx + 178 * s, y: cy, w: 144 * s, h: 164 * s };

      /* 中央系統匯流排 Bus 連線與雙向封包 */
      const busRoutes = [
        [disk.x + disk.w / 2, disk.y + 10 * s, cx - 56 * s, cy - 16 * s, '@7 D=D+A'],
        [cx - 56 * s, cy + 18 * s, ram.x + ram.w / 2, ram.y - 8 * s, 'RAM[0]=15'],
        [cx + 56 * s, cy, io.x - io.w / 2, io.y - 26 * s, 'IO(15)'],
      ];
      busRoutes.forEach(([x1, y1, x2, y2, tag], i) => {
        lineGlow(ctx, x1, y1, x2, y2, 'rgba(16,185,129,0.55)', 2.8, 12);
        packet(ctx, x1, y1, x2, y2, (t * 0.6 + p * 0.9 + i * 0.33) % 1, MINT, tag, s);
      });

      /* 左上：ROM / Disk + Assembler 解碼 */
      rbox(ctx, disk.x - disk.w / 2, disk.y - disk.h / 2, disk.w, disk.h, 12 * s, 'rgba(6,28,22,0.9)', MINT, 1.8, GRN, 16);
      txt(ctx, 'ROM / DISK', disk.x, disk.y - 20 * s, MINT, 11 * s, 'center', GRN);
      txt(ctx, '@7 · @8 · D=D+A', disk.x, disk.y + 1 * s, '#ffffff', 10.5 * s);
      txt(ctx, '0101 ASM → BIN', disk.x, disk.y + 20 * s, GRN, 9.5 * s);

      /* 左下：RAM Memory */
      rbox(ctx, ram.x - ram.w / 2, ram.y - ram.h / 2, ram.w, ram.h, 12 * s, 'rgba(6,28,22,0.9)', GRN, 1.8, GRN, 14);
      txt(ctx, 'RAM MEMORY', ram.x, ram.y - 14 * s, MINT, 11 * s);
      txt(ctx, 'M[0] ← 00001111', ram.x, ram.y + 10 * s, '#ecfdf5', 10.5 * s);

      /* 中央：Real CPU 能量核心 */
      rbox(ctx, cx - 56 * s, cy - 48 * s, 112 * s, 96 * s, 16 * s, 'rgba(16,185,129,0.22)', '#ffffff', 2.2, GRN, 26);
      txt(ctx, 'REAL CPU', cx, cy - 14 * s, '#ffffff', 14 * s, 'center', GRN);
      txt(ctx, 'SYSTEM BUS', cx, cy + 6 * s, MINT, 10 * s);
      txt(ctx, 'D = 15', cx, cy + 24 * s, '#fde68a', 12 * s, 'center', GRN);

      /* 右側：IO（Screen 像素格 ＋ Keyboard） */
      rbox(ctx, io.x - io.w / 2, io.y - io.h / 2, io.w, io.h, 14 * s, 'rgba(6,24,18,0.92)', MINT, 1.8, GRN, 18);
      txt(ctx, 'IO · SCREEN', io.x, io.y - 64 * s, MINT, 10.5 * s);
      const px0 = io.x - 52 * s, py0 = io.y - 46 * s, cell = 17 * s;
      const lit = Math.floor(24 * (0.3 + 0.7 * p));
      for (let i = 0; i < 24; i++) {
        const c = i % 6, r = Math.floor(i / 6);
        const on = i < lit && ((i + Math.floor(t * 4)) % 5 !== 0);
        rbox(ctx, px0 + c * cell, py0 + r * cell, cell - 3, cell - 3, 2.5,
          on ? '#34d399' : 'rgba(16,185,129,0.12)', on ? '#ecfdf5' : null, 0.8);
      }
      rbox(ctx, io.x - 52 * s, io.y + 34 * s, 104 * s, 32 * s, 7 * s, 'rgba(16,185,129,0.14)', GRN, 1.2);
      txt(ctx, 'KEYBOARD IO', io.x, io.y + 50 * s, MINT, 9.5 * s);

      badge(ctx, '3. MACHINE · Disk(@7, D=D+A) → CPU → Screen IO', cx, cy + 148 * s, MINT, s);
    },

    /* L4: 2. VM · VIRTUAL MACHINE — 立體堆疊方塊 push 7 / push 8 → add 融合 15 → pop 飛升 */
    vm(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), VIO = '#8b5cf6', LIL = '#c4b5fd';
      const sx = cx - 96 * s, sw = 128 * s, baseY = cy + 108 * s, bh = 42 * s, d = 14 * s;
      energyCore(ctx, cx, cy, 42 * s, VIO, t);

      ctx.save(); ctx.shadowColor = VIO; ctx.shadowBlur = 16; ctx.strokeStyle = LIL; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, baseY - 210 * s); ctx.lineTo(sx - 12 * s, baseY + 10 * s);
      ctx.lineTo(sx + sw + 22 * s, baseY + 10 * s); ctx.lineTo(sx + sw + 22 * s, baseY - 210 * s);
      ctx.stroke(); ctx.restore();
      txt(ctx, 'STACK 堆疊槽', sx + sw / 2, baseY + 28 * s, LIL, 11.5 * s);

      const phase = (p * 0.85 + ((t * 0.14) % 1) * 0.15) % 1;
      let spY = baseY - bh, stateTag = 'push 7 · push 8';
      if (phase < 0.45) {
        const u1 = smooth(0.0, 0.22, phase), u2 = smooth(0.18, 0.42, phase);
        drawCube3D(ctx, sx, lerp(baseY - 220 * s, baseY - bh, u1), sw, bh - 4 * s, d, VIO, 'push 7', s, 16);
        if (phase > 0.15) {
          drawCube3D(ctx, sx, lerp(baseY - 240 * s, baseY - bh * 2 - 4 * s, u2), sw, bh - 4 * s, d, '#a78bfa', 'push 8', s, 18);
          spY = baseY - bh * 2 - 12 * s;
        }
      } else if (phase < 0.72) {
        const u = smooth(0.45, 0.72, phase), meetY = baseY - bh * 1.45;
        stateTag = 'add → Stack[15]';
        if (u < 0.45) {
          const m = u / 0.45;
          drawCube3D(ctx, sx, lerp(baseY - bh, meetY, m), sw, bh - 4 * s, d, VIO, '7', s, 20);
          drawCube3D(ctx, sx, lerp(baseY - bh * 2 - 4 * s, meetY, m), sw, bh - 4 * s, d, LIL, '8', s, 20);
        } else {
          const burst = (u - 0.45) / 0.55;
          ctx.save(); ctx.strokeStyle = `rgba(196,181,253,${(1 - burst).toFixed(2)})`;
          ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx + sw / 2, meetY + bh / 2, (24 + burst * 92) * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          orb(ctx, sx + sw / 2, meetY + bh / 2, (46 * (1 - burst * 0.5)) * s, VIO, '#ffffff');
          drawCube3D(ctx, sx, baseY - bh, sw, bh - 4 * s, d, '#e879f9', 'Stack[15]', s, 28);
        }
        spY = baseY - bh - 12 * s;
      } else {
        const u = smooth(0.72, 1.0, phase), flyY = lerp(baseY - bh, baseY - 255 * s, u);
        stateTag = 'pop Stack[15] ↑';
        lineGlow(ctx, sx + sw / 2, baseY - bh, sx + sw / 2, flyY + bh, 'rgba(232,121,249,0.6)', 3, 16);
        drawCube3D(ctx, sx, flyY, sw, bh - 4 * s, d, '#e879f9', '15 ↑', s, 26);
        spY = baseY - 12 * s;
      }
      txt(ctx, 'SP →', sx - 26 * s, spY, LIL, 12 * s, 'right', VIO);

      const fx = cx + 148 * s;
      rbox(ctx, fx - 76 * s, cy - 92 * s, 152 * s, 186 * s, 14 * s, 'rgba(18,12,38,0.84)', 'rgba(139,92,246,0.45)', 1.5);
      txt(ctx, 'CALL FRAME', fx, cy - 68 * s, LIL, 11 * s);
      ['LCL · 區域變數', 'ARG · 函式參數', 'THIS · 物件指標', 'THAT · 陣列基底'].forEach((lbl, i) => {
        const y = cy - 30 * s + i * 36 * s, hi = i === Math.floor(t * 1.4) % 4;
        rbox(ctx, fx - 64 * s, y - 13 * s, 128 * s, 26 * s, 7 * s,
          hi ? 'rgba(139,92,246,0.3)' : 'rgba(148,163,184,0.06)', hi ? LIL : null, 1.3);
        txt(ctx, lbl, fx, y, hi ? '#ffffff' : '#94a3b8', 10.5 * s);
      });
      badge(ctx, '2. VM · ' + stateTag, cx, cy + 160 * s, LIL, s);
    },

    /* L5: 1. OS + COMPILER · COMPILER — AST 根節點 let x = 7 + 8; 與現代三分支星體 */
    compiler(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), PINK = '#ec4899', GOLD = '#fbbf24', ROSE = '#f9a8d4';
      const rootX = cx, rootY = cy + 122 * s, trunkTopY = cy + 26 * s;
      energyCore(ctx, cx, cy, 44 * s, PINK, t);

      lineGlow(ctx, rootX, rootY, rootX, trunkTopY, GOLD, 4, 18);
      const ast = [
        { x: cx - 116 * s, y: cy - 18 * s, l: 'let x' },
        { x: cx, y: cy - 36 * s, l: 'AST: 7 + 8' },
        { x: cx + 116 * s, y: cy - 18 * s, l: 'emit VM' },
      ];
      ast.forEach((n, i) => {
        ctx.save(); ctx.strokeStyle = i === 1 ? GOLD : PINK; ctx.lineWidth = 2.2;
        ctx.shadowColor = PINK; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(rootX, trunkTopY); ctx.quadraticCurveTo(rootX, n.y + 24 * s, n.x, n.y); ctx.stroke(); ctx.restore();
        const u = (t * 0.65 + i * 0.3) % 1;
        orb(ctx, lerp(rootX, n.x, u), lerp(trunkTopY, n.y, u), 7 * s, GOLD, '#fff');
        rbox(ctx, n.x - 52 * s, n.y - 16 * s, 104 * s, 32 * s, 16 * s, 'rgba(30,10,28,0.9)', i === 1 ? GOLD : PINK, 1.8, PINK, 14);
        txt(ctx, n.l, n.x, n.y, '#fdf2f8', 11 * s);
      });
      rbox(ctx, rootX - 108 * s, rootY - 20 * s, 216 * s, 40 * s, 20 * s, 'rgba(236,72,153,0.22)', GOLD, 2, GOLD, 18);
      txt(ctx, 'let x = 7 + 8;', rootX, rootY, '#fffbeb', 13 * s, 'center', GOLD);

      const stars = [
        { x: cx - 172 * s, y: cy - 118 * s, name: 'C++ / Rust (Native)', sub: '零成本原生編譯', col: GOLD },
        { x: cx, y: cy - 146 * s, name: 'Python (VM/Interp)', sub: '直譯動態生態', col: PINK },
        { x: cx + 172 * s, y: cy - 118 * s, name: 'Lean (Proof)', sub: '形式數學證明', col: '#c084fc' },
      ];
      stars.forEach((st, i) => {
        const on = p >= i * 0.22;
        lineGlow(ctx, ast[i].x, ast[i].y - 16 * s, st.x, st.y + 26 * s, on ? st.col : 'rgba(236,72,153,0.18)', on ? 2.2 : 1, on ? 12 : 0);
        orb(ctx, st.x, st.y, (on ? 42 : 24) * s, on ? st.col : 'rgba(236,72,153,0.2)', '#ffffff');
        ctx.save(); ctx.translate(st.x, st.y); ctx.strokeStyle = st.col; ctx.lineWidth = 1.6;
        if (i === 0) {
          lineGlow(ctx, -36 * s, 15 * s, 36 * s, -15 * s, GOLD, 2.2, 12);
          lineGlow(ctx, -30 * s, -16 * s, 30 * s, 16 * s, ROSE, 1.8, 10);
        } else if (i === 1) {
          ctx.rotate(t * 0.5); ctx.beginPath(); ctx.ellipse(0, 0, 42 * s, 16 * s, 0.35, 0, Math.PI * 2); ctx.stroke();
          orb(ctx, Math.cos(t * 2.2) * 40 * s, Math.sin(t * 2.2) * 15 * s, 6 * s, GOLD, '#fff');
        } else {
          ctx.rotate(-t * 0.4); ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            k === 0 ? ctx.moveTo(Math.cos(a) * 30 * s, Math.sin(a) * 30 * s) : ctx.lineTo(Math.cos(a) * 30 * s, Math.sin(a) * 30 * s);
          }
          ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
        txt(ctx, st.name, st.x, st.y - 44 * s, '#ffffff', 11.5 * s, 'center', st.col);
        txt(ctx, st.sub, st.x, st.y + 40 * s, ROSE, 10 * s);
      });
    },

    /* L6: 1. OS + COMPILER · OS — 接收上層座標 x=15 繪製 Pong 螢幕 ＋ Memory Heap 動態光條 */
    os(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), PHOS = '#22c55e', LIME = '#86efac';
      const sw = 380 * s, sh = 198 * s, sx = cx - sw / 2, sy = cy - 134 * s;
      energyCore(ctx, cx, cy, 40 * s, PHOS, t);

      rbox(ctx, sx - 10 * s, sy - 10 * s, sw + 20 * s, sh + 20 * s, 16 * s, 'rgba(4,20,10,0.92)', PHOS, 2.2, PHOS, 22);
      rbox(ctx, sx, sy, sw, sh, 8 * s, '#031208', 'rgba(34,197,94,0.45)', 1.2);
      ctx.save(); ctx.strokeStyle = 'rgba(34,197,94,0.08)'; ctx.lineWidth = 1;
      for (let y = sy + 6; y < sy + sh; y += 6 * s) { ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sw, y); ctx.stroke(); }
      ctx.restore();

      ctx.save(); ctx.setLineDash([6 * s, 6 * s]);
      lineGlow(ctx, cx, sy + 12 * s, cx, sy + sh - 12 * s, 'rgba(134,239,172,0.45)', 2);
      ctx.restore();
      txt(ctx, '03', cx - 34 * s, sy + 28 * s, LIME, 19 * s, 'center', PHOS);
      txt(ctx, '02', cx + 34 * s, sy + 28 * s, LIME, 19 * s, 'center', PHOS);

      const cycle = (t * 0.55 + p * 1.2) % 2, bxFrac = cycle < 1 ? cycle : 2 - cycle;
      const byFrac = 0.5 + 0.36 * Math.sin(t * 2.4 + p * 5);
      const bx = lerp(sx + 34 * s, sx + sw - 34 * s, bxFrac), by = lerp(sy + 18 * s, sy + sh - 18 * s, byFrac);
      const lpY = clamp(by - 24 * s, sy + 10 * s, sy + sh - 58 * s);
      const rpY = clamp(sy + sh * (0.5 + 0.25 * Math.cos(t * 1.9)) - 24 * s, sy + 10 * s, sy + sh - 58 * s);
      rbox(ctx, sx + 18 * s, lpY, 10 * s, 48 * s, 3 * s, LIME, null, 0, PHOS, 14);
      rbox(ctx, sx + sw - 28 * s, rpY, 10 * s, 48 * s, 3 * s, LIME, null, 0, PHOS, 14);
      for (let k = 4; k >= 1; k--) {
        const tx = bx - (cycle < 1 ? 1 : -1) * k * 9 * s;
        rbox(ctx, tx - 4 * s, by - 4 * s, 8 * s, 8 * s, 2, `rgba(34,197,94,${(0.38 - k * 0.08).toFixed(2)})`);
      }
      rbox(ctx, bx - 6 * s, by - 6 * s, 12 * s, 12 * s, 3 * s, '#ffffff', LIME, 1.5, PHOS, 18);
      txt(ctx, 'draw(x=15)', bx, by - 16 * s, '#fde68a', 10 * s, 'center', PHOS);

      const scanY = sy + ((t * 0.38) % 1) * sh;
      lineGlow(ctx, sx + 2, scanY, sx + sw - 2, scanY, 'rgba(134,239,172,0.85)', 2, 12);

      const hy = cy + 102 * s, hw = sw, hh = 34 * s;
      txt(ctx, 'MEMORY HEAP · Memory.alloc() 接收訊號 x=15', cx, hy - 14 * s, LIME, 11 * s);
      rbox(ctx, sx, hy, hw, hh, 8 * s, 'rgba(4,20,10,0.88)', 'rgba(34,197,94,0.45)', 1.4);
      const dyn = 0.07 * Math.sin(t * 2.2 + p * 4);
      const segs = [
        ['OS', 0.16, 'rgba(34,197,94,0.55)'],
        ['Screen(x=15)', 0.32 + dyn, 'rgba(74,222,128,0.48)'],
        ['Pong Obj', 0.22 - dyn * 0.5, 'rgba(134,239,172,0.36)'],
        ['Free Heap', 0.3 - dyn * 0.5, 'rgba(34,197,94,0.12)'],
      ];
      let curX = sx + 4 * s;
      segs.forEach(([name, ratio, col]) => {
        const bw = (hw - 8 * s) * ratio - 3 * s;
        rbox(ctx, curX, hy + 4 * s, Math.max(20 * s, bw), hh - 8 * s, 5 * s, col, PHOS, 1);
        txt(ctx, name, curX + bw / 2, hy + hh / 2, '#ecfdf5', 9.5 * s);
        curX += bw + 4 * s;
      });
      badge(ctx, '1. OS · Memory.alloc & Screen.draw(x=15)', cx, hy + 56 * s, LIME, s);
    },

    /* L7: HORIZON · 無限 HTML 畫布 — 3D 無限霓虹網格 ＋ 微型 HUD 網格與 render(15) 光標 */
    html(ctx, w, h, cx, cy, p, t) {
      const s = unitScale(w, h), CYAN = '#38bdf8', PURP = '#a855f7', horizon = cy + 18 * s;
      energyCore(ctx, cx, cy, 48 * s, CYAN, t);

      for (let i = 0; i < 32; i++) {
        const sx = (i * 97.3) % w, sy = (i * 53.7) % Math.max(80, horizon);
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i));
        ctx.fillStyle = i % 2 ? `rgba(56,189,248,${a.toFixed(2)})` : `rgba(192,132,252,${a.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      ctx.save();
      for (let i = -9; i <= 9; i++) {
        const gx1 = cx + i * 24 * s, gx2 = cx + i * 165 * s;
        const g = ctx.createLinearGradient(gx1, horizon, gx2, h);
        g.addColorStop(0, 'rgba(168,85,247,0.08)'); g.addColorStop(0.5, 'rgba(56,189,248,0.34)'); g.addColorStop(1, 'rgba(168,85,247,0.65)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(gx1, horizon); ctx.lineTo(gx2, h); ctx.stroke();
      }
      for (let j = 0; j < 8; j++) {
        const u = ((j / 8) + t * 0.22 + p * 0.35) % 1, y = lerp(horizon, h, u * u);
        lineGlow(ctx, 0, y, w, y, `rgba(56,189,248,${(0.12 + u * 0.45).toFixed(2)})`, 1.2);
      }
      ctx.restore();

      const floaters = [
        [-210 * s, -72 * s, 96 * s, 56 * s, '<dom>'], [204 * s, -84 * s, 102 * s, 58 * s, 'Canvas 2D'],
        [-195 * s, 86 * s, 106 * s, 52 * s, 'CSS Glass'], [198 * s, 82 * s, 100 * s, 52 * s, 'render(15)'],
      ];
      floaters.forEach(([ox, oy, fw, fh, lbl], i) => {
        const fx = cx + ox, fy = cy + oy + Math.sin(t * 1.4 + i * 1.5) * 9 * s;
        rbox(ctx, fx - fw / 2, fy - fh / 2, fw, fh, 10 * s, 'rgba(15,23,42,0.58)', i % 2 ? PURP : CYAN, 1.3, i % 2 ? PURP : CYAN, 14);
        txt(ctx, lbl, fx, fy, '#e0f2fe', 11 * s);
      });

      const pw = 324 * s, ph = 204 * s, px = cx - pw / 2, py = cy - ph / 2 - 10 * s;
      const borderGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
      borderGrad.addColorStop(0, CYAN); borderGrad.addColorStop(1, PURP);
      rbox(ctx, px, py, pw, ph, 16 * s, 'rgba(9,13,26,0.9)', borderGrad, 2.6, CYAN, 28);
      rbox(ctx, px, py, pw, 30 * s, [16 * s, 16 * s, 0, 0], 'rgba(56,189,248,0.14)');
      orb(ctx, px + 18 * s, py + 15 * s, 5 * s, '#f43f5e', '#fff');
      orb(ctx, px + 34 * s, py + 15 * s, 5 * s, '#fbbf24', '#fff');
      orb(ctx, px + 50 * s, py + 15 * s, 5 * s, '#22c55e', '#fff');
      txt(ctx, 'index.html · 無限畫布門戶', cx + 18 * s, py + 15 * s, '#bae6fd', 10.5 * s);

      /* 微型 HUD 網格與遞迴門戶框 */
      rbox(ctx, px + 14 * s, py + 38 * s, 86 * s, 20 * s, 6 * s, 'rgba(56,189,248,0.12)', 'rgba(56,189,248,0.4)', 1);
      txt(ctx, 'HUD · 7+8=15', px + 57 * s, py + 48 * s, '#bae6fd', 8.5 * s);
      rbox(ctx, px + pw - 96 * s, py + 38 * s, 82 * s, 20 * s, 6 * s, 'rgba(168,85,247,0.14)', 'rgba(168,85,247,0.45)', 1);
      txt(ctx, '08 / 08', px + pw - 55 * s, py + 48 * s, '#e9d5ff', 8.5 * s);

      for (let k = 1; k <= 3; k++) {
        const kSc = 1 - k * 0.21 + 0.04 * Math.sin(t * 1.8 - k);
        const rw = (pw - 44 * s) * kSc, rh = (ph - 72 * s) * kSc;
        rbox(ctx, cx - rw / 2, py + 60 * s + (ph - 72 * s - rh) / 2, rw, rh, 10 * s, null,
          k % 2 ? 'rgba(56,189,248,0.42)' : 'rgba(168,85,247,0.42)', 1.3);
      }

      /* render(15) 活光標 */
      const curX = cx + Math.cos(t * 1.4) * 56 * s, curY = py + ph * 0.62 + Math.sin(t * 1.9) * 14 * s;
      orb(ctx, curX, curY, 10 * s, '#fde68a', '#ffffff');
      txt(ctx, 'render(15)', curX + 38 * s, curY, '#fde68a', 9.5 * s, 'left', CYAN);

      txt(ctx, '你此刻正看著的 HTML', cx, py + ph * 0.58, '#ffffff', 17.5 * s, 'center', CYAN);
      txt(ctx, '起點是插座裡的電 · 終點是眼前這個網頁', cx, py + ph * 0.84, '#c4b5fd', 10.5 * s);
    },
  };
})();

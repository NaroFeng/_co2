/* Nand2Tetris V2：Z 軸穿梭轉場、右側浮動圖卡與 28 秒等速導覽引擎 */
(() => {
  'use strict';

  const TOUR_MS = 28000;
  const ZOOM_START = 0.78;
  const state = { mode: 'forward', autoPlaying: false };
  const view = { w: 1280, h: 720, dpr: 1, cardStageId: null, hudStageId: null, hudTimer: 0, stepText: '' };
  const tour = { startTime: 0, startY: 0, targetY: 0, duration: TOUR_MS };

  const $ = (id) => document.getElementById(id);
  const rootStyle = document.documentElement.style;
  const canvas = $('stageCanvas');
  const ctx = canvas.getContext('2d');
  const progressFill = $('progressFill');
  const signalHud = $('signalHud');
  const hudTier = $('hudTier');
  const hudSignal = $('hudSignal');
  const modeBtn = $('modeBtn');
  const autoBtn = $('autoBtn');
  const stepCounter = $('stepCounter');
  const introOverlay = $('introOverlay');
  const introStartBtn = $('introStartBtn');
  const floatingCard = $('floatingCard');
  const scrollTrack = $('scrollTrack');

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function getStages() {
    const src = window.N2T_STAGES || [];
    return state.mode === 'forward' ? src : src.slice().reverse();
  }

  function maxScrollY() {
    return Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function resolveHref(item) {
    if (item.type === 'demo') return item.href || '#';
    return ((window.N2T_CONFIG && window.N2T_CONFIG.repoBase) || '') + (item.path || '');
  }

  /* 全程 DOM API 安全渲染右側浮動小圖卡 */
  function renderCardContent(stage) {
    if (!stage || view.cardStageId === stage.id) return;
    view.cardStageId = stage.id;
    floatingCard.replaceChildren();

    const meta = el('div', 'card-meta');
    meta.append(el('span', 'level-pill', stage.level), el('span', 'ref-text', stage.n2tRef));
    floatingCard.append(
      meta,
      el('h2', 'card-title', stage.title),
      el('div', 'card-modern', '現代對應 · ' + stage.modernRef),
      el('p', 'card-summary', stage.summary),
      el('p', 'card-takeaway', stage.takeaway)
    );

    if (Array.isArray(stage.artifacts) && stage.artifacts.length > 0) {
      const box = el('div', 'artifacts-box');
      box.append(el('div', 'artifacts-label', '本層實作與演示（Artifacts）'));
      const list = el('div', 'artifacts-list');
      stage.artifacts.forEach((item) => {
        const isDemo = item.type === 'demo';
        const link = el('a', 'artifact-btn ' + (isDemo ? 'is-demo' : 'is-code'));
        link.href = resolveHref(item);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.append(
          el('span', 'artifact-tag', isDemo ? '[Demo]' : '[Code]'),
          el('span', '', item.label)
        );
        list.append(link);
      });
      box.append(list);
      floatingCard.append(box);
    }
  }

  function updateSignalHud(stage) {
    if (!stage || view.hudStageId === stage.id) return;
    const isInitial = view.hudStageId === null;
    view.hudStageId = stage.id;
    hudTier.textContent = stage.courseTier || '';
    hudSignal.textContent = stage.signalTrace || '';
    if (!isInitial) {
      signalHud.classList.add('is-flash');
      clearTimeout(view.hudTimer);
      view.hudTimer = setTimeout(() => signalHud.classList.remove('is-flash'), 420);
    }
  }

  function applyThemeRgb(rgb) {
    const r = Math.round(rgb[0]), g = Math.round(rgb[1]), b = Math.round(rgb[2]);
    rootStyle.setProperty('--accent', `rgb(${r},${g},${b})`);
    rootStyle.setProperty('--accent-rgb', `${r},${g},${b}`);
  }

  function updateModeLabel() {
    modeBtn.textContent = state.mode === 'forward' ? '正述：電 → 畫面' : '倒述：畫面 → 電';
  }

  function updateAutoLabel(remSec) {
    autoBtn.classList.toggle('is-active', state.autoPlaying);
    autoBtn.textContent = state.autoPlaying
      ? `暫停導覽 ${Math.max(1, Math.ceil(remSec))}s`
      : '自動導覽 28s';
  }

  function stopAuto() {
    if (!state.autoPlaying) return;
    state.autoPlaying = false;
    updateAutoLabel(0);
  }

  function startAuto() {
    const maxY = maxScrollY();
    if (window.scrollY >= maxY - 24) window.scrollTo(0, 0);
    const startY = window.scrollY;
    tour.startTime = performance.now();
    tour.startY = startY;
    tour.targetY = maxY;
    tour.duration = TOUR_MS * (Math.max(1, maxY - startY) / maxY);
    state.autoPlaying = true;
    updateAutoLabel(tour.duration / 1000);
  }

  function toggleMode() {
    stopAuto();
    const maxY = maxScrollY();
    const atTop = window.scrollY < 48;
    state.mode = state.mode === 'forward' ? 'reverse' : 'forward';
    view.cardStageId = null;
    view.hudStageId = null;
    updateModeLabel();
    if (!atTop) window.scrollTo(0, clamp(maxY - window.scrollY, 0, maxY));
  }

  function drawSceneZoomed(stage, cx, cy, sceneP, t, scale, alpha) {
    const fn = window.N2T_SCENES && window.N2T_SCENES[stage.visualKey];
    if (!fn || alpha <= 0.004) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    fn(ctx, view.w, view.h, cx, cy, clamp(sceneP, 0, 1), t);
    ctx.restore();
  }

  function updateCardPose(idx, total, localP, globalP) {
    let alpha = 1;
    let dy = 0;

    if (idx === 0) {
      const enter = smooth(0.015, 0.055, globalP);
      alpha = enter;
      dy = (1 - enter) * 20;
    } else {
      const enter = smooth(0.0, 0.14, localP);
      alpha = enter;
      dy = (1 - enter) * 18;
    }

    if (idx < total - 1 && localP > ZOOM_START) {
      const exit = smooth(ZOOM_START, 0.91, localP);
      alpha *= (1 - exit);
      dy -= exit * 12;
    }

    floatingCard.style.opacity = alpha.toFixed(3);
    floatingCard.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
    floatingCard.style.transform = view.w >= 900
      ? `translate3d(0, calc(-50% + ${dy.toFixed(1)}px), 0)`
      : `translate3d(-50%, ${dy.toFixed(1)}px, 0)`;
  }

  function resizeCanvas() {
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.w = Math.max(1, window.innerWidth);
    view.h = Math.max(1, window.innerHeight);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }

  function frame(now) {
    const maxY = maxScrollY();
    if (state.autoPlaying) {
      const elapsed = now - tour.startTime;
      const frac = clamp(elapsed / Math.max(1, tour.duration), 0, 1);
      window.scrollTo(0, tour.startY + (tour.targetY - tour.startY) * frac);
      updateAutoLabel((tour.duration - elapsed) / 1000);
      if (frac >= 1) stopAuto();
    }

    const stages = getStages();
    const n = stages.length;
    const globalP = clamp(window.scrollY / maxY, 0, 1);
    progressFill.style.transform = `scaleX(${globalP.toFixed(4)})`;

    /* 首屏極簡開場標題隨滾動平滑淡出 */
    const introAlpha = 1 - smooth(0.0, 0.055, globalP);
    introOverlay.style.opacity = introAlpha.toFixed(3);
    introOverlay.style.visibility = introAlpha > 0.01 ? 'visible' : 'hidden';
    introStartBtn.style.pointerEvents = introAlpha > 0.25 ? 'auto' : 'none';

    const pos = clamp(globalP, 0, 0.99999) * n;
    const idx = Math.min(n - 1, Math.floor(pos));
    const localP = pos - idx;
    const cur = stages[idx];
    const next = idx < n - 1 ? stages[idx + 1] : null;

    const isZooming = Boolean(next && localP >= ZOOM_START);
    const zt = isZooming ? easeInOutCubic(clamp((localP - ZOOM_START) / (1 - ZOOM_START), 0, 1)) : 0;

    /* 進度計數、左上角訊號 HUD 與右側浮動圖卡同步 */
    const dispIdx = isZooming && zt > 0.55 ? idx + 1 : idx;
    const stepStr = `${String(dispIdx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    if (view.stepText !== stepStr) {
      view.stepText = stepStr;
      stepCounter.textContent = stepStr;
    }
    updateSignalHud(stages[dispIdx]);
    renderCardContent(cur);
    updateCardPose(idx, n, localP, globalP);

    /* 畫布焦點：桌機偏左避開右側浮動圖卡，行動版偏上避開底部圖卡 */
    const cx = view.w >= 900 ? view.w * 0.38 : view.w * 0.5;
    const cy = view.w >= 900 ? view.h * 0.5 : view.h * 0.33;
    const t = now * 0.001;

    /* 繪製順序：1. 環境光暈 → 2. 共用視差背景粒子 → 3. 當前／下一層 Z 軸轉場與雙向流光 */
    const rgbA = cur.rgb;
    const rgbB = next ? next.rgb : cur.rgb;
    const blendedRgb = window.N2T_FX.drawAmbient(ctx, view.w, view.h, cx, cy, rgbA, rgbB, zt, t);
    window.N2T_FX.drawBackdrop(ctx, view.w, view.h, cx, cy, globalP, blendedRgb, t);
    applyThemeRgb(blendedRgb);

    if (isZooming) {
      const isFwd = state.mode === 'forward';
      /* 正述(電→HTML)：拉遠縮小封裝 (1→0.32, 2.6→1, 'out')；倒述(HTML→電)：放大深入拆解 (1→2.6, 0.32→1, 'in') */
      const outScale = isFwd ? 1 - 0.68 * zt : 1 + 1.6 * zt;
      const inScale = isFwd ? 2.6 - 1.6 * zt : 0.32 + 0.68 * zt;
      drawSceneZoomed(cur, cx, cy, 1, t, outScale, 1 - zt);
      drawSceneZoomed(next, cx, cy, 0, t, inScale, zt);
      window.N2T_FX.drawWarp(ctx, view.w, view.h, cx, cy, zt, isFwd ? 'out' : 'in', blendedRgb);
    } else {
      const sceneP = next ? clamp(localP / ZOOM_START, 0, 1) : localP;
      drawSceneZoomed(cur, cx, cy, sceneP, t, 1, 1);
    }

    requestAnimationFrame(frame);
  }

  modeBtn.addEventListener('click', toggleMode);
  autoBtn.addEventListener('click', () => (state.autoPlaying ? stopAuto() : startAuto()));
  introStartBtn.addEventListener('click', () => {
    stopAuto();
    window.scrollTo({ top: Math.round(maxScrollY() * 0.062), behavior: 'smooth' });
  });
  window.addEventListener('wheel', stopAuto, { passive: true });
  window.addEventListener('touchstart', stopAuto, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)) stopAuto();
  });

  updateModeLabel();
  updateAutoLabel(0);
  resizeCanvas();
  new ResizeObserver(resizeCanvas).observe(document.documentElement);
  requestAnimationFrame(frame);
})();

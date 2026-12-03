(() => {
  'use strict';

  const PROJECTS = {
    apura: {
      title: 'APURA',
      summary:
        'Plataforma de precificação e inteligência operacional para oficinas — traduzindo custos, capacidade produtiva e margem em decisões claras no dia a dia.',
      solutions:
        'Pesquisa de Produto, Arquitetura de Informação, UX/UI Design, Design System, Visualização de Dados, Prototipação Interativa.',
      meta: '2026 — Produto Digital (SaaS)<br />Experiência Web &amp; Dashboard',
      nextId: 'the-art-of-touch',
      nextTitle: 'THE ART OF TOUCH',
      customRail: true,
    },
    'the-art-of-touch': {
      title: 'THE ART OF TOUCH',
      summary:
        'Direção criativa e narrativa visual explorando textura, proximidade e ritmo editorial em uma experiência digital sensorial.',
      solutions: 'Direção de Arte, UX/UI Design, Motion Editorial, Design System, Prototipação.',
      meta: '2026 — Experiência Editorial<br />Direção Digital',
      nextId: 'olive-obsession',
      nextTitle: 'OLIVE OBSESSION',
      img: 'assets/the-art-of-touch.png',
    },
    'olive-obsession': {
      title: 'OLIVE OBSESSION',
      summary:
        'Identidade digital e vitrine fotográfica construída em torno de contraste tátil, tipografia precisa e microinterações contidas.',
      solutions: 'Identidade Digital, UX/UI Design, Direção Fotográfica, Interface Interativa.',
      meta: '2026 — Marca &amp; Vitrine Digital<br />Design de Experiência',
      nextId: 'adrift',
      nextTitle: 'ADRIFT',
      img: 'assets/olive-obsession.png',
    },
    adrift: {
      title: 'ADRIFT',
      summary:
        'Estudo de produto e navegação fluida onde o movimento conduz o olhar com silêncio visual e foco total na imagem.',
      solutions: 'Estratégia Digital, UX/UI Design, Motion Design, Engenharia Front-end.',
      meta: '2026 — Experiência Interativa<br />Web &amp; Motion',
      nextId: 'before-the-show',
      nextTitle: 'BEFORE THE SHOW',
      img: 'assets/adrift.png',
    },
    'before-the-show': {
      title: 'BEFORE THE SHOW',
      summary:
        'Atmosfera cinematográfica aplicada a uma plataforma cultural, equilibrando densidade estética com acessibilidade e leitura clara.',
      solutions: 'Arquitetura de Informação, UX/UI Design, Acessibilidade, Design System.',
      meta: '2026 — Plataforma Cultural<br />Produto &amp; Editorial',
      nextId: 'apura',
      nextTitle: 'APURA',
      img: 'assets/before-the-show.png',
    },
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMq = window.matchMedia('(min-width: 861px)');

  /* ------------------------------------------------------------------------
     1. Hydrate Project Data from URL (?p=apura by default)
     ------------------------------------------------------------------------ */
  function hydrateProject() {
    const params = new URLSearchParams(window.location.search);
    const key = (params.get('p') || 'apura').toLowerCase();
    const project = PROJECTS[key] || PROJECTS.apura;

    document.title = `${project.title} — Jhon. Portfólio`;

    const titleEl = document.getElementById('caseTitle');
    const summaryEl = document.getElementById('caseSummary');
    const solutionsEl = document.getElementById('caseSolutions');
    const metaEl = document.getElementById('caseMeta');
    const nextLinkEl = document.getElementById('caseNextLink');
    const railEl = document.getElementById('caseRail');

    if (titleEl) titleEl.textContent = project.title;
    if (summaryEl) summaryEl.textContent = project.summary;
    if (solutionsEl) solutionsEl.textContent = project.solutions;
    if (metaEl) metaEl.innerHTML = project.meta;
    if (nextLinkEl) nextLinkEl.href = `project.html?p=${project.nextId}`;

    // Non-APURA gallery projects get a tailored editorial photo rail using their local asset
    if (!project.customRail && railEl && project.img) {
      railEl.innerHTML = `
        <article class="case-panel case-panel--hero-cover">
          <div class="panel-stage panel-stage--petrol" style="background: #141414;">
            <img class="panel-ambient-img" src="${project.img}" alt="" aria-hidden="true" style="opacity:0.42;filter:blur(10px);" />
            <div class="panel-hero-overlay">
              <span class="panel-hero-kicker">ESTUDO DE CASO</span>
              <span class="panel-hero-wordmark" style="font-size:clamp(42px,5.2vw,84px);">${project.title}</span>
              <span class="panel-hero-caption">DIREÇÃO DIGITAL &amp; EXPERIÊNCIA</span>
            </div>
          </div>
        </article>
        <article class="case-panel case-panel--landscape">
          <div class="panel-stage panel-stage--photo">
            <img src="${project.img}" alt="${project.title}" />
          </div>
        </article>
        <article class="case-panel case-panel--tall">
          <div class="panel-stage panel-stage--photo">
            <img src="${project.img}" alt="${project.title} — enquadramento vertical" style="object-position:center;" />
          </div>
        </article>
        <article class="case-panel case-panel--medium-tall">
          <div class="panel-stage panel-stage--editorial-dark" style="background:#161616;">
            <div class="editorial-card-top">
              <span class="editorial-tag">DIREÇÃO DO PROJETO</span>
              <p class="editorial-statement">${project.summary}</p>
            </div>
            <div class="editorial-metrics" style="grid-template-columns:1fr;">
              <div class="editorial-metric">
                <span class="editorial-metric-label">ENTREGAS</span>
                <span class="editorial-metric-note" style="font-size:14px;color:rgba(255,255,255,0.78);">${project.solutions}</span>
              </div>
            </div>
          </div>
        </article>
      `;
    }
  }

  /* ------------------------------------------------------------------------
     2. Optical Liquid Glass SDF Displacement Map for Top Navbar Capsule
     ------------------------------------------------------------------------ */
  function initNavLiquidGlass() {
    const mapEl = document.getElementById('nav-glass-map');
    if (!mapEl) return;

    const w = 220;
    const h = 56;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(w, h);
    const data = img.data;
    const radius = h / 2;
    const halfInnerW = w / 2 - radius;
    const bevel = 13;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - w / 2;
        const py = y + 0.5 - h / 2;
        const qx = Math.max(0, Math.abs(px) - halfInnerW);
        const distFromCore = Math.hypot(qx, py);
        const distFromEdge = Math.max(0, radius - distFromCore);

        let rVal = 128;
        let gVal = 128;

        if (distFromEdge < bevel && distFromCore > 0.001) {
          const u = 1 - distFromEdge / bevel;
          const strength = Math.pow(u, 2.2);
          const nx = (px < 0 ? -qx : qx) / distFromCore;
          const ny = py / distFromCore;
          rVal = Math.max(0, Math.min(255, Math.round(127.5 - nx * strength * 110)));
          gVal = Math.max(0, Math.min(255, Math.round(127.5 - ny * strength * 110)));
        }

        const idx = (y * w + x) * 4;
        data[idx] = rVal;
        data[idx + 1] = gVal;
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    mapEl.setAttribute('href', canvas.toDataURL('image/png'));

    const supportsSvgBackdrop =
      !!window.chrome && CSS.supports('backdrop-filter', 'url(#nav-liquid-glass)');
    if (supportsSvgBackdrop) {
      document.documentElement.classList.add('has-nav-liquid-glass');
    }
  }

  /* ------------------------------------------------------------------------
     3. Horizontal Stage Scroll Engine (AVEA-style wheel -> horizontal glide)
        Supports vertical wheel, horizontal trackpad, mouse drag & arrow keys
     ------------------------------------------------------------------------ */
  function initHorizontalStage() {
    const viewport = document.getElementById('caseViewport');
    const stage = document.getElementById('caseStage');
    const pctEl = document.getElementById('casePct');
    const hintEl = document.getElementById('caseScrollHint');
    if (!viewport || !stage) return;

    let targetX = 0;
    let currentX = 0;
    let maxScrollX = 0;
    let rafId = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartScroll = 0;
    let dragMoved = 0;

    const measure = () => {
      if (!desktopMq.matches) {
        maxScrollX = 0;
        targetX = 0;
        currentX = 0;
        stage.style.transform = '';
        return;
      }
      const vw = viewport.clientWidth || window.innerWidth;
      const totalW = stage.scrollWidth;
      maxScrollX = Math.max(0, totalW - vw);
      targetX = Math.max(0, Math.min(maxScrollX, targetX));
      currentX = Math.max(0, Math.min(maxScrollX, currentX));
      applyPosition(currentX);
    };

    const applyPosition = (x) => {
      if (!desktopMq.matches) return;
      stage.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;

      const progress = maxScrollX > 0 ? Math.max(0, Math.min(1, x / maxScrollX)) : 0;
      if (pctEl) {
        pctEl.textContent = `${Math.round(progress * 100)}%`;
      }
      if (hintEl) {
        hintEl.classList.toggle('is-hidden', progress > 0.04);
      }
    };

    const tick = () => {
      if (!desktopMq.matches) {
        rafId = 0;
        return;
      }

      if (prefersReducedMotion.matches) {
        currentX = targetX;
      } else {
        currentX += (targetX - currentX) * 0.12;
      }

      applyPosition(currentX);

      if (Math.abs(targetX - currentX) < 0.2) {
        currentX = targetX;
        applyPosition(currentX);
        rafId = 0;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scrollToX = (next) => {
      if (!desktopMq.matches) return;
      targetX = Math.max(0, Math.min(maxScrollX, next));
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Vertical mouse wheel & horizontal trackpad both drive the horizontal stage smoothly
    window.addEventListener(
      'wheel',
      (e) => {
        if (!desktopMq.matches) return;
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        scrollToX(targetX + delta * 1.15);
      },
      { passive: false }
    );

    // Direct mouse grab / drag scrubbing across the editorial rail
    viewport.addEventListener('pointerdown', (e) => {
      if (!desktopMq.matches) return;
      if (e.button !== 0 || (e.target && e.target.closest('a, button'))) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartScroll = targetX;
      dragMoved = 0;
      viewport.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !desktopMq.matches) return;
      const dx = e.clientX - dragStartX;
      dragMoved = Math.max(dragMoved, Math.abs(dx));
      scrollToX(dragStartScroll - dx * 1.25);
    });

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      viewport.classList.remove('is-dragging');
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Keyboard navigation (ArrowLeft / ArrowRight / PageUp / PageDown / Home / End)
    window.addEventListener('keydown', (e) => {
      if (!desktopMq.matches) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      const step = Math.round((viewport.clientWidth || 1200) * 0.45);
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        scrollToX(targetX + step);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToX(targetX - step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToX(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToX(maxScrollX);
      }
    });

    window.addEventListener('resize', measure, { passive: true });
    desktopMq.addEventListener('change', measure);

    // Re-measure once images finish loading
    stage.querySelectorAll('img').forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', measure, { once: true });
      }
    });

    measure();
  }

  /* ------------------------------------------------------------------------
     4. Velocity-Reactive Optical Mouse Circle (100px rest -> ~265px fast,
        #ff5a1f default -> #3F0066 on interactive hover, synced with Jhon.)
     ------------------------------------------------------------------------ */
  function initOpticalCursor() {
    const invertEl = document.getElementById('caseCursorInvert');
    const tintEl = document.getElementById('caseCursorTint');
    const navBrandContrastEl = document.getElementById('navBrandContrast');
    if (!invertEl || !tintEl) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    const REST_SIZE = 100;
    const MAX_VELOCITY_BOOST = 165;
    const PRESS_DELTA = -14;

    const layers = [invertEl, tintEl];
    document.body.classList.add('has-custom-cursor');

    let targetX = -300;
    let targetY = -300;
    let currentX = -300;
    let currentY = -300;
    let currentSize = REST_SIZE;
    let smoothedSpeed = 0;
    let lastMoveX = -300;
    let lastMoveY = -300;
    let lastMoveTime = 0;
    let lastFrameTime = 0;
    let isPressed = false;
    let visible = false;
    let rafId = 0;

    const syncLogoContrast = () => {
      if (!navBrandContrastEl) return;
      if (!visible) {
        navBrandContrastEl.style.clipPath = 'circle(0px at -300px -300px)';
        return;
      }
      const brandRect = navBrandContrastEl.getBoundingClientRect();
      const radius = currentSize / 2;
      const localX = currentX - brandRect.left;
      const localY = currentY - brandRect.top;
      navBrandContrastEl.style.clipPath = `circle(${radius.toFixed(2)}px at ${localX.toFixed(2)}px ${localY.toFixed(2)}px)`;
    };

    const applyVisuals = (x, y, size) => {
      const outer = size.toFixed(2);
      const inner = Math.max(0, size - 2).toFixed(2);
      const transformVal = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`;

      tintEl.style.width = `${outer}px`;
      tintEl.style.height = `${outer}px`;
      tintEl.style.transform = transformVal;

      invertEl.style.width = `${inner}px`;
      invertEl.style.height = `${inner}px`;
      invertEl.style.transform = transformVal;

      syncLogoContrast();
    };

    const ensureLoop = () => {
      if (!rafId && visible) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(renderCursor);
      }
    };

    const getTargetSize = () => {
      const speedNorm = Math.min(1, smoothedSpeed / 2200);
      const velocityBoost = prefersReducedMotion.matches
        ? 0
        : Math.pow(speedNorm, 0.78) * MAX_VELOCITY_BOOST;
      return Math.max(82, REST_SIZE + velocityBoost + (isPressed ? PRESS_DELTA : 0));
    };

    const renderCursor = (now) => {
      if (!visible) {
        rafId = 0;
        syncLogoContrast();
        return;
      }

      const dtFrame = Math.min(48, Math.max(4, now - (lastFrameTime || now)));
      lastFrameTime = now;
      const frameScale = dtFrame / 16.67;

      if (now - lastMoveTime > 20) {
        smoothedSpeed *= Math.pow(0.84, frameScale);
        if (smoothedSpeed < 3) smoothedSpeed = 0;
      }

      const targetSize = getTargetSize();

      if (prefersReducedMotion.matches) {
        currentX = targetX;
        currentY = targetY;
        currentSize = targetSize;
      } else {
        const posAlpha = 1 - Math.pow(1 - 0.24, frameScale);
        currentX += (targetX - currentX) * posAlpha;
        currentY += (targetY - currentY) * posAlpha;

        const sizeRate = targetSize > currentSize ? 0.24 : 0.11;
        const sizeAlpha = 1 - Math.pow(1 - sizeRate, frameScale);
        currentSize += (targetSize - currentSize) * sizeAlpha;
      }

      applyVisuals(currentX, currentY, currentSize);

      const settled =
        Math.abs(targetX - currentX) < 0.15 &&
        Math.abs(targetY - currentY) < 0.15 &&
        smoothedSpeed === 0 &&
        Math.abs(targetSize - currentSize) < 0.15;

      if (settled) {
        currentX = targetX;
        currentY = targetY;
        currentSize = targetSize;
        applyVisuals(currentX, currentY, currentSize);
        rafId = 0;
      } else {
        rafId = requestAnimationFrame(renderCursor);
      }
    };

    const hide = () => {
      visible = false;
      isPressed = false;
      smoothedSpeed = 0;
      currentSize = REST_SIZE;
      layers.forEach((el) => el.classList.remove('is-visible', 'is-hover'));
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      syncLogoContrast();
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const now = performance.now();
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        currentX = e.clientX;
        currentY = e.clientY;
        currentSize = REST_SIZE;
        smoothedSpeed = 0;
        lastMoveX = e.clientX;
        lastMoveY = e.clientY;
        lastMoveTime = now;
        visible = true;
        applyVisuals(currentX, currentY, currentSize);
        layers.forEach((el) => el.classList.add('is-visible'));
      } else {
        const dt = Math.max(4, now - lastMoveTime);
        const dist = Math.hypot(e.clientX - lastMoveX, e.clientY - lastMoveY);
        const instantSpeed = (dist / dt) * 1000;
        smoothedSpeed = smoothedSpeed * 0.45 + instantSpeed * 0.55;
        lastMoveX = e.clientX;
        lastMoveY = e.clientY;
        lastMoveTime = now;
      }

      const isInteractive = Boolean(e.target && e.target.closest && e.target.closest('a, button'));
      tintEl.classList.toggle('is-hover', isInteractive);
      ensureLoop();
    });

    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (visible) {
        isPressed = true;
        ensureLoop();
      }
    });

    window.addEventListener('pointerup', () => {
      if (isPressed) {
        isPressed = false;
        ensureLoop();
      }
    });
  }

  hydrateProject();
  initNavLiquidGlass();
  initHorizontalStage();
  initOpticalCursor();
})();

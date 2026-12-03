(() => {
  'use strict';

  /**
   * 5 canonical photographs in the exact Figma carousel order starting from
   * the centered opening slide (index 0 = "Apple of My Eye").
   */
  const CANONICAL_SLIDES = [
    {
      id: 'apura',
      regular: 'APURA',
      italic: '',
      fullTitle: 'APURA',
      img: 'assets/apura.png',
      imgClass: 'slide-img--apura',
      frameless: true,
      alt: 'Interface do projeto APURA — painel de precificação e gestão para oficinas',
      picLabel: 'PROJETO 2',
    },
    {
      id: 'the-art-of-touch',
      regular: 'The Art of',
      italic: ' Touch',
      fullTitle: 'The Art of Touch',
      img: 'assets/the-art-of-touch.png',
      imgClass: 'slide-img--the-art-of-touch',
      alt: 'Intimate macro photograph titled The Art of Touch',
      picLabel: 'PROJETO 3',
    },
    {
      id: 'olive-obsession',
      regular: 'Olive',
      italic: ' Obsession',
      fullTitle: 'Olive Obsession',
      img: 'assets/olive-obsession.png',
      imgClass: 'slide-img--olive-obsession',
      alt: 'Editorial still life photograph titled Olive Obsession',
      picLabel: 'PROJETO 4',
    },
    {
      id: 'adrift',
      regular: '',
      italic: 'Adrift',
      fullTitle: 'Adrift',
      img: 'assets/adrift.png',
      imgClass: 'slide-img--adrift',
      alt: 'Atmospheric photograph titled Adrift',
      picLabel: 'PROJETO 5',
    },
    {
      id: 'before-the-show',
      regular: 'Before the',
      italic: ' Show',
      fullTitle: 'Before the Show',
      img: 'assets/before-the-show.png',
      imgClass: 'slide-img--before-the-show',
      alt: 'Rows of deep green velvet cinema seats before a show',
      picLabel: 'PROJETO 1',
    },
  ];

  /**
   * 9-slot physical track centered on Slot 2 (pos = 0 = "Apple of My Eye").
   * Extra buffers on both ends allow seamless infinite wrap-around during
   * bidirectional mouse drag, wheel scrubbing, clicks, and slow auto-advance.
   */
  const HOME_SLOT = 2;
  const SLIDE_COUNT = CANONICAL_SLIDES.length;
  const TRACK_SLOTS = [
    { canonicalIndex: 3, nodeId: '0:92-pre', hasDivider: true },
    { canonicalIndex: 4, nodeId: '0:92', hasDivider: true },
    { canonicalIndex: 0, nodeId: '0:99', hasDivider: true },
    { canonicalIndex: 1, nodeId: '0:106', hasDivider: true },
    { canonicalIndex: 2, nodeId: '0:113', hasDivider: true },
    { canonicalIndex: 3, nodeId: '0:120', hasDivider: true },
    { canonicalIndex: 4, nodeId: '0:127', hasDivider: true },
    { canonicalIndex: 0, nodeId: '0:134', hasDivider: true },
    { canonicalIndex: 1, nodeId: '0:141', hasDivider: false },
  ];

  // Calm editorial rhythm: ~4.2s viewing hold + 1.35s Figma-eased glide (~5.55s/slide)
  const AUTO_HOLD_MS = 4200;
  const GLIDE_DURATION_MS = 1350;
  const SNAP_DURATION_MS = 820;

  const stageEl = document.getElementById('galleryStage');
  const viewportEl = document.getElementById('galleryViewport');
  const trackEl = document.getElementById('carouselTrack');
  const liveRegion = document.getElementById('liveRegion');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cardEls = [];
  const mediaEls = [];
  const captionEls = [];

  let isGalleryInView = false;
  let isUserPaused = prefersReducedMotion.matches;
  let isPointerHoveringPauseZone = false;

  // Continuous carousel position state (pos = 0 -> Slot 2 "Apple of My Eye")
  let currentPos = 0;
  let stridePx = 705;
  let activeCanonicalIdx = 0;

  // Active glide animation state
  let glide = null; // { from, to, startTime, duration }
  let lastHoldTimestamp = performance.now();

  // Mouse / touch drag state
  let isDragging = false;
  let hasPointerCapture = false;
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartPos = 0;
  let dragMovedPx = 0;
  let lastDragX = 0;
  let lastDragTime = 0;
  let dragVelocityPxPerMs = 0;
  let suppressClickUntil = 0;

  /* ------------------------------------------------------------------------
     Math Helpers (Exact Figma Cubic Bezier & Smooth Interpolation)
     ------------------------------------------------------------------------ */
  function makeCubicBezier(x1, y1, x2, y2) {
    const sampleX = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const sampleY = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    const slopeX = (t) => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;

    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) {
        const dx = sampleX(t) - x;
        const d = slopeX(t);
        if (Math.abs(dx) < 1e-5 || Math.abs(d) < 1e-6) break;
        t = Math.max(0, Math.min(1, t - dx / d));
      }
      return sampleY(t);
    };
  }

  const easeFigmaTrack = makeCubicBezier(0.5, 0, 0.2, 1);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function wrapCanonical(index) {
    return ((index % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;
  }

  function wrapPos(p) {
    let v = p;
    while (v >= SLIDE_COUNT) v -= SLIDE_COUNT;
    while (v < 0) v += SLIDE_COUNT;
    return v;
  }

  /* ------------------------------------------------------------------------
     0. Adaptive Top Navbar Theme (Light over Hero/Contact, Dark over Gallery)
     ------------------------------------------------------------------------ */
  function initTopNavbar() {
    const navEl = document.getElementById('siteNav');
    const heroEl = document.getElementById('hero');
    const galleryEl = document.getElementById('galleryStage');
    const contactEl = document.getElementById('contact');
    if (!navEl || !heroEl || !galleryEl || !contactEl) return;

    const navLinks = Array.from(navEl.querySelectorAll('.nav-link'));

    const updateNavState = () => {
      const probeY = 36; // Probe right behind the fixed navbar center
      const galleryRect = galleryEl.getBoundingClientRect();
      const contactRect = contactEl.getBoundingClientRect();

      const onDark = galleryRect.top <= probeY && galleryRect.bottom > probeY;
      navEl.classList.toggle('is-on-dark', onDark);

      let activeSection = 'hero';
      if (contactRect.top <= window.innerHeight * 0.45) {
        activeSection = 'contact';
      } else if (galleryRect.top <= window.innerHeight * 0.45) {
        activeSection = 'galleryStage';
      }

      navLinks.forEach((link) => {
        const isActive = link.dataset.section === activeSection;
        link.classList.toggle('is-active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    updateNavState();
    window.addEventListener('scroll', updateNavState, { passive: true });
    window.addEventListener('resize', updateNavState, { passive: true });

    // Generate rounded-capsule SDF refraction displacement map for the Liquid Glass nav pill
    initNavLiquidGlassMap();
  }

  function initNavLiquidGlassMap() {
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
        // Signed distance to a rounded pill capsule centered in (w, h)
        const px = x + 0.5 - w / 2;
        const py = y + 0.5 - h / 2;
        const qx = Math.max(0, Math.abs(px) - halfInnerW);
        const distFromCore = Math.hypot(qx, py);
        const distFromEdge = Math.max(0, radius - distFromCore);

        let rVal = 128;
        let gVal = 128;

        if (distFromEdge < bevel && distFromCore > 0.001) {
          // u = 0 at inner flat plateau, u = 1 at outer curved glass rim
          const u = 1 - distFromEdge / bevel;
          const strength = Math.pow(u, 2.2);
          // Outward capsule normal -> sample INWARD (-nx, -ny) for convex Liquid Glass lens bend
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
     0a. Hero Dashed PATH_TRIM Calligraphic Ribbon (Vector 13188)
         Solid #D5D5D5 base + tapered soft-edged dark striped wave gliding left -> right
         Enters completely from off-path on the left and exits smoothly past the right tip
     ------------------------------------------------------------------------ */
  function initHeroRibbonTrim() {
    const pathEl = document.getElementById('heroRibbonStripes');
    if (!pathEl || typeof pathEl.getTotalLength !== 'function') return;

    const totalLen = pathEl.getTotalLength();
    if (!totalLen || !Number.isFinite(totalLen)) return;

    // Constant 5.2u stripe pitch with smooth tapered density at leading & trailing edges
    // (0.35u hairlines -> 2.6u full stripes -> 0.35u hairlines) so both ends melt softly
    const pitch = 5.2;
    const maxDash = pitch * 0.5;
    const minDash = 0.35;
    const segmentLen = totalLen * 0.088;
    const dashCount = Math.max(16, Math.round(segmentLen / pitch));
    const taperCount = Math.min(22, Math.floor(dashCount * 0.3));

    const parts = [];
    let occupied = 0;

    for (let i = 0; i < dashCount; i++) {
      const edgeDist = Math.min(i, dashCount - 1 - i);
      let dashW = maxDash;
      if (edgeDist < taperCount) {
        const u = (edgeDist + 0.5) / taperCount;
        const smooth = u * u * (3 - 2 * u);
        dashW = minDash + (maxDash - minDash) * smooth;
      }
      const gapW = pitch - dashW;
      const d = Number(dashW.toFixed(3));
      parts.push(d);
      occupied += d;

      if (i < dashCount - 1) {
        const g = Number(gapW.toFixed(3));
        parts.push(g);
        occupied += g;
      }
    }

    // Trailing gap strictly longer than totalLen guarantees a clean single wave
    // entering completely from off the left end and exiting completely past the right end
    const trailingGap = Number((totalLen + 120).toFixed(3));
    parts.push(trailingGap);

    pathEl.setAttribute('stroke-dasharray', parts.join(' '));
    // Vector 13188 path runs right (s=0) -> left (s=totalLen):
    // dashoffset = -totalLen puts the wave completely past the left tip,
    // dashoffset = +occupied puts the wave completely past the right tip.
    pathEl.style.setProperty('--hero-trim-start', `${(-totalLen).toFixed(3)}`);
    pathEl.style.setProperty('--hero-trim-end', `${occupied.toFixed(3)}`);
  }

  /* ------------------------------------------------------------------------
     0b. Velocity-Reactive High-Contrast Orange Cursor (Shared by #hero & #contact)
         Rests at 100px when stationary and expands smoothly up to ~265px with speed
         Two synced layers + pixel-exact circular clip-path sync on Jhon. & pergunta.
     ------------------------------------------------------------------------ */
  const navBrandContrastEl = document.getElementById('navBrandContrast');
  let activeLogoCursorOwner = null;

  function attachOrangeCursor(sectionId, invertId, tintId) {
    const sectionEl = document.getElementById(sectionId);
    const invertEl = document.getElementById(invertId);
    const tintEl = document.getElementById(tintId);
    if (!sectionEl || !invertEl || !tintEl) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    const REST_SIZE = 100;
    const MAX_VELOCITY_BOOST = 165; // Swells smoothly from 100px -> 265px at fast speeds
    const PRESS_DELTA = -14;

    const layers = [invertEl, tintEl];
    sectionEl.classList.add('has-custom-cursor');

    let targetX = -300;
    let targetY = -300;
    let currentX = -300;
    let currentY = -300;
    let currentSize = REST_SIZE;
    let smoothedSpeed = 0; // px/s
    let lastMoveX = -300;
    let lastMoveY = -300;
    let lastMoveTime = 0;
    let lastFrameTime = 0;
    let lastClientX = -300;
    let lastClientY = -300;
    let isPressed = false;
    let visible = false;
    let rafId = 0;

    const localContrastEls = Array.from(sectionEl.querySelectorAll('[data-cursor-contrast]'));

    const clearLogoContrast = () => {
      if (navBrandContrastEl && activeLogoCursorOwner === sectionId) {
        navBrandContrastEl.style.clipPath = 'circle(0px at -300px -300px)';
        activeLogoCursorOwner = null;
      }
      localContrastEls.forEach((el) => {
        el.style.clipPath = 'circle(0px at -300px -300px)';
      });
    };

    const syncLogoContrast = () => {
      if (!visible) {
        clearLogoContrast();
        return;
      }

      const secRect = sectionEl.getBoundingClientRect();
      const circleViewportX = secRect.left + currentX;
      const circleViewportY = secRect.top + currentY;
      const radius = currentSize / 2;

      if (navBrandContrastEl) {
        const brandRect = navBrandContrastEl.getBoundingClientRect();
        const overlapsLogo = secRect.top <= brandRect.bottom && secRect.bottom >= brandRect.top;

        if (!overlapsLogo) {
          if (activeLogoCursorOwner === sectionId) {
            navBrandContrastEl.style.clipPath = 'circle(0px at -300px -300px)';
            activeLogoCursorOwner = null;
          }
        } else {
          const localX = circleViewportX - brandRect.left;
          const localY = circleViewportY - brandRect.top;
          activeLogoCursorOwner = sectionId;
          navBrandContrastEl.style.clipPath = `circle(${radius.toFixed(2)}px at ${localX.toFixed(2)}px ${localY.toFixed(2)}px)`;
        }
      }

      localContrastEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const localX = circleViewportX - rect.left;
        const localY = circleViewportY - rect.top;
        el.style.clipPath = `circle(${radius.toFixed(2)}px at ${localX.toFixed(2)}px ${localY.toFixed(2)}px)`;
      });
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
      const pressOffset = isPressed ? PRESS_DELTA : 0;
      return Math.max(82, REST_SIZE + velocityBoost + pressOffset);
    };

    const renderCursor = (now) => {
      if (!visible) {
        rafId = 0;
        clearLogoContrast();
        return;
      }

      const dtFrame = Math.min(48, Math.max(4, now - (lastFrameTime || now)));
      lastFrameTime = now;
      const frameScale = dtFrame / 16.67;

      // Decay tracked pointer speed smoothly once movement slows or stops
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

        // Asymmetric organic feel: swells quickly on fast movement, settles gently back to 100px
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

    const showAt = (clientX, clientY) => {
      const now = performance.now();
      const rect = sectionEl.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      lastClientX = clientX;
      lastClientY = clientY;
      targetX = localX;
      targetY = localY;

      if (!visible) {
        currentX = localX;
        currentY = localY;
        currentSize = REST_SIZE;
        smoothedSpeed = 0;
        lastMoveX = localX;
        lastMoveY = localY;
        lastMoveTime = now;
        visible = true;
        applyVisuals(currentX, currentY, currentSize);
        layers.forEach((el) => el.classList.add('is-visible'));
      } else {
        const dt = Math.max(4, now - lastMoveTime);
        const dist = Math.hypot(localX - lastMoveX, localY - lastMoveY);
        const instantSpeed = (dist / dt) * 1000;
        smoothedSpeed = smoothedSpeed * 0.45 + instantSpeed * 0.55;
        lastMoveX = localX;
        lastMoveY = localY;
        lastMoveTime = now;
      }

      ensureLoop();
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
      clearLogoContrast();
    };

    const isPointInsideSection = (clientX, clientY) => {
      const rect = sectionEl.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    };

    // Track pointer globally so moving over the fixed top navbar (Jhon.) inside
    // #hero or #contact never falsely triggers pointerleave
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (isPointInsideSection(e.clientX, e.clientY)) {
        showAt(e.clientX, e.clientY);
        const isInteractive = Boolean(e.target && e.target.closest && e.target.closest('a, button'));
        tintEl.classList.toggle('is-hover', isInteractive);
      } else if (visible) {
        hide();
      }
    });

    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (visible && isPointInsideSection(e.clientX, e.clientY)) {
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

    window.addEventListener(
      'scroll',
      () => {
        if (!visible) return;
        if (!isPointInsideSection(lastClientX, lastClientY)) {
          hide();
        } else {
          syncLogoContrast();
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     0b. Contact Section One-Click Email Copy
     ------------------------------------------------------------------------ */
  function initContactCopy() {
    const copyBtn = document.getElementById('copyEmailBtn');
    if (!copyBtn) return;

    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'jhonatan_ferreira@outlook.com.br';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const temp = document.createElement('textarea');
          temp.value = email;
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        copyBtn.textContent = 'Copiado';
        copyBtn.classList.add('is-copied');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.textContent = 'Copiar';
          copyBtn.classList.remove('is-copied');
        }, 2200);
      } catch (_) {
        copyBtn.textContent = 'E-mail pronto';
      }
    });
  }

  /* ------------------------------------------------------------------------
     1. Full-Viewport Liquid Glass Bevel Refraction Filter (Figma 0:145)
     ------------------------------------------------------------------------ */
  function measureStride() {
    if (cardEls.length >= 2) {
      const r0 = cardEls[0].getBoundingClientRect();
      const r1 = cardEls[1].getBoundingClientRect();
      const measured = Math.abs(r1.left - r0.left);
      if (measured > 10) {
        stridePx = measured;
        return;
      }
    }
    const vw = viewportEl ? viewportEl.clientWidth : window.innerWidth;
    const vh = viewportEl ? viewportEl.clientHeight : window.innerHeight;
    const u = Math.min(vw / 1114, vh / 687);
    stridePx = 705 * u;
  }

  function updateLiquidGlassFilter() {
    measureStride();

    const dispMapEl = document.getElementById('glass-disp-map');
    const maskEl = document.getElementById('glass-bevel-mask');
    const dispR = document.getElementById('glass-disp-r');
    const dispG = document.getElementById('glass-disp-g');
    const dispB = document.getElementById('glass-disp-b');
    if (!dispMapEl || !maskEl || !dispR || !dispG || !dispB || !viewportEl) return;

    const vw = viewportEl.clientWidth;
    const vh = viewportEl.clientHeight;
    if (vw <= 0 || vh <= 0) return;

    const sampleCard = cardEls[0];
    const u = sampleCard
      ? sampleCard.getBoundingClientRect().width / 630
      : Math.min(vw / 1114, vh / 687);

    const availableEdge = Math.max(0, vw / 2 - 416 * u);
    const bevelPx = Math.min(148 * u, availableEdge);

    if (bevelPx < 24 || vw <= 560) {
      document.documentElement.classList.remove('has-liquid-glass');
      stageEl.style.setProperty('--glass-rim-w', '18px');
      return;
    }

    stageEl.style.setProperty('--glass-rim-w', `${bevelPx.toFixed(1)}px`);

    const maxDispPx = bevelPx * 0.96;
    const scaleG = Math.max(40, Math.round(maxDispPx * 2.08));
    const scaleR = Math.round(scaleG * 0.968);
    const scaleB = Math.round(scaleG * 1.032);

    dispR.setAttribute('scale', String(scaleR));
    dispG.setAttribute('scale', String(scaleG));
    dispB.setAttribute('scale', String(scaleB));

    const w = 512;
    const h = 64;
    const bevelFrac = Math.min(0.45, bevelPx / vw);
    const maxNormX = maxDispPx / (scaleG * 0.5);

    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = w;
    dispCanvas.height = h;
    const dispCtx = dispCanvas.getContext('2d');

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const maskCtx = maskCanvas.getContext('2d');

    if (!dispCtx || !maskCtx) return;

    const dispImg = dispCtx.createImageData(w, h);
    const maskImg = maskCtx.createImageData(w, h);
    const dData = dispImg.data;
    const mData = maskImg.data;

    for (let x = 0; x < w; x++) {
      const nx = x / (w - 1);
      const inLeft = nx < bevelFrac;
      const inRight = nx > 1 - bevelFrac;

      if (!inLeft && !inRight) {
        for (let y = 0; y < h; y++) {
          const idx = (y * w + x) * 4;
          dData[idx] = 128;
          dData[idx + 1] = 128;
          dData[idx + 2] = 128;
          dData[idx + 3] = 255;

          mData[idx] = 0;
          mData[idx + 1] = 0;
          mData[idx + 2] = 0;
          mData[idx + 3] = 0;
        }
        continue;
      }

      const distFrac = inLeft ? nx : 1 - nx;
      const uBevel = Math.max(0, Math.min(1, 1 - distFrac / bevelFrac));
      const dir = inLeft ? 1 : -1;

      const dispNormX = dir * Math.pow(uBevel, 3.8) * maxNormX;
      const rVal = Math.max(0, Math.min(255, Math.round(127.5 + dispNormX * 127.5)));
      const maskAlpha = Math.max(0, Math.min(255, Math.round(Math.min(1, uBevel / 0.14) * 255)));
      const splayStrength = Math.pow(uBevel, 2.5) * 0.09;

      for (let y = 0; y < h; y++) {
        const ny = (y / (h - 1)) * 2 - 1;
        const dispNormY = -ny * splayStrength;
        const gVal = Math.max(0, Math.min(255, Math.round(127.5 + dispNormY * 127.5)));

        const idx = (y * w + x) * 4;
        dData[idx] = rVal;
        dData[idx + 1] = gVal;
        dData[idx + 2] = 128;
        dData[idx + 3] = 255;

        mData[idx] = 255;
        mData[idx + 1] = 255;
        mData[idx + 2] = 255;
        mData[idx + 3] = maskAlpha;
      }
    }

    dispCtx.putImageData(dispImg, 0, 0);
    maskCtx.putImageData(maskImg, 0, 0);

    dispMapEl.setAttribute('href', dispCanvas.toDataURL('image/png'));
    maskEl.setAttribute('href', maskCanvas.toDataURL('image/png'));
    document.documentElement.classList.add('has-liquid-glass');
  }

  /* ------------------------------------------------------------------------
     2. Build 9-Slot Carousel Track & Navigation Dots
     ------------------------------------------------------------------------ */
  function buildTrack() {
    const fragment = document.createDocumentFragment();

    TRACK_SLOTS.forEach((slot, slotIdx) => {
      const slide = CANONICAL_SLIDES[slot.canonicalIndex];

      const article = document.createElement('article');
      article.className = 'slide-card';
      article.dataset.slotIndex = String(slotIdx);
      article.dataset.canonicalIndex = String(slot.canonicalIndex);
      article.dataset.nodeId = slot.nodeId;
      article.setAttribute('aria-label', slide.fullTitle);

      const pill = document.createElement('div');
      pill.className = slide.frameless ? 'slide-pill slide-pill--frameless' : 'slide-pill';
      pill.setAttribute('role', 'button');
      pill.setAttribute('tabindex', slotIdx >= HOME_SLOT && slotIdx < HOME_SLOT + SLIDE_COUNT ? '0' : '-1');
      pill.setAttribute('aria-label', `Abrir estudo de caso: ${slide.fullTitle}`);

      const media = document.createElement('div');
      media.className = 'slide-media';

      const img = document.createElement('img');
      img.className = `slide-img ${slide.imgClass}`;
      img.src = slide.img;
      img.alt = slide.alt;
      img.decoding = 'async';
      img.loading = slotIdx <= 4 ? 'eager' : 'lazy';
      img.draggable = false;

      media.appendChild(img);
      pill.appendChild(media);

      // Hovering the active centered pill pauses auto-advance gently so user can admire it
      pill.addEventListener('pointerenter', () => {
        const slotPos = slotIdx - HOME_SLOT;
        if (Math.abs(slotPos - currentPos) < 0.45) {
          isPointerHoveringPauseZone = true;
        }
      });

      pill.addEventListener('pointerleave', () => {
        isPointerHoveringPauseZone = false;
        lastHoldTimestamp = performance.now();
      });

      // Clicking the active centered card opens its project page; clicking a peeking side card glides to it
      pill.addEventListener('click', () => {
        if (performance.now() < suppressClickUntil) return;
        const targetSlotPos = slotIdx - HOME_SLOT;
        if (Math.abs(targetSlotPos - currentPos) < 0.25) {
          window.location.href = `project.html?p=${encodeURIComponent(slide.id)}`;
        } else {
          glideToPos(targetSlotPos, SNAP_DURATION_MS);
        }
      });

      pill.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const targetSlotPos = slotIdx - HOME_SLOT;
          if (Math.abs(targetSlotPos - currentPos) < 0.25) {
            window.location.href = `project.html?p=${encodeURIComponent(slide.id)}`;
          } else {
            glideToCanonical(slot.canonicalIndex);
          }
        }
      });

      const caption = document.createElement('p');
      caption.className = 'slide-caption';

      if (slide.regular) {
        const regSpan = document.createElement('span');
        regSpan.className = 'slide-caption__regular';
        regSpan.textContent = slide.regular;
        caption.appendChild(regSpan);
      }
      if (slide.italic) {
        const italicSpan = document.createElement('span');
        italicSpan.className = 'slide-caption__italic';
        italicSpan.textContent = slide.italic;
        caption.appendChild(italicSpan);
      }

      article.appendChild(pill);
      article.appendChild(caption);
      fragment.appendChild(article);

      cardEls.push(article);
      mediaEls.push(media);
      captionEls.push(caption);

      if (slot.hasDivider) {
        const divider = document.createElement('div');
        divider.className = 'slide-divider';
        divider.setAttribute('aria-hidden', 'true');

        const label = document.createElement('span');
        label.className = 'divider-label';
        label.textContent = slide.picLabel;

        const lineSlot = document.createElement('div');
        lineSlot.className = 'divider-line-slot';

        const rotator = document.createElement('div');
        rotator.className = 'divider-line-rotator';

        const lineImg = document.createElement('img');
        lineImg.className = 'divider-line-img';
        lineImg.src = 'assets/divider-line.svg';
        lineImg.alt = '';
        lineImg.width = 389;
        lineImg.height = 3;
        lineImg.draggable = false;

        rotator.appendChild(lineImg);
        lineSlot.appendChild(rotator);
        divider.appendChild(label);
        divider.appendChild(lineSlot);
        fragment.appendChild(divider);
      }
    });

    trackEl.appendChild(fragment);
  }

  /* ------------------------------------------------------------------------
     3. Unified Smooth Carousel Renderer & Navigation Engine
     ------------------------------------------------------------------------ */
  function renderGalleryState(pos) {
    const translateX = -pos * stridePx;
    trackEl.style.transform = `translate3d(${translateX.toFixed(2)}px, -50%, 0)`;

    for (let i = 0; i < TRACK_SLOTS.length; i++) {
      const dist = Math.abs(i - HOME_SLOT - pos);
      const slide = CANONICAL_SLIDES[TRACK_SLOTS[i].canonicalIndex];

      // Photo pills zoom 1.0 -> 1.2 inside their clipped oval; frameless UI cards gently recede 1.0 -> 0.94
      const tZoom = Math.min(1, dist);
      const scale = slide.frameless
        ? 1 - 0.06 * easeInOut(tZoom)
        : 1 + 0.2 * easeInOut(tZoom);
      mediaEls[i].style.transform = `scale(${scale.toFixed(4)})`;

      // Smooth caption crossfade synced to center proximity
      let opacity = 0;
      if (dist <= 0.16) {
        opacity = 1;
      } else if (dist < 0.56) {
        const fadeT = (dist - 0.16) / 0.4;
        opacity = 1 - easeInOut(fadeT);
      }
      captionEls[i].style.opacity = opacity.toFixed(3);
    }

    const nearestCanonical = wrapCanonical(Math.round(pos));
    if (nearestCanonical !== activeCanonicalIdx) {
      activeCanonicalIdx = nearestCanonical;
    }
  }

  function announceSlide(idx) {
    const slide = CANONICAL_SLIDES[idx];
    if (slide && liveRegion) {
      liveRegion.textContent = `${slide.fullTitle}, slide ${idx + 1} of ${SLIDE_COUNT}`;
    }
  }

  function updatePlayButtonState() {
    stageEl.classList.toggle('is-paused', isUserPaused);
  }

  function glideToPos(targetPos, durationMs = SNAP_DURATION_MS) {
    // Keep target within safe 9-slot bounds [-1, 5] before starting glide
    let from = currentPos;
    let to = targetPos;

    if (to > SLIDE_COUNT) {
      from -= SLIDE_COUNT;
      to -= SLIDE_COUNT;
      currentPos = from;
    } else if (to < -1) {
      from += SLIDE_COUNT;
      to += SLIDE_COUNT;
      currentPos = from;
    }

    if (prefersReducedMotion.matches || durationMs <= 10) {
      glide = null;
      currentPos = wrapPos(Math.round(to));
      lastHoldTimestamp = performance.now();
      renderGalleryState(currentPos);
      announceSlide(wrapCanonical(Math.round(currentPos)));
      return;
    }

    glide = {
      from,
      to,
      startTime: performance.now(),
      duration: durationMs,
    };
    lastHoldTimestamp = performance.now();
    announceSlide(wrapCanonical(Math.round(to)));
  }

  function glideToCanonical(targetCanonicalIdx) {
    const base = glide ? Math.round(glide.to) : Math.round(currentPos);
    const currentCanon = wrapCanonical(base);
    let delta = targetCanonicalIdx - currentCanon;
    // Choose shortest wrap-around path
    if (delta > SLIDE_COUNT / 2) delta -= SLIDE_COUNT;
    if (delta < -SLIDE_COUNT / 2) delta += SLIDE_COUNT;
    glideToPos(base + delta, SNAP_DURATION_MS);
  }

  function stepBy(delta) {
    const base = glide ? Math.round(glide.to) : Math.round(currentPos);
    glideToPos(base + delta, SNAP_DURATION_MS);
  }

  function togglePlayPause() {
    if (prefersReducedMotion.matches) return;
    isUserPaused = !isUserPaused;
    lastHoldTimestamp = performance.now();
    updatePlayButtonState();
  }

  function tickCarousel(now) {
    if (isDragging) {
      renderGalleryState(currentPos);
    } else if (glide) {
      const elapsed = now - glide.startTime;
      const t = Math.min(1, elapsed / glide.duration);
      const eased = easeFigmaTrack(t);
      currentPos = glide.from + (glide.to - glide.from) * eased;

      if (t >= 1) {
        currentPos = wrapPos(Math.round(glide.to));
        glide = null;
        lastHoldTimestamp = now;
      }
      renderGalleryState(currentPos);
    } else {
      // Calm auto-advance when visible, unpaused, and user isn't hovering the active photo
      if (
        !isUserPaused &&
        !isPointerHoveringPauseZone &&
        !prefersReducedMotion.matches &&
        isGalleryInView
      ) {
        if (now - lastHoldTimestamp >= AUTO_HOLD_MS) {
          const nextTarget = Math.round(currentPos) + 1;
          glideToPos(nextTarget, GLIDE_DURATION_MS);
        }
      } else {
        // Keep hold timer fresh while paused/hovering so resume feels gentle, never abrupt
        if (isPointerHoveringPauseZone || !isGalleryInView) {
          lastHoldTimestamp = now;
        }
      }
    }

    requestAnimationFrame(tickCarousel);
  }

  /* ------------------------------------------------------------------------
     4. Rich Mouse Drag, Wheel Scrubbing, Hover & Keyboard Controls
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // 1:1 Direct Mouse / Touch Drag Scrubbing
    viewportEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      measureStride();
      glide = null;
      isDragging = true;
      hasPointerCapture = false;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartPos = currentPos;
      dragMovedPx = 0;
      lastDragX = e.clientX;
      lastDragTime = performance.now();
      dragVelocityPxPerMs = 0;
    });

    viewportEl.addEventListener('pointermove', (e) => {
      if (!isDragging || e.pointerId !== dragPointerId) return;

      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;

      // On touch, allow vertical page scrolling back up to Hero if gesture is strongly vertical
      if (e.pointerType === 'touch' && dragMovedPx < 10 && Math.abs(dy) > Math.abs(dx) * 1.35) {
        finishDrag(false);
        return;
      }

      dragMovedPx = Math.max(dragMovedPx, Math.abs(dx));

      // Only engage dragging state & pointer capture once actual movement begins,
      // keeping direct clicks on peeking pills 100% reliable
      if (dragMovedPx > 6 && !hasPointerCapture) {
        hasPointerCapture = true;
        stageEl.classList.add('is-dragging');
        if (viewportEl.setPointerCapture) {
          try {
            viewportEl.setPointerCapture(e.pointerId);
          } catch (_) {
            // Ignore capture errors on synthetic pointers
          }
        }
      }

      if (!hasPointerCapture) return;

      const now = performance.now();
      const dt = Math.max(1, now - lastDragTime);
      const instantVel = (e.clientX - lastDragX) / dt;
      dragVelocityPxPerMs = dragVelocityPxPerMs * 0.65 + instantVel * 0.35;
      lastDragX = e.clientX;
      lastDragTime = now;

      let nextPos = dragStartPos - dx / stridePx;
      // Seamless infinite wrap during continuous mouse dragging
      if (nextPos >= SLIDE_COUNT) {
        nextPos -= SLIDE_COUNT;
        dragStartPos -= SLIDE_COUNT;
      } else if (nextPos < 0) {
        nextPos += SLIDE_COUNT;
        dragStartPos += SLIDE_COUNT;
      }
      currentPos = nextPos;
    });

    function finishDrag(shouldSnap = true) {
      if (!isDragging) return;
      const didDrag = hasPointerCapture;
      isDragging = false;
      hasPointerCapture = false;
      stageEl.classList.remove('is-dragging');

      if (didDrag && dragPointerId !== null && viewportEl.releasePointerCapture) {
        try {
          viewportEl.releasePointerCapture(dragPointerId);
        } catch (_) {
          // Ignore
        }
      }
      dragPointerId = null;

      if (didDrag) {
        suppressClickUntil = performance.now() + 260;
      }

      if (!shouldSnap || !didDrag) return;

      // Momentum-aware snap target: quick mouse flick advances cleanly
      let target = Math.round(currentPos);
      if (dragMovedPx > 14 && Math.abs(dragVelocityPxPerMs) > 0.28) {
        target = dragVelocityPxPerMs < 0 ? Math.ceil(currentPos) : Math.floor(currentPos);
      }
      glideToPos(target, SNAP_DURATION_MS);
    }

    viewportEl.addEventListener('pointerup', (e) => {
      if (e.pointerId === dragPointerId) finishDrag(true);
    });

    viewportEl.addEventListener('pointercancel', (e) => {
      if (e.pointerId === dragPointerId) finishDrag(true);
    });

    // Horizontal Trackpad / Shift+Wheel Scrubbing (preserves normal vertical scroll!)
    let wheelCooldownUntil = 0;
    stageEl.addEventListener(
      'wheel',
      (e) => {
        const horizontalIntent =
          Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.1 && Math.abs(e.deltaX) > 10;
        const shiftWheelIntent = e.shiftKey && Math.abs(e.deltaY) > 10;

        if (!horizontalIntent && !shiftWheelIntent) return;

        e.preventDefault();
        const now = performance.now();
        if (now < wheelCooldownUntil) return;

        const delta = horizontalIntent ? e.deltaX : e.deltaY;
        stepBy(delta > 0 ? 1 : -1);
        wheelCooldownUntil = now + 520;
      },
      { passive: false }
    );

    // Track whether the gallery section is visible before capturing keyboard shortcuts
    if (typeof IntersectionObserver !== 'undefined' && stageEl) {
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isGalleryInView = entry.isIntersecting && entry.intersectionRatio >= 0.45;
          });
        },
        { threshold: [0, 0.45, 0.8] }
      ).observe(stageEl);
    } else {
      isGalleryInView = true;
    }

    // Keyboard navigation (active only while Gallery section is in view)
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (!isGalleryInView) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      }
    });

    prefersReducedMotion.addEventListener('change', (e) => {
      if (e.matches) {
        isUserPaused = true;
        glide = null;
        currentPos = wrapPos(Math.round(currentPos));
        renderGalleryState(currentPos);
        updatePlayButtonState();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Initialize & Keep Layout + Liquid Glass Calibrated on Resize
     ------------------------------------------------------------------------ */
  initTopNavbar();
  initHeroRibbonTrim();
  attachOrangeCursor('hero', 'heroCursorInvert', 'heroCursorTint');
  attachOrangeCursor('contact', 'contactCursorInvert', 'contactCursorTint');
  initContactCopy();
  buildTrack();
  bindEvents();
  updateLiquidGlassFilter();
  updatePlayButtonState();
  renderGalleryState(currentPos);
  requestAnimationFrame(tickCarousel);

  let resizeRaf = 0;
  const scheduleLayoutUpdate = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      updateLiquidGlassFilter();
      renderGalleryState(currentPos);
    });
  };

  if (typeof ResizeObserver !== 'undefined' && viewportEl) {
    new ResizeObserver(scheduleLayoutUpdate).observe(viewportEl);
  } else {
    window.addEventListener('resize', scheduleLayoutUpdate, { passive: true });
  }
})();

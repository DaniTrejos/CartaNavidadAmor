// Controlador principal del sitio "Árbol de Recuerdos — Navidad 2026"
import { ChristmasTree3D } from './tree3d.js';

const STORAGE_KEY = 'arbol-recuerdos-abiertos-v1';

function loadOpenedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveOpenedIds(idSet) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...idSet]));
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

function initApp() {
  const memories = window.MEMORIES_MANIFEST || [];
  const messages = window.CHRISTMAS_MESSAGES || [];
  const openedIds = loadOpenedIds();

  // Elementos UI
  const loaderEl = document.getElementById('loader');
  const treeContainer = document.getElementById('tree-container');
  const snowCanvas = document.getElementById('snow-canvas');
  const hoverPill = document.getElementById('hover-pill');
  const hoverLabel = document.getElementById('hover-label');
  const hudHint = document.getElementById('hud-hint');
  const progressBadge = document.getElementById('progress-badge');
  const galleryCountBadge = document.getElementById('gallery-count');

  const btnRotate = document.getElementById('btn-rotate');
  const btnSnow = document.getElementById('btn-snow');
  const btnMusic = document.getElementById('btn-music');
  const btnGallery = document.getElementById('btn-gallery');

  const galleryBackdrop = document.getElementById('gallery-backdrop');
  const galleryDrawer = document.getElementById('gallery-drawer');
  const galleryClose = document.getElementById('gallery-close');
  const galleryGrid = document.getElementById('gallery-grid');

  const letterModal = document.getElementById('letter-modal');
  const letterClose = document.getElementById('letter-close');
  const letterEyebrow = document.getElementById('letter-eyebrow');
  const letterDate = document.getElementById('letter-date');
  const letterMediaBox = document.getElementById('letter-media-box');
  const letterCaption = document.getElementById('letter-caption');
  const letterHeading = document.getElementById('letter-heading');
  const letterText = document.getElementById('letter-text');
  const letterClosing = document.getElementById('letter-closing');
  const letterPs = document.getElementById('letter-ps');
  const letterCounter = document.getElementById('letter-counter');
  const letterPrev = document.getElementById('letter-prev');
  const letterNext = document.getElementById('letter-next');

  let currentIndex = -1;
  let activeVideoEl = null;
  let tree = null;
  let openDelayTimer = null;

  const snowEngine = new window.SnowflakeEngine(snowCanvas);
  const musicBox = new window.ChristmasMusicBox();

  if (galleryCountBadge) {
    galleryCountBadge.textContent = String(memories.length);
  }

  function updateProgressUI() {
    if (progressBadge) {
      progressBadge.textContent = `${openedIds.size} / ${memories.length} cartas abiertas`;
    }
    if (tree) {
      tree.setOpenedIds(openedIds);
    }
    // Actualizar estrellas doradas en la galería
    const buttons = galleryGrid.querySelectorAll('.gallery-item');
    buttons.forEach((btn) => {
      const id = Number(btn.dataset.id);
      btn.classList.toggle('opened', openedIds.has(id));
    });
  }

  function getMessageForIndex(index) {
    return messages[index % messages.length] || {
      title: 'Feliz Navidad',
      body: 'Gracias por ser parte de este hermoso recuerdo. Que esta Navidad te regale paz, sonrisas y mucha magia.',
      closing: 'Con todo cariño,',
      ps: 'P.D. Que el próximo año nos regale muchos instantes más.'
    };
  }

  function stopActiveVideo() {
    if (activeVideoEl) {
      activeVideoEl.pause();
      activeVideoEl.removeAttribute('src');
      activeVideoEl.load();
      activeVideoEl = null;
    }
  }

  function renderLetterContent(index) {
    const mem = memories[index];
    if (!mem) return;
    const msg = getMessageForIndex(index);

    stopActiveVideo();
    letterMediaBox.innerHTML = '';

    if (mem.type === 'video') {
      const video = document.createElement('video');
      video.src = mem.src;
      if (mem.poster) video.poster = mem.poster;
      video.controls = true;
      video.playsInline = true;
      video.loop = true;
      video.autoplay = true;
      video.muted = false;
      video.setAttribute('aria-label', `Video del recuerdo ${index + 1}`);
      letterMediaBox.appendChild(video);
      video.play().catch(() => {
        // Si el navegador bloquea autoplay con audio, intentamos en silencio
        video.muted = true;
        video.play().catch(() => {});
      });
      activeVideoEl = video;
      letterEyebrow.textContent = `Esfera #${index + 1} • Recuerdo en video`;
    } else {
      const img = document.createElement('img');
      img.src = mem.src;
      img.alt = `Fotografía del recuerdo ${index + 1}`;
      img.loading = 'eager';
      letterMediaBox.appendChild(img);
      letterEyebrow.textContent = `Carta de Navidad • Esfera #${index + 1}`;
    }

    letterDate.textContent = mem.dateLabel || 'Instante guardado para siempre';
    letterCaption.textContent = mem.dateLabel ? mem.dateLabel : `Recuerdo #${index + 1}`;
    letterHeading.textContent = msg.title;
    letterText.textContent = msg.body;
    letterClosing.textContent = msg.closing;
    letterPs.textContent = msg.ps;
    letterCounter.textContent = `${index + 1} de ${memories.length}`;

    openedIds.add(mem.id);
    saveOpenedIds(openedIds);
    updateProgressUI();
  }

  function openLetter(index, origin = null) {
    if (index < 0 || index >= memories.length) return;
    currentIndex = index;
    closeGallery();

    if (hudHint) {
      hudHint.style.opacity = '0.35';
    }

    const ox = origin ? origin.x : window.innerWidth / 2;
    const oy = origin ? origin.y : window.innerHeight / 2;

    // 1. Disparar animación mágica de copos de nieve desde la esfera clicada
    snowEngine.triggerBurst(ox, oy, 1.15);
    snowEngine.setLetterMode(true);
    musicBox.playSparkle();

    if (tree) {
      tree.setModalOpen(true);
      tree.focusOrnament(index);
    }

    renderLetterContent(index);

    if (openDelayTimer) clearTimeout(openDelayTimer);
    openDelayTimer = setTimeout(() => {
      document.body.classList.add('letter-open');
      letterModal.classList.add('open');
      letterModal.setAttribute('aria-hidden', 'false');
    }, origin ? 340 : 60);
  }

  function closeLetter() {
    if (openDelayTimer) {
      clearTimeout(openDelayTimer);
      openDelayTimer = null;
    }
    stopActiveVideo();
    document.body.classList.remove('letter-open');
    letterModal.classList.remove('open');
    letterModal.setAttribute('aria-hidden', 'true');
    snowEngine.setLetterMode(false);
    if (tree) {
      tree.setModalOpen(false);
    }
  }

  function stepLetter(delta) {
    if (currentIndex < 0) return;
    const nextIdx = (currentIndex + delta + memories.length) % memories.length;
    currentIndex = nextIdx;
    snowEngine.triggerBurst(window.innerWidth / 2, window.innerHeight * 0.25, 0.72);
    musicBox.playSparkle();

    const paper = letterModal.querySelector('.letter-paper');
    if (paper) {
      paper.style.opacity = '0.25';
      paper.style.transform = `translateX(${delta > 0 ? 18 : -18}px) scale(0.98)`;
    }
    setTimeout(() => {
      renderLetterContent(nextIdx);
      if (paper) {
        paper.scrollTop = 0;
        paper.style.opacity = '';
        paper.style.transform = '';
      }
    }, 150);
  }

  // Galería lateral
  function buildGallery() {
    const frag = document.createDocumentFragment();
    memories.forEach((mem, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-item';
      btn.dataset.id = String(mem.id);
      btn.setAttribute('aria-label', `Abrir recuerdo ${idx + 1}`);
      if (openedIds.has(mem.id)) btn.classList.add('opened');

      const img = document.createElement('img');
      img.src = mem.thumb;
      img.alt = mem.dateLabel || `Recuerdo ${idx + 1}`;
      img.loading = 'lazy';
      btn.appendChild(img);

      if (mem.type === 'video') {
        const chip = document.createElement('span');
        chip.className = 'video-chip';
        chip.textContent = '▶ Video';
        btn.appendChild(chip);
      }

      btn.addEventListener('click', () => {
        openLetter(idx, { x: window.innerWidth - 180, y: window.innerHeight / 2 });
      });
      frag.appendChild(btn);
    });
    galleryGrid.appendChild(frag);
  }

  function openGallery() {
    galleryBackdrop.classList.add('open');
    galleryDrawer.classList.add('open');
    galleryDrawer.setAttribute('aria-hidden', 'false');
    if (tree) tree.setModalOpen(true);
  }

  function closeGallery() {
    galleryBackdrop.classList.remove('open');
    galleryDrawer.classList.remove('open');
    galleryDrawer.setAttribute('aria-hidden', 'true');
    if (tree && !letterModal.classList.contains('open')) {
      tree.setModalOpen(false);
    }
  }

  // Enlaces de eventos UI
  let rotateOn = true;
  let snowOn = true;

  btnRotate.addEventListener('click', () => {
    rotateOn = !rotateOn;
    btnRotate.classList.toggle('active', rotateOn);
    if (tree) tree.setAutoRotate(rotateOn);
  });

  btnSnow.addEventListener('click', () => {
    snowOn = !snowOn;
    btnSnow.classList.toggle('active', snowOn);
    snowEngine.setAmbientEnabled(snowOn);
    if (tree) tree.setSnowEnabled(snowOn);
    if (snowOn) {
      snowEngine.triggerBurst(window.innerWidth / 2, window.innerHeight * 0.15, 0.55);
    }
  });

  btnMusic.addEventListener('click', () => {
    const isPlaying = musicBox.toggle();
    btnMusic.classList.toggle('active', isPlaying);
  });

  btnGallery.addEventListener('click', () => {
    if (galleryDrawer.classList.contains('open')) closeGallery();
    else openGallery();
  });

  galleryClose.addEventListener('click', closeGallery);
  galleryBackdrop.addEventListener('click', closeGallery);

  letterClose.addEventListener('click', closeLetter);
  letterModal.addEventListener('click', (e) => {
    if (e.target === letterModal || e.target.classList.contains('letter-stage')) {
      closeLetter();
    }
  });
  letterPrev.addEventListener('click', () => stepLetter(-1));
  letterNext.addEventListener('click', () => stepLetter(1));

  // Teclado: Esc, ←, →
  window.addEventListener('keydown', (e) => {
    if (letterModal.classList.contains('open')) {
      if (e.key === 'Escape') closeLetter();
      else if (e.key === 'ArrowRight') stepLetter(1);
      else if (e.key === 'ArrowLeft') stepLetter(-1);
    } else if (galleryDrawer.classList.contains('open') && e.key === 'Escape') {
      closeGallery();
    }
  });

  // Deslizar (swipe) en móvil dentro de la carta
  let touchStartX = null;
  letterModal.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  letterModal.addEventListener('touchend', (e) => {
    if (touchStartX === null || !letterModal.classList.contains('open')) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 68) {
      stepLetter(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Construir galería y escena 3D
  buildGallery();
  updateProgressUI();

  try {
    tree = new ChristmasTree3D(treeContainer, memories, {
      onHover(mem) {
        if (mem) {
          const msg = getMessageForIndex(mem.id - 1);
          const extra = mem.dateLabel ? ` • ${mem.dateLabel}` : '';
          hoverLabel.textContent = `${msg.title}${extra}${mem.type === 'video' ? ' (Video)' : ''}`;
          hoverPill.classList.add('visible');
        } else {
          hoverPill.classList.remove('visible');
        }
      },
      onSelect(mem, index, screenPos) {
        hoverPill.classList.remove('visible');
        openLetter(index, screenPos);
      },
    });
    tree.setOpenedIds(openedIds);

    // Ocultar pantalla de carga con suavidad
    setTimeout(() => {
      loaderEl.classList.add('hidden');
      const match = window.location.hash.match(/^#carta=(\d+)$/);
      if (match) {
        const idx = Math.max(0, Math.min(memories.length - 1, Number(match[1]) - 1));
        openLetter(idx, { x: window.innerWidth / 2, y: window.innerHeight * 0.42 });
      }
    }, 520);
  } catch (err) {
    console.error('Error iniciando escena 3D:', err);
    loaderEl.classList.add('hidden');
    const fb = document.createElement('div');
    fb.className = 'webgl-fallback';
    fb.innerHTML = `
      <h2 style="font-family:var(--font-script);font-size:2.6rem;color:var(--gold-bright);">Árbol de Recuerdos</h2>
      <p style="max-width:420px;line-height:1.6;">Tu navegador no pudo iniciar el gráfico 3D (WebGL), pero aún puedes abrir todas las cartas navideñas desde la galería.</p>
      <button type="button" id="fb-open-gallery">Abrir galería de recuerdos</button>
    `;
    document.body.appendChild(fb);
    document.getElementById('fb-open-gallery').addEventListener('click', openGallery);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

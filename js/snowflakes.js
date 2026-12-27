// Motor de animación de copos de nieve cristalinos y destellos dorados (Canvas 2D)
class SnowflakeEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.burstFlakes = [];
    this.ambientFlakes = [];
    this.sparkles = [];
    this.ambientEnabled = true;
    this.letterMode = false;
    this.rafId = null;
    this.lastTime = 0;

    this.crystalSprites = this._createCrystalSprites();
    this.resize();
    this._seedAmbient(65);
    this._bindResize();
    this.start();
  }

  _bindResize() {
    window.addEventListener('resize', () => this.resize(), { passive: true });
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _createCrystalSprites() {
    const sprites = [];
    const variants = [
      { size: 96, arms: 6, branches: 2, thick: 2.4, core: 5 },
      { size: 96, arms: 6, branches: 3, thick: 1.9, core: 3 },
      { size: 80, arms: 6, branches: 1, thick: 2.8, core: 6 },
      { size: 64, arms: 8, branches: 1, thick: 1.8, core: 3 },
    ];
    for (const v of variants) {
      const c = document.createElement('canvas');
      c.width = v.size;
      c.height = v.size;
      const g = c.getContext('2d');
      const cx = v.size / 2;
      const cy = v.size / 2;
      const r = v.size * 0.4;

      g.translate(cx, cy);
      g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      g.fillStyle = 'rgba(255, 255, 255, 0.95)';
      g.lineCap = 'round';
      g.shadowColor = 'rgba(210, 235, 255, 0.95)';
      g.shadowBlur = 7;

      for (let i = 0; i < v.arms; i++) {
        g.save();
        g.rotate((Math.PI * 2 * i) / v.arms);
        g.lineWidth = v.thick;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -r);
        g.stroke();

        // Ramas cristalinas
        for (let b = 1; b <= v.branches; b++) {
          const by = -r * (b / (v.branches + 1.15));
          const blen = r * (0.38 - b * 0.065);
          g.lineWidth = v.thick * 0.72;
          g.beginPath();
          g.moveTo(0, by);
          g.lineTo(-blen * 0.72, by - blen * 0.65);
          g.moveTo(0, by);
          g.lineTo(blen * 0.72, by - blen * 0.65);
          g.stroke();
        }
        // Punta cristalina
        g.beginPath();
        g.arc(0, -r, v.thick * 0.65, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // Centro hexagonal suave
      g.beginPath();
      g.arc(0, 0, v.core, 0, Math.PI * 2);
      g.fill();

      sprites.push(c);
    }
    return sprites;
  }

  _seedAmbient(count) {
    this.ambientFlakes = [];
    for (let i = 0; i < count; i++) {
      this.ambientFlakes.push(this._makeAmbientFlake(true));
    }
  }

  _makeAmbientFlake(randomY = false) {
    const isCrystal = Math.random() < 0.35;
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -30 - Math.random() * 60,
      size: isCrystal ? 14 + Math.random() * 20 : 2.5 + Math.random() * 5.5,
      vy: isCrystal ? 28 + Math.random() * 34 : 18 + Math.random() * 36,
      vx: -10 + Math.random() * 20,
      swayAmp: 12 + Math.random() * 28,
      swayFreq: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vRot: (-0.8 + Math.random() * 1.6),
      alpha: isCrystal ? 0.38 + Math.random() * 0.42 : 0.25 + Math.random() * 0.48,
      isCrystal,
      spriteIdx: Math.floor(Math.random() * this.crystalSprites.length),
    };
  }

  setAmbientEnabled(enabled) {
    this.ambientEnabled = enabled;
  }

  setLetterMode(active) {
    this.letterMode = active;
  }

  /**
   * Lanza una ráfaga mágica de copos de nieve y polvo dorado desde (originX, originY)
   */
  triggerBurst(originX = this.width / 2, originY = this.height / 2, intensity = 1) {
    const crystalCount = Math.round(52 * intensity);
    const sparkleCount = Math.round(68 * intensity);

    for (let i = 0; i < crystalCount; i++) {
      const angle = (Math.PI * 2 * i) / crystalCount + (Math.random() - 0.5) * 0.4;
      const speed = (130 + Math.random() * 440) * (0.75 + 0.35 * intensity);
      const life = 2.6 + Math.random() * 2.4;
      this.burstFlakes.push({
        x: originX + (Math.random() - 0.5) * 28,
        y: originY + (Math.random() - 0.5) * 28,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90 - Math.random() * 90,
        gravity: 95 + Math.random() * 85,
        drag: 0.962 + Math.random() * 0.015,
        size: 16 + Math.random() * 34,
        rot: Math.random() * Math.PI * 2,
        vRot: (-3.2 + Math.random() * 6.4),
        age: 0,
        life,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 20 + Math.random() * 32,
        spriteIdx: Math.floor(Math.random() * this.crystalSprites.length),
      });
    }

    // Cortina descendente adicional desde la parte superior
    const showerCount = Math.round(32 * intensity);
    for (let i = 0; i < showerCount; i++) {
      this.burstFlakes.push({
        x: Math.random() * this.width,
        y: -30 - Math.random() * this.height * 0.35,
        vx: -35 + Math.random() * 70,
        vy: 85 + Math.random() * 145,
        gravity: 22 + Math.random() * 28,
        drag: 0.996,
        size: 18 + Math.random() * 32,
        rot: Math.random() * Math.PI * 2,
        vRot: (-1.8 + Math.random() * 3.6),
        age: 0,
        life: 3.4 + Math.random() * 2.2,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 28 + Math.random() * 36,
        spriteIdx: Math.floor(Math.random() * this.crystalSprites.length),
      });
    }

    for (let i = 0; i < sparkleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 360;
      const gold = Math.random() < 0.72;
      this.sparkles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        drag: 0.945,
        gravity: 40,
        r: 1.8 + Math.random() * 3.8,
        age: 0,
        life: 0.8 + Math.random() * 1.15,
        color: gold ? '255, 224, 140' : '225, 244, 255',
      });
    }
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this._updateAndDraw(dt, now / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _updateAndDraw(dt, t) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Nieve ambiental suave (se intensifica un poquito al leer la carta)
    const shouldDrawAmbient = this.ambientEnabled || this.letterMode;
    if (shouldDrawAmbient) {
      const maxAlphaScale = this.letterMode ? 1.12 : 0.78;
      for (let i = 0; i < this.ambientFlakes.length; i++) {
        const f = this.ambientFlakes[i];
        f.y += f.vy * dt * (this.letterMode ? 1.25 : 1);
        f.x += (f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp * 0.55) * dt;
        f.rot += f.vRot * dt;

        if (f.y > this.height + 40 || f.x < -50 || f.x > this.width + 50) {
          this.ambientFlakes[i] = this._makeAmbientFlake(false);
          continue;
        }

        const alpha = Math.min(0.95, f.alpha * maxAlphaScale);
        if (f.isCrystal) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(this.crystalSprites[f.spriteIdx], -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size);
          grad.addColorStop(0, 'rgba(255,255,255,1)');
          grad.addColorStop(0.55, 'rgba(230,244,255,0.55)');
          grad.addColorStop(1, 'rgba(230,244,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 2. Destellos dorados y plateados de la ráfaga
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.sparkles.splice(i, 1);
        continue;
      }
      s.vx *= Math.pow(s.drag, dt * 60);
      s.vy = s.vy * Math.pow(s.drag, dt * 60) + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const p = s.age / s.life;
      const alpha = Math.pow(1 - p, 1.45) * (0.65 + 0.35 * Math.sin(t * 20 + i));
      const r = s.r * (1 - p * 0.45);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.3).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Copos cristalinos protagonistas de la ráfaga
    for (let i = this.burstFlakes.length - 1; i >= 0; i--) {
      const f = this.burstFlakes[i];
      f.age += dt;
      if (f.age >= f.life || f.y > this.height + 60) {
        this.burstFlakes.splice(i, 1);
        continue;
      }
      const dragPow = Math.pow(f.drag, dt * 60);
      f.vx *= dragPow;
      f.vy = f.vy * dragPow + f.gravity * dt;
      f.x += (f.vx + Math.sin(t * 2.4 + f.swayPhase) * f.swayAmp * 0.65) * dt;
      f.y += f.vy * dt;
      f.rot += f.vRot * dt;

      const p = f.age / f.life;
      const fadeIn = Math.min(1, f.age / 0.14);
      const fadeOut = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1;
      const alpha = Math.max(0, fadeIn * fadeOut * 0.96);
      const scale = 0.65 + 0.35 * Math.min(1, f.age / 0.25);
      const drawSize = f.size * scale;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.drawImage(this.crystalSprites[f.spriteIdx], -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }
  }
}

window.SnowflakeEngine = SnowflakeEngine;

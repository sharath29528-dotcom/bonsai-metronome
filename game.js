/**
 * G0805: Bonsai Metronome
 * 2D HTML5 Canvas Action-Rhythm Foundation
 */

(() => {
  'use strict';

  // Logical canvas dimensions (16:9 aspect ratio)
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  // Game States
  const GameState = Object.freeze({
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  });

  // Five-Level Progression Configuration
  const LEVELS = [
    {
      id: 1,
      name: 'Morning Dew',
      bpm: 80,
      targetCuts: 10,
      maxBranches: 4,
      spawnIntervalBeats: 2,
      perfectWindow: 0.14,
      goodWindow: 0.28,
      skyTop: '#e9f0e4',
      skyBottom: '#f4efe6',
      leafColor: '#5c8a47',
    },
    {
      id: 2,
      name: 'Bamboo Wind',
      bpm: 96,
      targetCuts: 14,
      maxBranches: 5,
      spawnIntervalBeats: 2,
      perfectWindow: 0.13,
      goodWindow: 0.26,
      skyTop: '#dfece7',
      skyBottom: '#f2efe4',
      leafColor: '#4c7c44',
    },
    {
      id: 3,
      name: 'Mossy Stone',
      bpm: 112,
      targetCuts: 18,
      maxBranches: 6,
      spawnIntervalBeats: 1,
      perfectWindow: 0.12,
      goodWindow: 0.24,
      skyTop: '#e4e8ec',
      skyBottom: '#f0ece1',
      leafColor: '#3f6e40',
    },
    {
      id: 4,
      name: 'Autumn Gale',
      bpm: 126,
      targetCuts: 22,
      maxBranches: 7,
      spawnIntervalBeats: 1,
      perfectWindow: 0.11,
      goodWindow: 0.22,
      skyTop: '#f2e4d8',
      skyBottom: '#f5efe6',
      leafColor: '#c2594b',
    },
    {
      id: 5,
      name: 'Zen Master',
      bpm: 140,
      targetCuts: 28,
      maxBranches: 8,
      spawnIntervalBeats: 1,
      perfectWindow: 0.10,
      goodWindow: 0.20,
      skyTop: '#e6e0ec',
      skyBottom: '#f4efe6',
      leafColor: '#b8843b',
    },
  ];

  // Lightweight Web Audio Synthesizer for Metronome & Pruning SFX
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    playTick(isAccent = false) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isAccent ? 880 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);

      gain.gain.setValueAtTime(isAccent ? 0.18 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playPrune(quality) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (quality === 'MISS') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.linearRampToValueAtTime(95, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      } else {
        osc.type = 'sine';
        const baseFreq = quality === 'PERFECT' ? 740 : 540;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.08);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      }

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }

  class BonsaiGame {
    constructor(canvas, wrapper) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.wrapper = wrapper;
      this.sound = new SoundEngine();

      this.state = GameState.TITLE;
      this.levelIndex = 0;

      // Gameplay metrics
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.serenity = 100;
      this.cutsCompleted = 0;

      // Metronome timing
      this.beatProgress = 0; // 0.0 to 1.0 within current beat
      this.beatCount = 0;
      this.lastBeatTriggered = -1;

      // Entities & FX
      this.branches = [];
      this.particles = [];
      this.feedbackText = '';
      this.feedbackColor = '#2c3528';
      this.feedbackTimer = 0;
      this.shakeTimer = 0;

      // Loop timing
      this.lastTime = 0;
      this.rafId = null;

      this.bindEvents();
      this.resizeCanvas();
      this.startLoop();
    }

    get currentLevel() {
      return LEVELS[this.levelIndex];
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resizeCanvas());

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
          e.preventDefault();
          this.handlePrimaryAction();
        } else if (e.code === 'KeyP') {
          this.togglePause();
        } else if (e.code === 'KeyM') {
          this.sound.muted = !this.sound.muted;
        }
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.handlePrimaryAction();
      });
    }

    resizeCanvas() {
      const rect = this.wrapper.getBoundingClientRect();
      const targetAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
      let displayWidth = rect.width;
      let displayHeight = displayWidth / targetAspect;

      if (displayHeight > rect.height) {
        displayHeight = rect.height;
        displayWidth = displayHeight * targetAspect;
      }

      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = `${Math.floor(displayWidth)}px`;
      this.canvas.style.height = `${Math.floor(displayHeight)}px`;
      this.canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
      this.canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    startLoop() {
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;

        this.update(dt);
        this.render();

        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    togglePause() {
      if (this.state === GameState.PLAYING) {
        this.state = GameState.PAUSED;
      } else if (this.state === GameState.PAUSED) {
        this.state = GameState.PLAYING;
      }
    }

    handlePrimaryAction() {
      this.sound.init();

      switch (this.state) {
        case GameState.TITLE:
          this.startNewGame();
          break;
        case GameState.PLAYING:
          this.attemptPrune();
          break;
        case GameState.PAUSED:
          this.state = GameState.PLAYING;
          break;
        case GameState.LEVEL_COMPLETE:
          this.advanceLevel();
          break;
        case GameState.GAME_OVER:
        case GameState.VICTORY:
          this.startNewGame();
          break;
      }
    }

    startNewGame() {
      this.levelIndex = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.serenity = 100;
      this.startLevel();
    }

    startLevel() {
      this.state = GameState.PLAYING;
      this.cutsCompleted = 0;
      this.beatProgress = 0;
      this.beatCount = 0;
      this.lastBeatTriggered = -1;
      this.branches = [];
      this.particles = [];
      this.feedbackText = `Level ${this.currentLevel.id}: ${this.currentLevel.name}`;
      this.feedbackColor = '#4c7c44';
      this.feedbackTimer = 1.4;

      // Spawn initial branch
      this.spawnBranch();
    }

    advanceLevel() {
      if (this.levelIndex < LEVELS.length - 1) {
        this.levelIndex += 1;
        this.serenity = Math.min(100, this.serenity + 20);
        this.startLevel();
      } else {
        this.state = GameState.VICTORY;
      }
    }

    spawnBranch() {
      if (this.branches.length >= this.currentLevel.maxBranches) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      const angle = side * (0.35 + Math.random() * 0.65);
      const yOffset = -70 - Math.random() * 110;
      const length = 55 + Math.random() * 45;

      this.branches.push({
        side,
        angle,
        yOffset,
        length,
        growth: 0,
      });
    }

    attemptPrune() {
      // Distance to nearest beat (0.0 or 1.0)
      const distToBeat = Math.min(this.beatProgress, 1 - this.beatProgress);
      const level = this.currentLevel;

      if (distToBeat <= level.perfectWindow) {
        this.registerHit('PERFECT', 150, '#d4a359');
      } else if (distToBeat <= level.goodWindow) {
        this.registerHit('GOOD', 80, '#5c8a47');
      } else {
        this.registerMiss();
      }
    }

    registerHit(label, basePoints, color) {
      this.sound.playPrune(label);
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += basePoints * (1 + Math.floor(this.combo / 5) * 0.5);
      this.cutsCompleted += 1;
      this.serenity = Math.min(100, this.serenity + 2);

      this.feedbackText = `${label}!`;
      this.feedbackColor = color;
      this.feedbackTimer = 0.65;

      // Remove oldest overgrown branch and spawn particles
      if (this.branches.length > 0) {
        const pruned = this.branches.shift();
        this.spawnLeafParticles(
          LOGICAL_WIDTH / 2 + pruned.side * 65,
          LOGICAL_HEIGHT * 0.62 + pruned.yOffset,
          10
        );
      }

      if (this.cutsCompleted >= this.currentLevel.targetCuts) {
        if (this.levelIndex === LEVELS.length - 1) {
          this.state = GameState.VICTORY;
        } else {
          this.state = GameState.LEVEL_COMPLETE;
        }
      }
    }

    registerMiss() {
      this.sound.playPrune('MISS');
      this.combo = 0;
      this.serenity = Math.max(0, this.serenity - 12);
      this.shakeTimer = 0.2;
      this.feedbackText = 'OFF BEAT';
      this.feedbackColor = '#c2594b';
      this.feedbackTimer = 0.65;

      if (this.serenity <= 0) {
        this.state = GameState.GAME_OVER;
      }
    }

    spawnLeafParticles(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 140,
          vy: -40 - Math.random() * 90,
          size: 4 + Math.random() * 5,
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
          color: this.currentLevel.leafColor,
        });
      }
    }

    update(dt) {
      if (this.state !== GameState.PLAYING) {
        this.updateParticles(dt);
        return;
      }

      const level = this.currentLevel;
      const beatsPerSecond = level.bpm / 60;
      this.beatProgress += dt * beatsPerSecond;

      if (this.beatProgress >= 1) {
        this.beatProgress -= 1;
        this.beatCount += 1;
      }

      // Trigger metronome tick & branch spawn on beat boundary
      if (this.beatCount !== this.lastBeatTriggered) {
        this.lastBeatTriggered = this.beatCount;
        this.sound.playTick(this.beatCount % 4 === 0);

        if (this.beatCount % level.spawnIntervalBeats === 0) {
          this.spawnBranch();
        }
      }

      // Grow branches smoothly
      for (const b of this.branches) {
        b.growth = Math.min(1, b.growth + dt * 2.5);
      }

      if (this.feedbackTimer > 0) this.feedbackTimer -= dt;
      if (this.shakeTimer > 0) this.shakeTimer -= dt;

      this.updateParticles(dt);
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt; // gravity
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const level = this.currentLevel;

      ctx.save();
      if (this.shakeTimer > 0) {
        const mag = 5 * (this.shakeTimer / 0.2);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      bgGrad.addColorStop(0, level.skyTop);
      bgGrad.addColorStop(1, level.skyBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle Zen sun/moon circle
      ctx.fillStyle = 'rgba(212, 163, 89, 0.14)';
      ctx.beginPath();
      ctx.arc(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.42, 150, 0, Math.PI * 2);
      ctx.fill();

      // Draw Bonsai & Metronome
      this.drawBonsai(ctx, level);
      this.drawParticles(ctx);

      if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
        this.drawMetronomeBar(ctx);
        this.drawHUD(ctx, level);
      }

      ctx.restore();

      // Draw state overlays
      if (this.state !== GameState.PLAYING) {
        this.drawOverlay(ctx);
      }
    }

    drawBonsai(ctx, level) {
      const cx = LOGICAL_WIDTH / 2;
      const baseY = LOGICAL_HEIGHT * 0.72;

      // Table / Stand
      ctx.fillStyle = '#3b2f26';
      ctx.fillRect(cx - 140, baseY + 34, 280, 14);

      // Ceramic Pot
      ctx.fillStyle = '#4a5548';
      ctx.beginPath();
      ctx.moveTo(cx - 95, baseY);
      ctx.lineTo(cx + 95, baseY);
      ctx.lineTo(cx + 75, baseY + 34);
      ctx.lineTo(cx - 75, baseY + 34);
      ctx.closePath();
      ctx.fill();

      // Trunk
      ctx.strokeStyle = '#5a4332';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.bezierCurveTo(cx - 25, baseY - 60, cx + 25, baseY - 120, cx - 5, baseY - 175);
      ctx.stroke();

      // Overgrown Branches to Prune
      for (const b of this.branches) {
        const startY = baseY + b.yOffset;
        const endX = cx + Math.sin(b.angle) * b.length * b.growth;
        const endY = startY - Math.cos(b.angle) * b.length * 0.5 * b.growth;

        ctx.strokeStyle = '#6e523d';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(cx, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.fillStyle = level.leafColor;
        ctx.beginPath();
        ctx.arc(endX, endY, 18 * b.growth, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main Canopy
      ctx.fillStyle = level.leafColor;
      ctx.beginPath();
      ctx.arc(cx - 5, baseY - 185, 48, 0, Math.PI * 2);
      ctx.arc(cx - 48, baseY - 155, 34, 0, Math.PI * 2);
      ctx.arc(cx + 42, baseY - 160, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawMetronomeBar(ctx) {
      const barW = 360;
      const barH = 14;
      const x = (LOGICAL_WIDTH - barW) / 2;
      const y = LOGICAL_HEIGHT - 54;

      // Track
      ctx.fillStyle = 'rgba(31, 36, 30, 0.18)';
      ctx.fillRect(x, y, barW, barH);

      // Center Beat Target Zone
      const targetW = 36;
      ctx.fillStyle = 'rgba(212, 163, 89, 0.45)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - targetW / 2, y - 4, targetW, barH + 8);

      // Moving Beat Marker (oscillates toward center on beat)
      const pulse = Math.sin(this.beatProgress * Math.PI);
      const markerX = x + this.beatProgress * barW;
      ctx.fillStyle = '#2c3528';
      ctx.beginPath();
      ctx.arc(markerX, y + barH / 2, 9 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    drawHUD(ctx, level) {
      ctx.fillStyle = '#2c3528';
      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Level ${level.id}/5: ${level.name} (${level.bpm} BPM)`, 24, 34);
      ctx.fillText(`Cuts: ${this.cutsCompleted} / ${level.targetCuts}`, 24, 58);

      ctx.textAlign = 'right';
      ctx.fillText(`Score: ${Math.floor(this.score)}`, LOGICAL_WIDTH - 24, 34);
      ctx.fillText(`Combo: ${this.combo}x`, LOGICAL_WIDTH - 24, 58);

      // Serenity Bar
      const sBarW = 160;
      const sBarX = LOGICAL_WIDTH - 24 - sBarW;
      ctx.fillStyle = 'rgba(44, 53, 40, 0.2)';
      ctx.fillRect(sBarX, 70, sBarW, 10);
      ctx.fillStyle = this.serenity > 35 ? '#5c8a47' : '#c2594b';
      ctx.fillRect(sBarX, 70, (sBarW * this.serenity) / 100, 10);

      // Feedback popup
      if (this.feedbackTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.feedbackTimer * 2);
        ctx.fillStyle = this.feedbackColor;
        ctx.font = '700 24px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.feedbackText, LOGICAL_WIDTH / 2, 110);
        ctx.restore();
      }
    }

    drawOverlay(ctx) {
      ctx.fillStyle = 'rgba(22, 25, 21, 0.72)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      ctx.fillStyle = '#f4efe6';
      ctx.textAlign = 'center';

      let title = '';
      let subtitle = '';
      let prompt = 'Press SPACE or CLICK to continue';

      switch (this.state) {
        case GameState.TITLE:
          title = 'G0805: Bonsai Metronome';
          subtitle = 'Prune overgrown branches in rhythm across 5 serene levels.';
          prompt = 'Press SPACE or CLICK to Start';
          break;
        case GameState.PAUSED:
          title = 'Paused';
          subtitle = `Level ${this.currentLevel.id}: ${this.currentLevel.name}`;
          prompt = 'Press SPACE, P, or CLICK to Resume';
          break;
        case GameState.LEVEL_COMPLETE:
          title = `Level ${this.currentLevel.id} Complete`;
          subtitle = `Score: ${Math.floor(this.score)} | Max Combo: ${this.maxCombo}x`;
          prompt = 'Press SPACE or CLICK for Next Level';
          break;
        case GameState.GAME_OVER:
          title = 'Serenity Lost';
          subtitle = `Reached Level ${this.currentLevel.id} | Final Score: ${Math.floor(this.score)}`;
          prompt = 'Press SPACE or CLICK to Retry';
          break;
        case GameState.VICTORY:
          title = 'Zen Master Achieved';
          subtitle = `All 5 Levels Complete! Final Score: ${Math.floor(this.score)}`;
          prompt = 'Press SPACE or CLICK to Play Again';
          break;
      }

      ctx.font = '700 40px "Segoe UI", sans-serif';
      ctx.fillText(title, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 30);

      ctx.font = '400 18px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d4d0c5';
      ctx.fillText(subtitle, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 12);

      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d4a359';
      ctx.fillText(prompt, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 64);
    }
  }

  // Bootstrap on DOM ready
  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const wrapper = document.getElementById('canvasWrapper');
    if (canvas && wrapper) {
      new BonsaiGame(canvas, wrapper);
    }
  });
})();

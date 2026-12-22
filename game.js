/**
 * G0805: Bonsai Metronome
 * 2D HTML5 Canvas Action-Rhythm Foundation with Animated Japanese Garden Menu
 */

(() => {
  'use strict';

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const GameState = Object.freeze({
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  });

  const LEVELS = [
    {
      id: 1,
      name: 'Morning Dew',
      bpm: 80,
      targetCuts: 3,
      maxBranches: 4,
      spawnIntervalBeats: 2,
      perfectWindow: 0.14,
      goodWindow: 0.28,
      skyTop: '#dfe9dc',
      skyBottom: '#f4efe6',
      leafColor: '#5c8a47',
      challenges: [
        { title: 'Gentle Breeze', targetBpm: 72, guide: 'Slide weight to 72 BPM, then press SPACE or CLICK' },
        { title: 'Morning Dew', targetBpm: 80, guide: 'Match 80 BPM — watch CADENCE turn green!' },
        { title: 'Sunlit Canopy', targetBpm: 88, guide: 'Final challenge: Align to 88 BPM to finish Level 1' },
      ],
    },
    {
      id: 2,
      name: 'Bamboo Wind',
      bpm: 96,
      targetCuts: 2,
      startingMoves: 10,
      dualLanes: true,
      lanes: [
        { label: 'LANE 1', targetBpm: 84, completed: false },
        { label: 'LANE 2', targetBpm: 108, completed: false },
      ],
      maxBranches: 5,
      spawnIntervalBeats: 2,
      perfectWindow: 0.13,
      goodWindow: 0.26,
      skyTop: '#d7e8e2',
      skyBottom: '#f2efe4',
      leafColor: '#4c7c44',
    },
    {
      id: 3,
      name: 'Mossy Stone',
      bpm: 112,
      targetCuts: 3,
      startingMoves: 10,
      twistingCanopy: true,
      challenges: [
        { title: 'Winding Roots', targetBpm: 104, guide: 'Level 3 (1/3): Match 104 BPM — watch for branch obstacles!' },
        { title: 'Shifting Moss', targetBpm: 122, guide: 'Level 3 (2/3): Tempo shifts to 122 BPM!' },
        { title: 'Canopy Storm', targetBpm: 136, guide: 'Level 3 (3/3): Final cadence 136 BPM!' },
      ],
      maxBranches: 6,
      spawnIntervalBeats: 1,
      perfectWindow: 0.12,
      goodWindow: 0.24,
      skyTop: '#dde3e8',
      skyBottom: '#f0ece1',
      leafColor: '#3f6e40',
    },
    {
      id: 4,
      name: 'Autumn Gale',
      bpm: 126,
      targetCuts: 4,
      startingMoves: 10,
      stormy: true,
      challenges: [
        { title: 'Gathering Storm', targetBpm: 98, guide: 'Level 4 (1/4): Stormy Gale — match 98 BPM!' },
        { title: 'Sudden Gust', targetBpm: 134, guide: 'Level 4 (2/4): Sudden tempo surge to 134 BPM!' },
        { title: 'Eye of the Gale', targetBpm: 112, guide: 'Level 4 (3/4): Drop to 112 BPM — avoid branch knots!' },
        { title: 'Thunderous Finale', targetBpm: 146, guide: 'Level 4 (4/4): Final stormy cadence 146 BPM!' },
      ],
      maxBranches: 7,
      spawnIntervalBeats: 1,
      perfectWindow: 0.11,
      goodWindow: 0.22,
      skyTop: '#2a3138',
      skyBottom: '#4a5259',
      leafColor: '#c2594b',
    },
    {
      id: 5,
      name: 'Zen Master',
      bpm: 140,
      targetCuts: 3,
      startingMoves: 12,
      triLanes: true,
      overgrownCanopy: true,
      lanes: [
        { label: 'LANE 1', targetBpm: 108, completed: false },
        { label: 'LANE 2', targetBpm: 132, completed: false },
        { label: 'LANE 3', targetBpm: 152, completed: false },
      ],
      maxBranches: 8,
      spawnIntervalBeats: 1,
      perfectWindow: 0.10,
      goodWindow: 0.20,
      skyTop: '#e3dce9',
      skyBottom: '#f4efe6',
      leafColor: '#b8843b',
    },
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicMuted = false;
      this.sfxVolume = 0.8;
      this.musicVolume = 0.45;
      this.sfxGain = null;
      this.musicGain = null;
      this.bgmTimer = null;
      this.bgmStep = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.sfxGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain.connect(this.ctx.destination);
          this.musicGain.connect(this.ctx.destination);
          this.updateGains();
          this.startBgm();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    updateGains() {
      if (!this.ctx) return;
      this.sfxGain.gain.setValueAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime);
      this.musicGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolume, this.ctx.currentTime);
    }

    startBgm() {
      if (this.bgmTimer || !this.ctx) return;
      // Japanese Yo Pentatonic scale (D4, E4, G4, A4, B4, D5)
      const scale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
      const pattern = [0, 2, 3, 5, 4, 2, 1, 3];
      this.bgmTimer = setInterval(() => {
        if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const freq = scale[pattern[this.bgmStep % pattern.length]];
        this.bgmStep += 1;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 1.15);
      }, 950);
    }

    playVictoryMusic() {
      if (this.musicMuted || !this.ctx) return;
      const notes = [293.66, 392.0, 440.0, 587.33, 783.99];
      notes.forEach((freq, i) => {
        const now = this.ctx.currentTime + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.7);
      });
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
      gain.connect(this.sfxGain || this.ctx.destination);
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
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(85, now + 0.14);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      } else if (quality.includes('EXACT')) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(784, now);
        osc.frequency.exponentialRampToValueAtTime(1174, now + 0.12);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      }

      osc.connect(gain);
      gain.connect(this.sfxGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playSlideTick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.02);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.sfxGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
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
      this.displayScore = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.totalAttempts = 0;
      this.exactMatches = 0;
      this.comboGlowTimer = 0;
      this.achievementText = '';
      this.achievementTimer = 0;
      this.serenity = 100;
      this.displaySerenity = 100;
      this.moves = 15;
      this.cutsCompleted = 0;
      this.challengeIndex = 0;
      this.activeLaneIndex = 0;
      this.laneStatus = [false, false, false];
      this.lanePendulumPos = [-0.55, 0.55, -0.35];
      this.laneBeatProgress = [0, 0, 0];
      this.cadenceWarningTimer = 0;
      this.challengeTimer = 12;
      this.branchKnotPos = (Math.random() < 0.5 ? -1 : 1) * 0.22;
      this.displayProgress = 0;
      this.lastPruneTime = 0;
      this.currentCadence = 0;

      // Metronome timing
      this.beatProgress = 0;
      this.beatCount = 0;
      this.lastBeatTriggered = -1;
      // Start pendulum offset so player slides weight to match target cadence
      this.pendulumPos = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.35);
      this.pendulumTargetPos = this.pendulumPos;
      this.pendulumVelocity = 0;

      // Sliding Pendulum Weight mechanic (-1.0 left to +1.0 right)
      this.pendulumPos = 0;
      this.pendulumTargetPos = 0;
      this.pendulumVelocity = 0;
      this.isDraggingPendulum = false;
      this.lastSlideSoundPos = 0;
      this.keysDown = new Set();

      // Entities & FX
      this.branches = [];
      this.particles = [];
      this.ambientLeaves = [];
      this.floatingMotes = [];
      this.rainDrops = [];
      this.ambientTime = 0;
      this.animationsEnabled = true;

      this.feedbackText = '';
      this.feedbackColor = '#2c3528';
      this.feedbackTimer = 0;
      this.shakeTimer = 0;

      this.lastTime = 0;
      this.rafId = null;
      this.bestScore = Number(localStorage.getItem('g0805_best_score') || 0);
      this.unlockedLevel = Number(localStorage.getItem('g0805_unlocked_level') || 1);
      try {
        this.completedLevels = JSON.parse(localStorage.getItem('g0805_completed_levels') || '[]');
      } catch {
        this.completedLevels = [];
      }

      this.initAmbientGarden();
      this.initMenuUI();
      this.bindEvents();
      this.resizeCanvas();
      this.startLoop();
    }

    get currentLevel() {
      return LEVELS[this.levelIndex];
    }

    get currentChallenge() {
      const lvl = this.currentLevel;
      if ((lvl.dualLanes || lvl.triLanes) && lvl.lanes) {
        const lane = lvl.lanes[this.activeLaneIndex];
        return {
          title: lane.label,
          targetBpm: lane.targetBpm,
          guide: `${lvl.triLanes ? 'Final Arena' : 'Dual Lanes'}: Match ${lane.label} (${lane.targetBpm} BPM) • TAB or ↑/↓ to switch`,
        };
      }
      if (lvl.challenges && lvl.challenges[this.challengeIndex]) {
        return lvl.challenges[this.challengeIndex];
      }
      return { title: lvl.name, targetBpm: lvl.bpm, guide: '' };
    }

    get platformCadence() {
      return Math.round(this.currentChallenge.targetBpm + this.pendulumPos * 40);
    }

    initAmbientGarden() {
      for (let i = 0; i < 22; i++) {
        this.ambientLeaves.push({
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * LOGICAL_HEIGHT,
          vx: -18 - Math.random() * 24,
          vy: 22 + Math.random() * 28,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.2,
          size: 5 + Math.random() * 5,
          color: Math.random() < 0.35 ? '#d4848a' : '#6a9654',
        });
      }

      for (let i = 0; i < 28; i++) {
        this.floatingMotes.push({
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * LOGICAL_HEIGHT,
          r: 1.5 + Math.random() * 2.5,
          speed: 8 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
        });
      }

      for (let i = 0; i < 65; i++) {
        this.rainDrops.push({
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * LOGICAL_HEIGHT,
          len: 12 + Math.random() * 14,
          speed: 380 + Math.random() * 180,
        });
      }
    }

    initMenuUI() {
      this.mainMenuEl = document.getElementById('mainMenu');
      this.panels = {
        mainMenu: this.mainMenuEl,
        panelLevels: document.getElementById('panelLevels'),
        panelHowTo: document.getElementById('panelHowTo'),
        panelSettings: document.getElementById('panelSettings'),
        panelAbout: document.getElementById('panelAbout'),
        pauseMenu: document.getElementById('pauseMenu'),
        confirmRestart: document.getElementById('confirmRestart'),
      };

      document.getElementById('btnPlay').addEventListener('click', () => {
        this.sound.init();
        this.hideAllMenus();
        this.startNewGame(0);
      });

      document.getElementById('btnLevels').addEventListener('click', () => this.showPanel('panelLevels'));
      document.getElementById('btnHowTo').addEventListener('click', () => this.showPanel('panelHowTo'));
      document.getElementById('btnSettings').addEventListener('click', () => this.showPanel('panelSettings'));
      document.getElementById('btnAbout').addEventListener('click', () => this.showPanel('panelAbout'));

      document.querySelectorAll('.back-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.showPanel(btn.dataset.back));
      });

      const muteBtn = document.getElementById('btnToggleMute');
      muteBtn.addEventListener('click', () => {
        this.sound.muted = !this.sound.muted;
        this.sound.updateGains();
        muteBtn.textContent = this.sound.muted ? 'Sound: OFF' : 'Sound: ON';
        muteBtn.classList.toggle('muted', this.sound.muted);
      });

      const musicBtn = document.getElementById('btnToggleMusic');
      if (musicBtn) {
        musicBtn.addEventListener('click', () => {
          this.sound.musicMuted = !this.sound.musicMuted;
          this.sound.updateGains();
          musicBtn.textContent = this.sound.musicMuted ? 'Music: OFF' : 'Music: ON';
          musicBtn.classList.toggle('muted', this.sound.musicMuted);
        });
      }

      const sfxSlider = document.getElementById('sliderSfxVol');
      if (sfxSlider) {
        sfxSlider.addEventListener('input', (e) => {
          this.sound.sfxVolume = Number(e.target.value) / 100;
          this.sound.updateGains();
        });
      }

      const musicSlider = document.getElementById('sliderMusicVol');
      if (musicSlider) {
        musicSlider.addEventListener('input', (e) => {
          this.sound.musicVolume = Number(e.target.value) / 100;
          this.sound.updateGains();
        });
      }

      const animBtn = document.getElementById('btnToggleAnim');
      if (animBtn) {
        animBtn.addEventListener('click', () => {
          this.animationsEnabled = !this.animationsEnabled;
          animBtn.textContent = this.animationsEnabled ? 'Animations: ON' : 'Animations: OFF';
          animBtn.classList.toggle('muted', !this.animationsEnabled);
        });
      }

      document.getElementById('btnResume').addEventListener('click', () => this.togglePause());
      document.getElementById('btnRestart').addEventListener('click', () => this.showPanel('confirmRestart'));
      document.getElementById('btnCancelRestart').addEventListener('click', () => this.showPanel('pauseMenu'));
      document.getElementById('btnConfirmRestart').addEventListener('click', () => {
        this.hideAllMenus();
        this.startLevel();
      });
      document.getElementById('btnReturnMenu').addEventListener('click', () => this.returnToMainMenu());

      // Populate Level Selection Grid
      this.renderLevelGrid();
    }

    renderLevelGrid() {
      const levelGrid = document.getElementById('levelGrid');
      if (!levelGrid) return;
      levelGrid.innerHTML = '';
      const diffLabels = ['★☆☆☆☆', '★★☆☆☆', '★★★☆☆', '★★★★☆', '★★★★★'];

      LEVELS.forEach((lvl, idx) => {
        const isUnlocked = lvl.id <= this.unlockedLevel;
        const isCompleted = this.completedLevels.includes(lvl.id);
        const card = document.createElement('button');
        card.className = `level-card${isUnlocked ? '' : ' locked'}`;
        card.disabled = !isUnlocked;

        const badgeHtml = isCompleted
          ? '<span class="level-badge-done">✓ Done</span>'
          : isUnlocked
            ? ''
            : '<span class="level-badge-lock">🔒 Locked</span>';

        card.innerHTML = `
          <div class="level-thumb" style="background: linear-gradient(135deg, ${lvl.skyTop}, ${lvl.leafColor});">
            <span>L${lvl.id}</span>
            ${badgeHtml}
          </div>
          <div class="level-num">Level ${lvl.id}</div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-meta">${lvl.bpm} BPM • ${lvl.targetCuts} Targets</div>
          <div class="level-diff">${diffLabels[idx] || '★★★☆☆'}</div>
        `;

        if (isUnlocked) {
          card.addEventListener('click', () => {
            this.sound.init();
            this.hideAllMenus();
            this.startNewGame(idx);
          });
        }
        levelGrid.appendChild(card);
      });
    }

    showPanel(panelId) {
      Object.entries(this.panels).forEach(([id, el]) => {
        el.classList.toggle('hidden', id !== panelId);
      });
    }

    hideAllMenus() {
      Object.values(this.panels).forEach((el) => el.classList.add('hidden'));
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resizeCanvas());

      window.addEventListener('keydown', (e) => {
        this.keysDown.add(e.code);
        if (e.code === 'Space') {
          if (this.state === GameState.TITLE) return; // Menu buttons handle start
          e.preventDefault();
          this.handlePrimaryAction();
        } else if (e.code === 'Tab' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
          if (this.state === GameState.PLAYING && (this.currentLevel.dualLanes || this.currentLevel.triLanes)) {
            e.preventDefault();
            this.lanePendulumPos[this.activeLaneIndex] = this.pendulumPos;
            const laneCount = this.currentLevel.lanes.length;
            this.activeLaneIndex = (this.activeLaneIndex + 1) % laneCount;
            this.pendulumPos = this.lanePendulumPos[this.activeLaneIndex];
            this.pendulumTargetPos = this.pendulumPos;
            this.cadenceWarningTimer = 0.75;
            this.sound.playSlideTick();
          }
        } else if (e.code === 'KeyP') {
          this.togglePause();
        } else if (e.code === 'KeyM') {
          this.sound.muted = !this.sound.muted;
          const muteBtn = document.getElementById('btnToggleMute');
          if (muteBtn) {
            muteBtn.textContent = this.sound.muted ? 'Sound: OFF' : 'Sound: ON';
            muteBtn.classList.toggle('muted', this.sound.muted);
          }
        } else if (e.code === 'Escape' && this.state !== GameState.TITLE) {
          this.returnToMainMenu();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keysDown.delete(e.code);
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.state === GameState.TITLE) return;
        e.preventDefault();
        const coords = this.getCanvasCoords(e);
        if (this.isPointOnPendulumRail(coords.x, coords.y)) {
          this.isDraggingPendulum = true;
          this.updatePendulumFromPointer(coords.x);
          return;
        }
        this.handlePrimaryAction();
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.isDraggingPendulum) return;
        const coords = this.getCanvasCoords(e);
        this.updatePendulumFromPointer(coords.x);
      });

      window.addEventListener('pointerup', () => {
        this.isDraggingPendulum = false;
      });
    }

    getCanvasCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
      };
    }

    isPointOnPendulumRail(x, y) {
      const railW = 340;
      const railX = (LOGICAL_WIDTH - railW) / 2;
      const railY = LOGICAL_HEIGHT - 104;
      return x >= railX - 24 && x <= railX + railW + 24 && y >= railY - 22 && y <= railY + 22;
    }

    updatePendulumFromPointer(x) {
      const railW = 340;
      const railX = (LOGICAL_WIDTH - railW) / 2;
      const normalized = ((x - railX) / railW) * 2 - 1;
      this.pendulumTargetPos = Math.max(-1, Math.min(1, normalized));
    }

    returnToMainMenu() {
      this.state = GameState.TITLE;
      this.showPanel('mainMenu');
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
        this.showPanel('pauseMenu');
      } else if (this.state === GameState.PAUSED) {
        this.state = GameState.PLAYING;
        this.hideAllMenus();
      }
    }

    handlePrimaryAction() {
      this.sound.init();

      switch (this.state) {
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
          this.returnToMainMenu();
          break;
      }
    }

    startNewGame(startLevelIdx = 0) {
      this.levelIndex = startLevelIdx;
      this.score = 0;
      this.displayScore = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.totalAttempts = 0;
      this.exactMatches = 0;
      this.comboGlowTimer = 0;
      this.achievementText = '';
      this.achievementTimer = 0;
      this.serenity = 100;
      this.displaySerenity = 100;
      this.startLevel();
    }

    startLevel() {
      this.state = GameState.PLAYING;
      this.moves = this.currentLevel.startingMoves || 15;
      this.cutsCompleted = 0;
      this.challengeIndex = 0;
      this.activeLaneIndex = 0;
      this.laneStatus = [false, false, false];
      this.lanePendulumPos = [-0.55, 0.55, -0.35];
      this.laneBeatProgress = [0, 0, 0];
      this.cadenceWarningTimer = 0;
      this.challengeTimer = 12;
      this.branchKnotPos = (Math.random() < 0.5 ? -1 : 1) * 0.22;
      this.displayProgress = 0;
      this.lastPruneTime = 0;
      this.currentCadence = 0;
      this.beatProgress = 0;
      this.beatCount = 0;
      this.lastBeatTriggered = -1;
      // Start pendulum offset so player slides weight to match target cadence
      this.pendulumPos = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.35);
      this.pendulumTargetPos = this.pendulumPos;
      this.pendulumVelocity = 0;
      this.branches = [];
      this.particles = [];
      this.feedbackText = `Level ${this.currentLevel.id}: ${this.currentLevel.name}`;
      this.feedbackColor = '#4c7c44';
      this.feedbackTimer = 1.4;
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

      this.branches.push({ side, angle, yOffset, length, growth: 0 });
    }

    attemptPrune() {
      const isMultiLane = this.currentLevel.dualLanes || this.currentLevel.triLanes;
      if (isMultiLane && this.laneStatus[this.activeLaneIndex]) {
        this.feedbackText = 'LANE ALREADY MATCHED — SWITCH LANES';
        this.feedbackColor = '#d4a359';
        this.feedbackTimer = 0.8;
        return;
      }

      const targetBpm = this.currentChallenge.targetBpm;
      const cadenceDiff = Math.abs(this.platformCadence - targetBpm);
      this.totalAttempts += 1;

      if (cadenceDiff <= 2) {
        this.exactMatches += 1;
        this.moves += 1;
        this.comboGlowTimer = 0.8;
        const comboBonus = this.combo >= 1 ? this.combo * 50 : 0;
        if (isMultiLane) {
          this.laneStatus[this.activeLaneIndex] = true;
          const nextOpen = this.currentLevel.lanes.findIndex((_, i) => !this.laneStatus[i]);
          if (nextOpen !== -1) {
            this.lanePendulumPos[this.activeLaneIndex] = this.pendulumPos;
            this.activeLaneIndex = nextOpen;
            this.pendulumPos = this.lanePendulumPos[nextOpen];
            this.pendulumTargetPos = this.pendulumPos;
          }
        }
        this.registerHit(`EXACT MATCH! +1 Move${comboBonus > 0 ? ` (+${comboBonus})` : ''}`, 200 + comboBonus, '#d4a359');
        this.checkComboAchievements();
      } else if (cadenceDiff <= 6) {
        this.moves = Math.max(0, this.moves - 1);
        if (isMultiLane) {
          this.laneStatus[this.activeLaneIndex] = true;
          const nextOpen = this.currentLevel.lanes.findIndex((_, i) => !this.laneStatus[i]);
          if (nextOpen !== -1) {
            this.lanePendulumPos[this.activeLaneIndex] = this.pendulumPos;
            this.activeLaneIndex = nextOpen;
            this.pendulumPos = this.lanePendulumPos[nextOpen];
            this.pendulumTargetPos = this.pendulumPos;
          }
        }
        this.registerHit('CLOSE (-1 Move)', 100, '#5c8a47');
      } else {
        this.registerMiss();
      }
    }

    checkComboAchievements() {
      if (this.combo === 3) {
        this.score += 150;
        this.achievementText = '★ RHYTHM FLOW (3x Combo) +150';
        this.achievementTimer = 2.0;
      } else if (this.combo === 5) {
        this.score += 300;
        this.achievementText = '★ ZEN PRECISION (5x Combo) +300';
        this.achievementTimer = 2.2;
      } else if (this.combo === 8) {
        this.score += 500;
        this.achievementText = '★ GRANDMASTER CADENCE (8x Combo) +500';
        this.achievementTimer = 2.5;
      }
    }

    registerHit(label, basePoints, color) {
      this.sound.playPrune(label);
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += basePoints * (1 + Math.floor(this.combo / 5) * 0.5);
      this.cutsCompleted += 1;
      this.challengeIndex += 1;
      this.challengeTimer = 12;
      this.cadenceWarningTimer = 0.9;
      this.serenity = Math.min(100, this.serenity + 2);

      this.feedbackText = label;
      this.feedbackColor = color;
      this.feedbackTimer = 0.65;

      if (this.branches.length > 0) {
        const pruned = this.branches.shift();
        this.spawnLeafParticles(
          LOGICAL_WIDTH / 2 + pruned.side * 65,
          LOGICAL_HEIGHT * 0.62 + pruned.yOffset,
          10
        );
      }

      if (this.cutsCompleted >= this.currentLevel.targetCuts) {
        if (this.score > this.bestScore) {
          this.bestScore = Math.floor(this.score);
          localStorage.setItem('g0805_best_score', String(this.bestScore));
        }
        if (!this.completedLevels.includes(this.currentLevel.id)) {
          this.completedLevels.push(this.currentLevel.id);
          localStorage.setItem('g0805_completed_levels', JSON.stringify(this.completedLevels));
        }
        if (this.currentLevel.id >= this.unlockedLevel && this.currentLevel.id < LEVELS.length) {
          this.unlockedLevel = this.currentLevel.id + 1;
          localStorage.setItem('g0805_unlocked_level', String(this.unlockedLevel));
        }
        this.renderLevelGrid();
        if (this.levelIndex === LEVELS.length - 1) {
          this.sound.playVictoryMusic();
          this.state = GameState.VICTORY;
        } else {
          this.state = GameState.LEVEL_COMPLETE;
        }
      } else if (this.moves <= 0) {
        this.state = GameState.GAME_OVER;
      }
    }

    registerMiss() {
      this.sound.playPrune('MISS');
      this.combo = 0;
      this.moves = Math.max(0, this.moves - 1);
      this.serenity = Math.max(0, this.serenity - 12);
      this.shakeTimer = 0.2;
      this.feedbackText = 'OFF CADENCE (-1 Move)';
      this.feedbackColor = '#c2594b';
      this.feedbackTimer = 0.65;

      if (this.serenity <= 0 || this.moves <= 0) {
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
      if (this.animationsEnabled) {
        this.ambientTime += dt;
        this.updateAmbientGarden(dt);
      }
      this.updateParticles(dt);

      if (this.state !== GameState.PLAYING) return;

      const level = this.currentLevel;
      this.beatProgress += dt * (this.platformCadence / 60);

      if ((level.dualLanes || level.triLanes) && level.lanes) {
        level.lanes.forEach((lane, idx) => {
          const pos = idx === this.activeLaneIndex ? this.pendulumPos : this.lanePendulumPos[idx];
          const bpm = Math.round(lane.targetBpm + pos * 40);
          this.laneBeatProgress[idx] = (this.laneBeatProgress[idx] + dt * (bpm / 60)) % 1;
        });
      }

      if (this.beatProgress >= 1) {
        this.beatProgress -= 1;
        this.beatCount += 1;
      }

      if (this.beatCount !== this.lastBeatTriggered) {
        this.lastBeatTriggered = this.beatCount;
        this.sound.playTick(this.beatCount % 4 === 0);

        if (this.beatCount % level.spawnIntervalBeats === 0) {
          this.spawnBranch();
        }
      }

      for (const b of this.branches) {
        b.growth = Math.min(1, b.growth + dt * 2.5);
      }

      if (this.feedbackTimer > 0) this.feedbackTimer -= dt;
      if (this.shakeTimer > 0) this.shakeTimer -= dt;
      if (this.cadenceWarningTimer > 0) this.cadenceWarningTimer -= dt;
      if (this.comboGlowTimer > 0) this.comboGlowTimer -= dt;
      if (this.achievementTimer > 0) this.achievementTimer -= dt;

      // Countdown challenge timer in Level 4+
      if (this.currentLevel.id >= 4 && this.state === GameState.PLAYING) {
        this.challengeTimer -= dt;
        if (this.challengeTimer <= 0) {
          this.challengeTimer = 12;
          this.registerMiss();
          this.feedbackText = 'TIME UP! (-1 Move)';
        }
      }

      // Branch-knot collision check (moving obstacles in Level 4+)
      const knotShift = this.currentLevel.id >= 4 ? Math.sin(this.ambientTime * 1.8) * 0.12 : 0;
      const knots = this.currentLevel.stormy
        ? [-0.55 + knotShift, -0.1 + knotShift, 0.45 + knotShift]
        : this.currentLevel.twistingCanopy
          ? [-0.4, 0.3]
          : [this.branchKnotPos];
      if (
        (this.currentLevel.dualLanes || this.currentLevel.twistingCanopy || this.currentLevel.stormy) &&
        knots.some((k) => Math.abs(this.pendulumPos - k) < 0.045) &&
        Math.abs(this.pendulumVelocity) > 0.4
      ) {
        this.shakeTimer = 0.12;
        this.feedbackText = 'BRANCH KNOT!';
        this.feedbackColor = '#d4a359';
        this.feedbackTimer = 0.45;
      }

      // Update Sliding Pendulum Weight (ArrowLeft/Right or A/D + smooth pointer)
      const moveLeft = this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA');
      const moveRight = this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD');
      const inputDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

      if (inputDir !== 0) {
        this.pendulumVelocity += inputDir * 6.5 * dt;
        this.pendulumVelocity = Math.max(-2.2, Math.min(2.2, this.pendulumVelocity));
        this.pendulumTargetPos = Math.max(-1, Math.min(1, this.pendulumPos + this.pendulumVelocity * dt));
      } else {
        this.pendulumVelocity *= Math.max(0, 1 - 12 * dt);
      }

      // Smoothly interpolate toward target position within [-1, 1] boundaries
      this.pendulumPos += (this.pendulumTargetPos - this.pendulumPos) * Math.min(1, dt * 16);
      this.pendulumPos = Math.max(-1, Math.min(1, this.pendulumPos));

      if (Math.abs(this.pendulumPos - this.lastSlideSoundPos) > 0.08) {
        this.lastSlideSoundPos = this.pendulumPos;
        this.sound.playSlideTick();
      }

      // Smooth HUD value interpolation
      const lerp = Math.min(1, dt * 10);
      this.displayScore += (this.score - this.displayScore) * lerp;
      this.displaySerenity += (this.serenity - this.displaySerenity) * lerp;
      const targetProg = this.cutsCompleted / level.targetCuts;
      this.displayProgress += (targetProg - this.displayProgress) * lerp;
    }

    updateAmbientGarden(dt) {
      for (const leaf of this.ambientLeaves) {
        leaf.x += (leaf.vx + Math.sin(this.ambientTime * 1.5 + leaf.y * 0.02) * 12) * dt;
        leaf.y += leaf.vy * dt;
        leaf.rot += leaf.vRot * dt;

        if (leaf.y > LOGICAL_HEIGHT + 20 || leaf.x < -20) {
          leaf.x = Math.random() * (LOGICAL_WIDTH + 120);
          leaf.y = -15;
        }
      }

      for (const m of this.floatingMotes) {
        m.y -= m.speed * dt;
        m.x += Math.sin(this.ambientTime + m.phase) * 8 * dt;
        if (m.y < -10) {
          m.y = LOGICAL_HEIGHT + 10;
          m.x = Math.random() * LOGICAL_WIDTH;
        }
      }

      if (this.currentLevel.stormy) {
        for (const r of this.rainDrops) {
          r.x -= 90 * dt;
          r.y += r.speed * dt;
          if (r.y > LOGICAL_HEIGHT + 20 || r.x < -20) {
            r.x = Math.random() * (LOGICAL_WIDTH + 100);
            r.y = -20;
          }
        }
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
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

      // Sky gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      bgGrad.addColorStop(0, level.skyTop);
      bgGrad.addColorStop(1, level.skyBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      this.drawJapaneseGardenBackdrop(ctx);
      if (level.stormy) {
        this.drawStormRain(ctx);
      }
      this.drawFloatingMotes(ctx);
      this.drawBonsai(ctx, level);
      this.drawAmbientLeaves(ctx);
      this.drawParticles(ctx);

      if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
        this.drawSwingingPendulum(ctx);
        this.drawPendulumWeight(ctx);
        this.drawMetronomeBar(ctx);
        this.drawHUD(ctx, level);
      }

      ctx.restore();

      if (
        this.state === GameState.LEVEL_COMPLETE ||
        this.state === GameState.GAME_OVER ||
        this.state === GameState.VICTORY
      ) {
        this.drawOverlay(ctx);
      }
    }

    drawJapaneseGardenBackdrop(ctx) {
      // Warm sun/moon
      ctx.fillStyle = 'rgba(212, 163, 89, 0.2)';
      ctx.beginPath();
      ctx.arc(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.38, 145, 0, Math.PI * 2);
      ctx.fill();

      // Distant misty mountains
      ctx.fillStyle = 'rgba(116, 134, 118, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, 390);
      ctx.quadraticCurveTo(180, 260, 380, 360);
      ctx.quadraticCurveTo(610, 230, 820, 350);
      ctx.lineTo(LOGICAL_WIDTH, 320);
      ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.lineTo(0, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Midground garden hill
      ctx.fillStyle = 'rgba(84, 108, 78, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 420);
      ctx.quadraticCurveTo(280, 370, 520, 415);
      ctx.quadraticCurveTo(760, 385, LOGICAL_WIDTH, 425);
      ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.lineTo(0, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Distant Torii Gate silhouette (left)
      ctx.fillStyle = 'rgba(155, 72, 62, 0.35)';
      ctx.fillRect(118, 305, 8, 75);
      ctx.fillRect(164, 305, 8, 75);
      ctx.fillRect(106, 300, 78, 8);
      ctx.fillRect(114, 318, 62, 5);

      // Stone Lantern (Tōrō) silhouette (right)
      ctx.fillStyle = 'rgba(78, 86, 76, 0.35)';
      ctx.fillRect(810, 338, 12, 46);
      ctx.fillRect(802, 322, 28, 16);
      ctx.beginPath();
      ctx.moveTo(796, 322);
      ctx.lineTo(816, 306);
      ctx.lineTo(836, 322);
      ctx.closePath();
      ctx.fill();

      // Miniature Garden: Green Terraces, Wooden Platforms & Simple Obstacles
      ctx.fillStyle = 'rgba(92, 138, 71, 0.32)';
      ctx.beginPath();
      ctx.roundRect(70, 398, 220, 26, 12);
      ctx.roundRect(670, 392, 220, 28, 12);
      ctx.fill();

      // Moving Grass Blades along terraces
      ctx.strokeStyle = 'rgba(76, 124, 68, 0.65)';
      ctx.lineWidth = 2;
      for (let gx = 85; gx <= 275; gx += 18) {
        const sway = Math.sin(this.ambientTime * 2.2 + gx * 0.06) * 4;
        ctx.beginPath();
        ctx.moveTo(gx, 400);
        ctx.quadraticCurveTo(gx + sway * 0.5, 390, gx + sway, 383);
        ctx.stroke();
      }
      for (let gx = 685; gx <= 875; gx += 18) {
        const sway = Math.sin(this.ambientTime * 2.2 + gx * 0.06) * 4;
        ctx.beginPath();
        ctx.moveTo(gx, 394);
        ctx.quadraticCurveTo(gx + sway * 0.5, 384, gx + sway, 377);
        ctx.stroke();
      }

      // Serene Water Pond & Animated Ripples
      ctx.fillStyle = 'rgba(110, 158, 168, 0.28)';
      ctx.beginPath();
      ctx.ellipse(LOGICAL_WIDTH / 2, 438, 260, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2;
      const rippleR = 24 + ((this.ambientTime * 18) % 45);
      ctx.beginPath();
      ctx.ellipse(LOGICAL_WIDTH / 2 - 80, 438, rippleR, rippleR * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing Wooden Platforms (Synchronized in Level 2, Interconnected in Level 3)
      ctx.save();
      ctx.shadowColor = 'rgba(212, 163, 89, 0.55)';
      ctx.shadowBlur = 10 + Math.sin(this.ambientTime * 3) * 4;
      ctx.fillStyle = '#6b4c35';
      if (this.currentLevel.twistingCanopy) {
        ctx.fillRect(90, 345, 130, 10);
        ctx.fillRect(240, 385, 110, 10);
        ctx.fillRect(610, 385, 110, 10);
        ctx.fillRect(740, 345, 130, 10);
        // Interconnected wooden bridges
        ctx.strokeStyle = 'rgba(107, 76, 53, 0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(220, 350);
        ctx.lineTo(240, 390);
        ctx.moveTo(720, 390);
        ctx.lineTo(740, 350);
        ctx.stroke();
      } else if (this.currentLevel.dualLanes) {
        const bob1 = Math.sin(this.laneBeatProgress[0] * Math.PI * 2) * 8;
        const bob2 = Math.sin(this.laneBeatProgress[1] * Math.PI * 2) * 8;
        ctx.fillRect(85, 360 + bob1, 120, 10);
        ctx.fillRect(215, 396 - bob1 * 0.5, 95, 10);
        ctx.fillRect(650, 396 - bob2 * 0.5, 95, 10);
        ctx.fillRect(755, 354 + bob2, 120, 10);
      } else {
        ctx.fillRect(105, 390, 140, 10);
        ctx.fillRect(715, 384, 140, 10);
      }
      ctx.restore();

      // Simple Mossy Stone & Bamboo Obstacles
      ctx.fillStyle = '#5a6358';
      ctx.beginPath();
      ctx.arc(145, 384, 11, Math.PI, 0);
      ctx.arc(785, 378, 13, Math.PI, 0);
      ctx.fill();
    }

    drawStormRain(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(195, 215, 230, 0.35)';
      ctx.lineWidth = 1.4;
      for (const r of this.rainDrops) {
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 4, r.y + r.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawFloatingMotes(ctx) {
      ctx.fillStyle = 'rgba(212, 163, 89, 0.45)';
      for (const m of this.floatingMotes) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawAmbientLeaves(ctx) {
      for (const leaf of this.ambientLeaves) {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.fillStyle = leaf.color;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size, leaf.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawBonsai(ctx, level) {
      const cx = LOGICAL_WIDTH / 2;
      const baseY = LOGICAL_HEIGHT * 0.74;

      // Wooden stand
      ctx.fillStyle = '#3b2f26';
      ctx.fillRect(cx - 140, baseY + 34, 280, 14);

      // Ceramic pot
      ctx.fillStyle = '#4a5548';
      ctx.beginPath();
      ctx.moveTo(cx - 95, baseY);
      ctx.lineTo(cx + 95, baseY);
      ctx.lineTo(cx + 75, baseY + 34);
      ctx.lineTo(cx - 75, baseY + 34);
      ctx.closePath();
      ctx.fill();

      // Trunk (Twisting S-curve in Level 3+)
      ctx.strokeStyle = '#5a4332';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      if (level.twistingCanopy) {
        ctx.bezierCurveTo(cx - 55, baseY - 55, cx + 65, baseY - 125, cx - 12, baseY - 185);
      } else {
        ctx.bezierCurveTo(cx - 25, baseY - 60, cx + 25, baseY - 120, cx - 5, baseY - 175);
      }
      ctx.stroke();

      // Overgrown branches (gently swaying in Level 2+)
      for (const b of this.branches) {
        const sway = this.currentLevel.dualLanes ? Math.sin(this.ambientTime * 2.4 + b.yOffset) * 0.1 : 0;
        const angle = b.angle + sway;
        const startY = baseY + b.yOffset;
        const endX = cx + Math.sin(angle) * b.length * b.growth;
        const endY = startY - Math.cos(angle) * b.length * 0.5 * b.growth;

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

      // Main canopy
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

    drawSwingingPendulum(ctx) {
      const pivotX = LOGICAL_WIDTH / 2;
      const pivotY = 126;
      const armLen = 95;
      const swingAngle = Math.sin(this.beatProgress * Math.PI * 2) * 0.42;
      const bobX = pivotX + Math.sin(swingAngle) * armLen;
      const bobY = pivotY + Math.cos(swingAngle) * armLen;
      const isMatched = Math.abs(this.platformCadence - this.currentLevel.bpm) <= 2;

      ctx.save();
      ctx.strokeStyle = isMatched ? 'rgba(212, 163, 89, 0.85)' : 'rgba(90, 67, 50, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      ctx.fillStyle = isMatched ? '#d4a359' : '#5a4332';
      ctx.beginPath();
      ctx.arc(bobX, bobY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawPendulumWeight(ctx) {
      const railW = 340;
      const railX = (LOGICAL_WIDTH - railW) / 2;
      const railY = LOGICAL_HEIGHT - 104;
      const weightX = railX + ((this.pendulumPos + 1) / 2) * railW;

      // Backing rail bar
      ctx.fillStyle = 'rgba(24, 29, 23, 0.72)';
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(railX - 24, railY - 18, railW + 48, 36, 10);
      ctx.fill();
      ctx.stroke();

      // Bamboo/Brass Rail Line
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(railX, railY);
      ctx.lineTo(railX + railW, railY);
      ctx.stroke();

      // Tick marks (-1, 0, +1)
      ctx.fillStyle = 'rgba(237, 232, 220, 0.45)';
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const tx = railX + t * railW;
        ctx.fillRect(tx - 1, railY - 6, 2, 12);
      }

      // Sliding Brass Weight Bob
      ctx.save();
      ctx.translate(weightX, railY);
      ctx.fillStyle = this.isDraggingPendulum ? '#e8bc72' : '#d4a359';
      ctx.strokeStyle = '#2c3528';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-12, -11, 24, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Position Readout
      const pct = Math.round(this.pendulumPos * 100);
      const posLabel = pct === 0 ? 'CENTER' : pct < 0 ? `L ${Math.abs(pct)}%` : `R ${pct}%`;
      ctx.fillStyle = '#a1aa9d';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`PENDULUM WEIGHT: ${posLabel} (←/→, A/D, or Drag)`, LOGICAL_WIDTH / 2, railY - 24);
    }

    drawMetronomeBar(ctx) {
      if ((this.currentLevel.dualLanes || this.currentLevel.triLanes) && this.currentLevel.lanes) {
        const count = this.currentLevel.lanes.length;
        const laneW = count === 3 ? 165 : 210;
        const gap = count === 3 ? 18 : 24;
        const startX = (LOGICAL_WIDTH - (laneW * count + gap * (count - 1))) / 2;
        const y = LOGICAL_HEIGHT - 52;

        this.currentLevel.lanes.forEach((lane, idx) => {
          const lx = startX + idx * (laneW + gap);
          const isActive = idx === this.activeLaneIndex;
          const isDone = this.laneStatus[idx];

          ctx.fillStyle = isActive ? 'rgba(24, 29, 23, 0.88)' : 'rgba(24, 29, 23, 0.55)';
          ctx.strokeStyle = isDone
            ? '#8cd16d'
            : isActive
              ? '#d4a359'
              : 'rgba(212, 163, 89, 0.25)';
          ctx.lineWidth = isActive ? 2 : 1;
          ctx.beginPath();
          ctx.roundRect(lx - 12, y - 30, laneW + 24, 56, 10);
          ctx.fill();
          ctx.stroke();

          ctx.font = '700 11px "Segoe UI", sans-serif';
          ctx.fillStyle = isDone ? '#8cd16d' : '#d4a359';
          ctx.textAlign = 'left';
          ctx.fillText(isDone ? `${lane.label} ✓` : `${lane.label}: ${lane.targetBpm} BPM`, lx, y - 10);

          if (isActive && !isDone) {
            const diff = Math.abs(this.platformCadence - lane.targetBpm);
            ctx.fillStyle = diff <= 2 ? '#8cd16d' : '#ede8dc';
            ctx.textAlign = 'right';
            ctx.fillText(`${this.platformCadence} BPM`, lx + laneW, y - 10);
          }

          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.beginPath();
          ctx.roundRect(lx, y, laneW, 12, 6);
          ctx.fill();

          if (isActive) {
            const markerX = lx + this.beatProgress * laneW;
            ctx.fillStyle = '#f4efe6';
            ctx.beginPath();
            ctx.arc(markerX, y + 6, 7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const markerX = lx + this.laneBeatProgress[idx] * laneW;
            ctx.fillStyle = 'rgba(244, 239, 230, 0.45)';
            ctx.beginPath();
            ctx.arc(markerX, y + 6, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        if (this.cadenceWarningTimer > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, this.cadenceWarningTimer * 2);
          ctx.fillStyle = '#d4a359';
          ctx.font = '700 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚠ CADENCE SHIFT', LOGICAL_WIDTH / 2, y - 38);
          ctx.restore();
        }
        return;
      }

      const barW = 380;
      const barH = 14;
      const x = (LOGICAL_WIDTH - barW) / 2;
      const y = LOGICAL_HEIGHT - 52;
      const level = this.currentLevel;

      // Backing panel for tempo & cadence
      ctx.fillStyle = 'rgba(24, 29, 23, 0.78)';
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 24, y - 30, barW + 48, 56, 12);
      ctx.fill();
      ctx.stroke();

      // Target Tempo & Current Cadence labels
      const targetBpm = this.currentChallenge.targetBpm;
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d4a359';
      ctx.textAlign = 'left';
      ctx.fillText(`TARGET: ${targetBpm} BPM`, x, y - 10);

      ctx.textAlign = 'right';
      const cadenceDiff = Math.abs(this.platformCadence - targetBpm);
      ctx.fillStyle = cadenceDiff <= 2 ? '#8cd16d' : cadenceDiff <= 6 ? '#d4a359' : '#ede8dc';
      ctx.fillText(`CADENCE: ${this.platformCadence} BPM`, x + barW, y - 10);

      // Metronome Track
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 7);
      ctx.fill();

      // Center Beat Target Zone
      const targetW = 38;
      ctx.fillStyle = 'rgba(212, 163, 89, 0.45)';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - targetW / 2, y - 3, targetW, barH + 6, 5);
      ctx.fill();

      // Animated Beat Marker & Pulse Ring
      const pulse = Math.sin(this.beatProgress * Math.PI);
      const markerX = x + this.beatProgress * barW;
      ctx.fillStyle = '#f4efe6';
      ctx.beginPath();
      ctx.arc(markerX, y + barH / 2, 8 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    drawHUD(ctx, level) {
      const remaining = Math.max(0, level.targetCuts - this.cutsCompleted);

      // Top-Left Card: Level, Remaining Moves & Progress Bar
      ctx.fillStyle = 'rgba(24, 29, 23, 0.78)';
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(18, 16, 260, 74, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d4a359';
      ctx.font = '700 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`LEVEL ${level.id}/5 • ${level.name.toUpperCase()}`, 32, 38);

      ctx.fillStyle = '#ede8dc';
      ctx.font = '600 14px "Segoe UI", sans-serif';
      const timerStr = this.currentLevel.id >= 4 ? `  •  ${this.challengeTimer.toFixed(1)}s` : '';
      ctx.fillText(`Moves: ${this.moves}  •  Left: ${remaining}${timerStr}`, 32, 60);

      // Level Progress Bar
      const pBarW = 232;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(32, 70, pBarW, 8, 4);
      ctx.fill();

      const progGrad = ctx.createLinearGradient(32, 0, 32 + pBarW, 0);
      progGrad.addColorStop(0, '#5c8a47');
      progGrad.addColorStop(1, '#d4a359');
      ctx.fillStyle = progGrad;
      ctx.beginPath();
      ctx.roundRect(32, 70, Math.max(0, pBarW * this.displayProgress), 8, 4);
      ctx.fill();

      // Top-Right Card: Score, Combo & Serenity
      ctx.fillStyle = 'rgba(24, 29, 23, 0.78)';
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.32)';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH - 248, 16, 230, 74, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ede8dc';
      ctx.font = '700 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Score: ${Math.round(this.displayScore)}`, LOGICAL_WIDTH - 32, 39);

      ctx.save();
      if (this.comboGlowTimer > 0) {
        ctx.shadowColor = '#d4a359';
        ctx.shadowBlur = 12;
      }
      ctx.fillStyle = this.combo >= 3 ? '#d4a359' : '#a1aa9d';
      ctx.font = this.comboGlowTimer > 0 ? '700 14px "Segoe UI", sans-serif' : '600 13px "Segoe UI", sans-serif';
      ctx.fillText(`Combo: ${this.combo}x`, LOGICAL_WIDTH - 32, 59);
      ctx.restore();

      // Serenity Bar
      const sBarW = 198;
      const sBarX = LOGICAL_WIDTH - 32 - sBarW;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(sBarX, 70, sBarW, 8, 4);
      ctx.fill();

      ctx.fillStyle = this.displaySerenity > 35 ? '#5c8a47' : '#c2594b';
      ctx.beginPath();
      ctx.roundRect(sBarX, 70, Math.max(0, (sBarW * this.displaySerenity) / 100), 8, 4);
      ctx.fill();

      // Guided Instruction Banner (Level 1 Beginner Challenges)
      if (this.currentChallenge.guide) {
        ctx.fillStyle = 'rgba(24, 29, 23, 0.78)';
        ctx.strokeStyle = 'rgba(212, 163, 89, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(LOGICAL_WIDTH / 2 - 210, 16, 420, 34, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f4efe6';
        ctx.font = '600 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.currentChallenge.guide, LOGICAL_WIDTH / 2, 37);
      }

      // Achievement Toast Notification
      if (this.achievementTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.achievementTimer * 2);
        ctx.fillStyle = 'rgba(212, 163, 89, 0.92)';
        ctx.beginPath();
        ctx.roundRect(LOGICAL_WIDTH / 2 - 165, 58, 330, 28, 14);
        ctx.fill();
        ctx.fillStyle = '#141813';
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.achievementText, LOGICAL_WIDTH / 2, 76);
        ctx.restore();
      }

      // Animated Feedback Popup
      if (this.feedbackTimer > 0) {
        ctx.save();
        const alpha = Math.min(1, this.feedbackTimer * 2);
        const scale = 1 + Math.sin(this.feedbackTimer * Math.PI) * 0.08;
        ctx.translate(LOGICAL_WIDTH / 2, 118);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.feedbackColor;
        ctx.font = '700 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 8;
        ctx.fillText(this.feedbackText, 0, 0);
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

      const accuracy = this.totalAttempts > 0 ? Math.round((this.exactMatches / this.totalAttempts) * 100) : 100;

      switch (this.state) {
        case GameState.PAUSED:
          title = 'Paused';
          subtitle = `Level ${this.currentLevel.id}: ${this.currentLevel.name} (ESC for Menu)`;
          prompt = 'Press SPACE, P, or CLICK to Resume';
          break;
        case GameState.LEVEL_COMPLETE:
          title = `Level ${this.currentLevel.id} Complete`;
          subtitle = `Score: ${Math.floor(this.score)} | Max Combo: ${this.maxCombo}x | Accuracy: ${accuracy}%`;
          prompt = 'Press SPACE or CLICK for Next Level';
          break;
        case GameState.GAME_OVER:
          title = 'Serenity Lost';
          subtitle = `Level ${this.currentLevel.id} | Score: ${Math.floor(this.score)} | Accuracy: ${accuracy}%`;
          prompt = 'Press SPACE or CLICK for Main Menu';
          break;
        case GameState.VICTORY:
          title = 'Zen Master Achieved';
          subtitle = `Score: ${Math.floor(this.score)} | Best: ${this.bestScore} | Accuracy: ${accuracy}%`;
          prompt = 'Press SPACE or CLICK for Main Menu';
          break;
      }

      ctx.font = '700 40px Georgia, serif';
      ctx.fillText(title, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 30);

      ctx.font = '400 18px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d4d0c5';
      ctx.fillText(subtitle, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 12);

      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d4a359';
      ctx.fillText(prompt, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 64);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const wrapper = document.getElementById('canvasWrapper');
    const loader = document.getElementById('loadingScreen');
    if (canvas && wrapper) {
      new BonsaiGame(canvas, wrapper);
    }
    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 450);
    }
  });
})();

// Core game loop, state machine, metronome audio & rendering
window.BonsaiGame = class BonsaiGame {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = input;

    this.cfg = window.BonsaiConfig;
    this.levels = window.BonsaiLevels;
    this.entities = window.BonsaiEntities;

    this.state = "menu"; // menu | playing | paused | level_complete | win | lose
    this.levelIndex = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.harmony = this.cfg.HARMONY_START;
    this.moves = 5;
    this.lives = 3;
    this.lastTerrace = { x: 120, y: 445 };

    this.tree = new this.entities.BonsaiTree(this.cfg.WIDTH * 0.5, 455);
    this.platforms = [
      { x: 0, y: 485, w: this.cfg.WIDTH, h: 115, bpm: 60, solid: true, baseX: 0, moveRange: 0, matchedOnce: true }, // Solid terrace ground
      { x: 180, y: 395, w: 130, h: 18, bpm: 75, solid: false, baseX: 180, moveRange: 45, matchedOnce: false },      // Left garden step
      { x: 640, y: 395, w: 130, h: 18, bpm: 105, solid: false, baseX: 640, moveRange: 45, matchedOnce: false }      // Right garden step
    ];
    this.player = new this.entities.Player(120, 445);
    this.knots = [
      new this.entities.BranchKnot(this.tree.nodes[1].x, this.tree.nodes[1].y + 20, 1.8, 0),
      new this.entities.BranchKnot(this.tree.nodes[3].x, this.tree.nodes[3].y + 20, 1.8, Math.PI)
    ];
    this.targets = [];
    this.floatingTexts = [];
    this.particles = [];
    this.ambientLeaves = [];
    for (let i = 0; i < 14; i++) {
      this.ambientLeaves.push({
        x: Math.random() * this.cfg.WIDTH,
        y: Math.random() * this.cfg.HEIGHT,
        vy: 18 + Math.random() * 20,
        swayOffset: Math.random() * Math.PI * 2,
        size: 3 + Math.random() * 3
      });
    }

    // Timing & metronome state
    this.elapsed = 0;
    this.metronomePhase = 0;
    this.bpmSlots = [60, 75, 90, 105, 120];
    this.beatInterval = 60 / this.levels[0].bpm;
    this.nextBeatTime = 0;
    this.beatCount = 0;
    this.spawnedTargets = 0;
    this.resolvedTargets = 0;

    // Web Audio API context (lazy-initialized on user gesture)
    this.audioCtx = null;
    this.muted = false;
    this.showHelp = false;

    // Level select & persistent progress
    this.progress = this._loadProgress();
  }

  _loadProgress() {
    try {
      const raw = window.localStorage.getItem("bonsai_metronome_progress");
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(this.cfg.MAX_LEVELS, parsed.unlockedLevel || 1)),
          bestScores: parsed.bestScores || {}
        };
      }
    } catch (_err) {
      // Ignore storage errors
    }
    return { unlockedLevel: 1, bestScores: {} };
  }

  _saveProgress() {
    try {
      window.localStorage.setItem("bonsai_metronome_progress", JSON.stringify(this.progress));
    } catch (_err) {
      // Ignore storage errors
    }
  }

  _completeLevel(nextState) {
    const lvl = this.levels[this.levelIndex];
    const moveBonus = Math.max(0, this.moves) * 25;
    this.score += moveBonus;

    const prevBest = this.progress.bestScores[lvl.id] || 0;
    if (this.score > prevBest) {
      this.progress.bestScores[lvl.id] = this.score;
    }
    if (lvl.id >= this.progress.unlockedLevel && lvl.id < this.cfg.MAX_LEVELS) {
      this.progress.unlockedLevel = lvl.id + 1;
    }
    this._saveProgress();
    this._playBeep(660, 0.12, "triangle", 0.16);
    this.state = nextState;
  }

  _initAudio() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
  }

  _playTick(isAccent) {
    if (this.muted || !this.audioCtx || this.audioCtx.state !== "running") return;
    this._playBeep(isAccent ? 880 : 660, 0.06, "triangle", 0.12);
  }

  _playBeep(freq, duration, type = "sine", volume = 0.14) {
    if (this.muted || !this.audioCtx || this.audioCtx.state !== "running") return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (_err) {
      // Ignore audio errors gracefully
    }
  }

  startLevel(index) {
    this.levelIndex = index;
    const level = this.levels[this.levelIndex];

    // Level 3 Tempo Shifts: swap platform BPMs every shiftInterval (8s)
    if (level.tempoShift && level.shiftInterval) {
      const shiftIndex = Math.floor(this.elapsed / level.shiftInterval);
      if (shiftIndex > this.lastShiftIndex) {
        this.lastShiftIndex = shiftIndex;
        for (let i = 1; i < this.platforms.length; i++) {
          const p = this.platforms[i];
          if (p.altBpm !== undefined) {
            const prev = p.bpm;
            p.bpm = p.altBpm;
            p.altBpm = prev;
          }
        }
      }
    }
    this.beatInterval = 60 / level.bpm;
    this.elapsed = 0;
    this.beatCount = 0;
    this.nextBeatTime = this.beatInterval;
    this.spawnedTargets = 0;
    this.resolvedTargets = 0;
    this.targets = [];
    this.floatingTexts = [];
    this.particles = [];
    this.ambientLeaves = [];
    for (let i = 0; i < 14; i++) {
      this.ambientLeaves.push({
        x: Math.random() * this.cfg.WIDTH,
        y: Math.random() * this.cfg.HEIGHT,
        vy: 18 + Math.random() * 20,
        swayOffset: Math.random() * Math.PI * 2,
        size: 3 + Math.random() * 3
      });
    }
    this.harmony = Math.max(this.harmony, this.cfg.HARMONY_START);
    this.moves = level.moves !== undefined ? level.moves : 5;
    this.lives = 3;
    this.lastShiftIndex = 0;
    this.activeLane = "lower";
    this.switches = level.switches ? level.switches.map((s) => ({ ...s, pressed: false })) : [];
    this.checkpoints = level.checkpoints ? level.checkpoints.map((c) => ({ ...c, reached: false })) : [];
    this.lastTerrace = { x: 120, y: 445 };
    this.player.x = this.lastTerrace.x;
    this.player.y = this.lastTerrace.y;
    this.player.vx = 0;
    this.player.vy = 0;

    if (level.platforms) {
      this.platforms = level.platforms.map((p) => ({ ...p }));
    } else {
      for (let i = 1; i < this.platforms.length; i++) {
        this.platforms[i].x = this.platforms[i].baseX;
        this.platforms[i].solid = false;
        this.platforms[i].matchedOnce = false;
      }
    }

    if (level.knots) {
      this.knots = level.knots.map(
        (k) => new this.entities.BranchKnot(k.x, k.y, k.cycleSpeed, k.phaseOffset)
      );
    } else {
      this.knots = [
        new this.entities.BranchKnot(this.tree.nodes[1].x, this.tree.nodes[1].y + 20, 1.8, 0),
        new this.entities.BranchKnot(this.tree.nodes[3].x, this.tree.nodes[3].y + 20, 1.8, Math.PI)
      ];
    }
    this.state = "playing";
    this.input.clearAll();
  }

  resetGame() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.harmony = this.cfg.HARMONY_START;
    this.moves = 5;
    this.lives = 3;
    this.lastTerrace = { x: 120, y: 445 };
    this.tree = new this.entities.BonsaiTree(this.cfg.WIDTH * 0.5, 455);
    this.startLevel(0);
  }

  update(dt) {
    if (this.input.consume("mute")) {
      this._initAudio();
      this.muted = !this.muted;
    }

    if (this.input.consume("help")) {
      this.showHelp = !this.showHelp;
    }

    if (this.showHelp) {
      return;
    }

    if (this.input.consume("restart")) {
      this._initAudio();
      this.resetGame();
      return;
    }

    if (this.state === "menu") {
      this.tree.update(dt);
      const picked = this.input.consume("selectLevel");
      if (picked >= 1 && picked <= this.progress.unlockedLevel) {
        this._initAudio();
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.harmony = this.cfg.HARMONY_START;
        this.startLevel(picked - 1);
        return;
      }
      if (this.input.consume("start") || this.input.consume("beat")) {
        this._initAudio();
        this.resetGame();
      }
      return;
    }

    if (this.showHelp) {
      this._drawHelpScreen(ctx, W, H);
      return;
    }

    if (this.state === "paused") {
      if (this.input.consume("pause") || this.input.consume("start")) {
        this.state = "playing";
      }
      return;
    }

    if (this.state === "level_complete") {
      if (this.input.consume("start") || this.input.consume("beat")) {
        if (this.levelIndex + 1 < this.levels.length) {
          this.startLevel(this.levelIndex + 1);
        } else {
          this.state = "win";
        }
      }
      return;
    }

    if (this.state === "lose" || this.state === "win") {
      if (this.input.consume("start") || this.input.consume("beat")) {
        this.resetGame();
      }
      return;
    }

    // playing state
    if (this.input.consume("pause")) {
      this.state = "paused";
      return;
    }

    this.elapsed += dt;
    this.metronomePhase += dt * (Math.PI / this.beatInterval);
    this.tree.update(dt);

    // Cadence matching: update platform solidity, movement & move budget refunds
    const currentBpm = level.splitLanes
      ? this.activeLane === "upper"
        ? level.upperBpm
        : level.lowerBpm
      : level.bpm;
    let hasActiveMatch = false;
    for (let i = 1; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      const matches = p.bpm === currentBpm;
      if (matches) {
        hasActiveMatch = true;
        if (!p.matchedOnce) {
          p.matchedOnce = true;
          this.moves += 1; // Refund 1 move once on new exact match
          this._spawnParticles(p.x + p.w * 0.5, p.y, this.cfg.COLORS.gold, 10);
          this.floatingTexts.push(
            new this.entities.FloatingText(p.x + p.w * 0.5, p.y - 28, "+1 MOVE", this.cfg.COLORS.accent)
          );
        }
      }
      if (!this.player._overlaps(p)) {
        p.solid = matches;
      }
      if (p.solid && p.moveRange > 0) {
        const cycle = (this.elapsed * Math.PI) / (60 / p.bpm);
        p.x = p.baseX + Math.sin(cycle) * p.moveRange;
      }
    }

    if (this.moves <= 0 && !hasActiveMatch) {
      this.state = "lose";
      return;
    }

    this.player.update(dt, this.input, this.platforms, this.cfg.WIDTH);

    // Track last safe terrace position when grounded
    if (this.player.onGround) {
      this.lastTerrace.x = this.player.x;
      this.lastTerrace.y = this.player.y;
    }

    // Update branch knots & check knot/fall hazard
    let hitHazard = this.player.y > this.cfg.HEIGHT;
    for (let i = 0; i < this.knots.length; i++) {
      this.knots[i].update(this.elapsed);
      if (this.knots[i].overlaps(this.player)) {
        hitHazard = true;
      }
    }

    if (hitHazard) {
      this._playBeep(180, 0.14, "sawtooth", 0.15);
      this.lives -= 1;
      if (this.lives <= 0) {
        this.state = "lose";
        return;
      }
      this.player.x = this.lastTerrace.x;
      this.player.y = this.lastTerrace.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.floatingTexts.push(
        new this.entities.FloatingText(this.player.x, this.player.y - 20, "-1 LIFE", this.cfg.COLORS.danger)
      );
    }

    const level = this.levels[this.levelIndex];

    // Level 3 Tempo Shifts: swap platform BPMs every shiftInterval (8s)
    if (level.tempoShift && level.shiftInterval) {
      const shiftIndex = Math.floor(this.elapsed / level.shiftInterval);
      if (shiftIndex > this.lastShiftIndex) {
        this.lastShiftIndex = shiftIndex;
        for (let i = 1; i < this.platforms.length; i++) {
          const p = this.platforms[i];
          if (p.altBpm !== undefined) {
            const prev = p.bpm;
            p.bpm = p.altBpm;
            p.altBpm = prev;
          }
        }
      }
    }

    // Tab switches active lane metronome on split-lane levels
    if (level.splitLanes && this.input.consume("switchLane")) {
      this.activeLane = this.activeLane === "lower" ? "upper" : "lower";
      const laneBpm = this.activeLane === "upper" ? level.upperBpm : level.lowerBpm;
      this.beatInterval = 60 / laneBpm;
      this.floatingTexts.push(
        new this.entities.FloatingText(
          this.player.x + 14,
          this.player.y - 20,
          `${this.activeLane.toUpperCase()} (${laneBpm} BPM)`,
          this.cfg.COLORS.accent
        )
      );
    }

    // Metronome beat tick & target spawning
    while (this.elapsed >= this.nextBeatTime) {
      this.beatCount++;
      this._playTick(this.beatCount % 4 === 1);

      // Spawn a target 1 beat ahead so the player sees the ring shrink
      if (this.spawnedTargets < level.totalTargets) {
        const nodeIdx = Math.floor(Math.random() * this.tree.nodes.length);
        const node = this.tree.nodes[nodeIdx];
        const kinds = ["prune", "water", "bloom"];
        const kind = kinds[this.spawnedTargets % kinds.length];
        const targetTime = this.nextBeatTime + this.beatInterval;
        this.targets.push(
          new this.entities.BeatTarget(
            nodeIdx,
            node.x,
            node.y,
            targetTime,
            this.beatInterval,
            kind
          )
        );
        this.spawnedTargets++;
      }

      this.nextBeatTime += this.beatInterval;
    }

    // Handle player beat input
    if (this.input.consume("beat")) {
      this._handleBeatHit();
    }

    // Check for missed targets
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (!t.resolved && this.elapsed - t.targetTime > this.cfg.GOOD_WINDOW) {
        t.resolved = true;
        t.hitResult = "MISS";
        this.resolvedTargets++;
        this.combo = 0;
        this.harmony = Math.max(0, this.harmony - this.cfg.HARMONY_LOSS_MISS);
        this.floatingTexts.push(
          new this.entities.FloatingText(t.x, t.y - 20, "MISS", this.cfg.COLORS.danger)
        );
      }
    }

    // Update falling ambient leaves
    for (let i = 0; i < this.ambientLeaves.length; i++) {
      const leaf = this.ambientLeaves[i];
      leaf.y += leaf.vy * dt;
      leaf.x += Math.sin(this.elapsed * 1.5 + leaf.swayOffset) * 18 * dt;
      if (leaf.y > this.cfg.HEIGHT) {
        leaf.y = -10;
        leaf.x = Math.random() * this.cfg.WIDTH;
      }
    }

    // Update floating texts & particles
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].update(dt);
      if (this.floatingTexts[i].life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Checkpoints
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (!cp.reached && this.player._overlaps(cp)) {
        cp.reached = true;
        this.lastTerrace = { x: cp.x, y: cp.y };
        this.floatingTexts.push(
          new this.entities.FloatingText(cp.x + 10, cp.y - 16, "CHECKPOINT!", this.cfg.COLORS.accent)
        );
      }
    }

    // Check exit switches on split-lane levels
    for (let i = 0; i < this.switches.length; i++) {
      const sw = this.switches[i];
      if (!sw.pressed && this.player._overlaps(sw)) {
        sw.pressed = true;
        this.floatingTexts.push(
          new this.entities.FloatingText(sw.x, sw.y - 16, "SWITCH ON!", this.cfg.COLORS.gold)
        );
      }
    }

    // Check if player reached the zen exit gate
    const gate = { x: this.cfg.WIDTH - 173, y: 375, w: 76, h: 110 };
    const allSwitchesPressed = this.switches.length === 0 || this.switches.every((s) => s.pressed);
    if (allSwitchesPressed && this.player._overlaps(gate)) {
      this._completeLevel(this.levelIndex + 1 < this.levels.length ? "level_complete" : "win");
      return;
    }

    // Check lose / level-complete conditions
    if (this.harmony <= 0) {
      this.state = "lose";
      return;
    }

    if (this.resolvedTargets >= level.totalTargets && this.targets.every((t) => t.resolved)) {
      this._completeLevel(this.levelIndex + 1 < this.levels.length ? "level_complete" : "win");
    }
  }

  _handleBeatHit() {
    // Find earliest unresolved target within GOOD_WINDOW
    let bestTarget = null;
    let bestDiff = Infinity;

    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (t.resolved) continue;
      const diff = Math.abs(this.elapsed - t.targetTime);
      if (diff <= this.cfg.GOOD_WINDOW && diff < bestDiff) {
        bestDiff = diff;
        bestTarget = t;
      }
    }

    if (!bestTarget) {
      // Early/off-beat tap
      this.combo = 0;
      this.floatingTexts.push(
        new this.entities.FloatingText(this.cfg.WIDTH * 0.5, 160, "OFF BEAT", this.cfg.COLORS.inkMuted)
      );
      return;
    }

    bestTarget.resolved = true;
    this.resolvedTargets++;

    if (bestDiff <= this.cfg.PERFECT_WINDOW) {
      this._playBeep(520, 0.08, "sine", 0.14);
      bestTarget.hitResult = "PERFECT";
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += this.cfg.SCORE_PERFECT + this.combo * 10;
      this.harmony = Math.min(this.cfg.HARMONY_MAX, this.harmony + this.cfg.HARMONY_GAIN_PERFECT);
      this.tree.addGrowth(4);
      this.floatingTexts.push(
        new this.entities.FloatingText(bestTarget.x, bestTarget.y - 22, "PERFECT!", this.cfg.COLORS.gold)
      );
      this._spawnParticles(bestTarget.x, bestTarget.y, this.cfg.COLORS.blossom, 8);
    } else {
      bestTarget.hitResult = "GOOD";
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += this.cfg.SCORE_GOOD + this.combo * 5;
      this.harmony = Math.min(this.cfg.HARMONY_MAX, this.harmony + this.cfg.HARMONY_GAIN_GOOD);
      this.tree.addGrowth(2);
      this.floatingTexts.push(
        new this.entities.FloatingText(bestTarget.x, bestTarget.y - 22, "GOOD", this.cfg.COLORS.accent)
      );
      this._spawnParticles(bestTarget.x, bestTarget.y, this.cfg.COLORS.leafBright, 5);
    }
  }

  _spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new this.entities.Particle(x, y, color));
    }
  }

  draw() {
    const ctx = this.ctx;
    const W = this.cfg.WIDTH;
    const H = this.cfg.HEIGHT;
    const C = this.cfg.COLORS;

    // Washi paper background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, C.bgTop);
    grad.addColorStop(1, C.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle zen sun circle in background
    ctx.fillStyle = "rgba(217, 155, 38, 0.10)";
    ctx.beginPath();
    ctx.arc(W * 0.5, 250, 165, 0, Math.PI * 2);
    ctx.fill();

    // Calm bonsai terrace with solid ground and exit gate
    this._drawTerrace(ctx, W, H);

    // Draw Bonsai Tree
    this.tree.draw(ctx);

    // Draw Branch Knots
    for (let i = 0; i < this.knots.length; i++) {
      this.knots[i].draw(ctx);
    }

    // Draw checkpoints
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      ctx.save();
      ctx.fillStyle = cp.reached ? this.cfg.COLORS.accent : this.cfg.COLORS.inkMuted;
      ctx.fillRect(cp.x + 8, cp.y, 4, cp.h);
      ctx.fillStyle = cp.reached ? this.cfg.COLORS.gold : "#d9cbb8";
      ctx.beginPath();
      ctx.moveTo(cp.x + 12, cp.y + 2);
      ctx.lineTo(cp.x + 26, cp.y + 9);
      ctx.lineTo(cp.x + 12, cp.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Draw exit switches
    for (let i = 0; i < this.switches.length; i++) {
      const sw = this.switches[i];
      ctx.save();
      ctx.fillStyle = sw.pressed ? this.cfg.COLORS.gold : this.cfg.COLORS.danger;
      ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
      ctx.strokeStyle = this.cfg.COLORS.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sw.x, sw.y, sw.w, sw.h);
      ctx.restore();
    }

    // Draw Player
    this.player.draw(ctx);

    if (this.state === "menu") {
      this._drawTitleScreen(ctx, W, H);
      return;
    }

    // Draw falling ambient leaves
    ctx.save();
    ctx.fillStyle = "rgba(233, 143, 163, 0.55)";
    for (let i = 0; i < this.ambientLeaves.length; i++) {
      const leaf = this.ambientLeaves[i];
      ctx.beginPath();
      ctx.ellipse(leaf.x, leaf.y, leaf.size, leaf.size * 0.55, this.elapsed + leaf.swayOffset, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Draw active beat targets, particles, floating texts
    for (let i = 0; i < this.targets.length; i++) {
      this.targets[i].draw(ctx, this.elapsed);
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].draw(ctx);
    }
    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTexts[i].draw(ctx);
    }

    // Draw Metronome & HUD
    this._drawMetronome(ctx);
    this._drawHUD(ctx, W, H);

    if (this.showHelp) {
      this._drawHelpScreen(ctx, W, H);
      return;
    }

    if (this.state === "paused") {
      this._drawOverlay(ctx, W, H, "PAUSED", "Press P or ESC to resume • R to restart");
    } else if (this.state === "level_complete") {
      const lvl = this.levels[this.levelIndex];
      this._drawOverlay(
        ctx,
        W,
        H,
        `Level ${lvl.id} Complete!`,
        `${lvl.name} mastered. Press SPACE or Click for Level ${lvl.id + 1}.`
      );
    } else if (this.state === "lose") {
      this._drawOverlay(
        ctx,
        W,
        H,
        "Harmony Lost",
        `Final Score: ${this.score} • Press SPACE or Click to try again.`
      );
    } else if (this.state === "win") {
      this._drawOverlay(
        ctx,
        W,
        H,
        "Zen Master Achieved!",
        `All 5 Levels Complete! Score: ${this.score} • Max Combo: ${this.maxCombo}x`
      );
    }
  }

  _drawTerrace(ctx, W, H) {
    const C = this.cfg.COLORS;
    const groundY = 485;

    ctx.save();
    // Soft terrace background layers (far & near misty hills)
    ctx.fillStyle = "rgba(76, 124, 78, 0.08)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.3, groundY - 125, W * 0.65, groundY - 55);
    ctx.quadraticCurveTo(W * 0.85, groundY - 110, W, groundY - 45);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(76, 124, 78, 0.14)";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(W * 0.25, groundY - 85, W * 0.55, groundY - 30);
    ctx.quadraticCurveTo(W * 0.8, groundY - 95, W, groundY - 25);
    ctx.lineTo(W, groundY);
    ctx.closePath();
    ctx.fill();

    // Solid terrace ground
    ctx.fillStyle = "#cfc3ad";
    ctx.fillRect(0, groundY, W, H - groundY);

    // Stepping stone tempo platforms
    for (let i = 1; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      const platBeatInterval = 60 / p.bpm;
      const beatProgress = (this.elapsed % platBeatInterval) / platBeatInterval;
      const pulse = Math.max(0, 1 - beatProgress * 3.5); // Sharp pulse on each beat
      const currentDot = Math.floor(this.elapsed / platBeatInterval) % 4;

      // Platform pulse glow (only when solid)
      if (p.solid && pulse > 0) {
        ctx.fillStyle = `rgba(217, 155, 38, ${(pulse * 0.45).toFixed(2)})`;
        ctx.fillRect(p.x - 4 * pulse, p.y - 4 * pulse, p.w + 8 * pulse, p.h + 8 * pulse);
      }

      // Platform body: solid when matched, faded ghost otherwise
      const lvl = this.levels[this.levelIndex];
      const timeInShift = lvl.tempoShift && lvl.shiftInterval ? this.elapsed % lvl.shiftInterval : 0;
      const isWarning =
        lvl.tempoShift &&
        p.altBpm !== undefined &&
        lvl.shiftInterval - timeInShift <= (lvl.shiftWarning || 2);

      ctx.save();
      if (!p.solid) {
        ctx.globalAlpha = 0.32;
        ctx.setLineDash([5, 4]);
      }
      ctx.fillStyle = isWarning ? "#d99b26" : "#b5a892";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = isWarning ? C.danger : p.solid && pulse > 0.2 ? C.gold : C.inkMuted;
      ctx.lineWidth = isWarning ? 2.5 : 1.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.restore();

      // Target BPM number
      ctx.fillStyle = C.ink;
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${p.bpm} BPM`, p.x + p.w * 0.5, p.y - 16);

      // 4 beat dots
      for (let d = 0; d < 4; d++) {
        const dx = p.x + p.w * 0.5 - 21 + d * 14;
        const dy = p.y - 7;
        ctx.fillStyle = d === currentDot ? C.gold : "rgba(43, 38, 35, 0.25)";
        ctx.beginPath();
        ctx.arc(dx, dy, d === currentDot ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Terrace stone edge
    ctx.fillStyle = "#a89b84";
    ctx.fillRect(0, groundY, W, 10);

    // Subtle stone tiles on terrace
    ctx.strokeStyle = "rgba(43, 38, 35, 0.12)";
    ctx.lineWidth = 1.5;
    for (let x = 80; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 10);
      ctx.lineTo(x - 24, H);
      ctx.stroke();
    }

    // Zen garden exit gate (right side of terrace)
    const gx = W - 135;
    const gy = groundY;
    ctx.fillStyle = C.barkDark;
    // Left & right pillars
    ctx.fillRect(gx - 38, gy - 110, 12, 110);
    ctx.fillRect(gx + 26, gy - 110, 12, 110);
    // Lower crossbeam
    ctx.fillRect(gx - 48, gy - 84, 96, 9);
    // Top curved lintel
    ctx.fillStyle = C.bark;
    ctx.fillRect(gx - 56, gy - 116, 112, 12);

    ctx.restore();
  }

  _drawMetronome(ctx) {
    const mx = 110;
    const my = 150;
    const C = this.cfg.COLORS;

    ctx.save();
    // Metronome body
    ctx.fillStyle = "rgba(62, 43, 31, 0.12)";
    ctx.beginPath();
    ctx.moveTo(mx - 32, my + 70);
    ctx.lineTo(mx + 32, my + 70);
    ctx.lineTo(mx + 14, my - 55);
    ctx.lineTo(mx - 14, my - 55);
    ctx.closePath();
    ctx.fill();

    // Swinging pendulum using accumulated phase so tempo changes do not jump
    const angle = Math.sin(this.metronomePhase) * 0.48;

    ctx.translate(mx, my + 55);
    ctx.rotate(angle);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -108);
    ctx.stroke();

    // 5 weight slots: 60 (highest/slowest), 75, 90, 105, 120 (lowest/fastest)
    const currentBpm = this.levels[this.levelIndex].bpm;
    const slotYs = [-96, -80, -64, -48, -32];
    for (let i = 0; i < this.bpmSlots.length; i++) {
      const sy = slotYs[i];
      ctx.strokeStyle = C.inkMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, sy);
      ctx.lineTo(6, sy);
      ctx.stroke();

      if (this.bpmSlots[i] === currentBpm) {
        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.rect(-10, sy - 7, 20, 14);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-10, sy - 7, 20, 14);
      }
    }
    ctx.restore();
  }

  _drawHUD(ctx, W, H) {
    const C = this.cfg.COLORS;
    const lvl = this.levels[this.levelIndex];
    const totalSec = Math.floor(this.elapsed);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");

    ctx.save();
    ctx.fillStyle = C.ink;
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Level ${lvl.id}/5: ${lvl.name}`, 24, 36);

    ctx.font = "14px 'Segoe UI', sans-serif";
    ctx.fillStyle = C.inkMuted;
    ctx.fillText(
      `BPM: ${lvl.bpm} • Time: ${mins}:${secs} • Moves: ${this.moves} • Lives: ${this.lives}`,
      24,
      58
    );

    // Score & Combo
    ctx.textAlign = "right";
    ctx.fillStyle = C.ink;
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.fillText(`Score: ${this.score}`, W - 24, 36);

    ctx.font = "15px 'Segoe UI', sans-serif";
    ctx.fillStyle = this.combo >= 5 ? C.gold : C.inkMuted;
    ctx.fillText(`Combo: ${this.combo}x`, W - 24, 58);

    // Harmony Bar
    const barW = 220;
    const barH = 14;
    const barX = W * 0.5 - barW * 0.5;
    const barY = 24;

    ctx.fillStyle = "rgba(43, 38, 35, 0.15)";
    ctx.fillRect(barX, barY, barW, barH);

    const pct = Math.max(0, Math.min(1, this.harmony / this.cfg.HARMONY_MAX));
    ctx.fillStyle = pct > 0.35 ? C.accent : C.danger;
    ctx.fillRect(barX, barY, barW * pct, barH);

    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.textAlign = "center";
    ctx.fillStyle = C.ink;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.fillText(`HARMONY ${Math.round(this.harmony)}%`, W * 0.5, barY + 28);

    // Bottom hint
    ctx.fillStyle = C.inkMuted;
    ctx.font = "13px 'Segoe UI', sans-serif";
    const hintText = lvl.hint || "SPACE / Click on the beat • P: Pause • R: Restart • H: Help • M: Mute";
    ctx.fillText(`${hintText} ${this.muted ? "[MUTED]" : ""}`, W * 0.5, H - 18);
    ctx.restore();
  }

  _drawTitleScreen(ctx, W, H) {
    const C = this.cfg.COLORS;
    ctx.save();
    ctx.fillStyle = "rgba(247, 241, 227, 0.84)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = C.ink;
    ctx.font = "bold 52px 'Segoe UI', sans-serif";
    ctx.fillText("Bonsai Metronome", W * 0.5, 210);

    ctx.fillStyle = C.inkMuted;
    ctx.font = "20px 'Segoe UI', sans-serif";
    ctx.fillText("Prune, water, and bloom in harmony with the beat.", W * 0.5, 255);

    ctx.fillStyle = C.accent;
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.fillText("Press SPACE or Click to Begin", W * 0.5, 345);

    ctx.fillStyle = C.inkMuted;
    ctx.font = "15px 'Segoe UI', sans-serif";
    ctx.fillText("5 Levels • 960x600 • Press 1-5 to Select Unlocked Level", W * 0.5, 390);

    // Level select badges
    const startX = W * 0.5 - 220;
    for (let i = 0; i < this.levels.length; i++) {
      const lvl = this.levels[i];
      const unlocked = lvl.id <= this.progress.unlockedLevel;
      const bx = startX + i * 110;
      const by = 430;
      ctx.fillStyle = unlocked ? C.accent : "rgba(43, 38, 35, 0.2)";
      ctx.fillRect(bx - 42, by - 18, 84, 44);
      ctx.fillStyle = unlocked ? "#ffffff" : C.inkMuted;
      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.fillText(`L${lvl.id}${unlocked ? "" : " 🔒"}`, bx, by);
      const best = this.progress.bestScores[lvl.id] || 0;
      ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.fillText(`Best: ${best}`, bx, by + 16);
    }
    ctx.restore();
  }

  _drawHelpScreen(ctx, W, H) {
    ctx.save();
    ctx.fillStyle = "rgba(23, 28, 24, 0.86)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f7f1e3";
    ctx.font = "bold 34px 'Segoe UI', sans-serif";
    ctx.fillText("How to Play", W * 0.5, 130);

    const lines = [
      "Left / Right (or A / D) : Move",
      "Space (or W / Up) : Jump / Beat Action",
      "Up / Down or Drag : Slide Metronome Weight",
      "Tab : Switch Upper / Lower Lane",
      "R : Restart Level",
      "M : Mute / Unmute Sound",
      "H : Toggle This Help Screen"
    ];

    ctx.font = "18px 'Segoe UI', sans-serif";
    ctx.fillStyle = "#dfd6c5";
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], W * 0.5, 200 + i * 38);
    }

    ctx.fillStyle = this.cfg.COLORS.gold;
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.fillText("Press H to close", W * 0.5, 500);
    ctx.restore();
  }

  _drawOverlay(ctx, W, H, title, subtitle) {
    const C = this.cfg.COLORS;
    ctx.save();
    ctx.fillStyle = "rgba(23, 28, 24, 0.68)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f7f1e3";
    ctx.font = "bold 40px 'Segoe UI', sans-serif";
    ctx.fillText(title, W * 0.5, H * 0.5 - 20);

    ctx.fillStyle = "#dfd6c5";
    ctx.font = "18px 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, W * 0.5, H * 0.5 + 24);
    ctx.restore();
  }
};

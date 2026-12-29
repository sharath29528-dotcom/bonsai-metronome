// Game entities: BonsaiTree, BeatTarget, FloatingText, Particle
(function () {
  const C = window.BonsaiConfig.COLORS;

  class BonsaiTree {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.growth = 0; // 0..100+
      this.swayTime = 0;

      // Branch tip positions where targets and foliage appear
      this.nodes = [
        { x: x - 115, y: y - 165, radius: 34 },
        { x: x - 55, y: y - 225, radius: 38 },
        { x: x + 15, y: y - 245, radius: 40 },
        { x: x + 95, y: y - 195, radius: 36 },
        { x: x + 135, y: y - 135, radius: 30 }
      ];
    }

    addGrowth(amount) {
      this.growth = Math.min(100, this.growth + amount);
    }

    update(dt) {
      this.swayTime += dt;
    }

    draw(ctx) {
      const sway = Math.sin(this.swayTime * 1.4) * 3;

      ctx.save();
      // Shadow under pot
      ctx.fillStyle = "rgba(43, 38, 35, 0.14)";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 42, 130, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bonsai Pot
      ctx.fillStyle = C.pot;
      ctx.beginPath();
      ctx.moveTo(this.x - 105, this.y);
      ctx.lineTo(this.x + 105, this.y);
      ctx.lineTo(this.x + 85, this.y + 40);
      ctx.lineTo(this.x - 85, this.y + 40);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = C.potRim;
      ctx.fillRect(this.x - 112, this.y - 10, 224, 14);

      // Soil
      ctx.fillStyle = "#3a2e25";
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 10, 98, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk & Main Branches
      ctx.strokeStyle = C.bark;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Main trunk
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(this.x - 10, this.y - 10);
      ctx.quadraticCurveTo(this.x - 35, this.y - 80, this.x - 5 + sway * 0.4, this.y - 140);
      ctx.quadraticCurveTo(this.x + 20, this.y - 190, this.x + 10 + sway, this.y - 235);
      ctx.stroke();

      // Left branch
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(this.x - 12, this.y - 115);
      ctx.quadraticCurveTo(this.x - 70, this.y - 135, this.x - 115 + sway, this.y - 165);
      ctx.stroke();

      // Upper-left branch
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(this.x - 2, this.y - 165);
      ctx.quadraticCurveTo(this.x - 35, this.y - 195, this.x - 55 + sway, this.y - 225);
      ctx.stroke();

      // Right branch
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(this.x + 8, this.y - 145);
      ctx.quadraticCurveTo(this.x + 60, this.y - 160, this.x + 95 + sway, this.y - 195);
      ctx.stroke();

      // Far-right lower branch
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(this.x + 55, this.y - 162);
      ctx.quadraticCurveTo(this.x + 100, this.y - 155, this.x + 135 + sway, this.y - 135);
      ctx.stroke();

      // Foliage pads
      const leafScale = 0.65 + (this.growth / 100) * 0.5;
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        const nx = n.x + sway;
        const ny = n.y;
        const r = n.radius * leafScale;

        ctx.fillStyle = C.leafHealthy;
        ctx.beginPath();
        ctx.ellipse(nx, ny, r * 1.25, r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.leafBright;
        ctx.beginPath();
        ctx.ellipse(nx - r * 0.2, ny - r * 0.2, r * 0.8, r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Blossoms appear as growth increases
        if (this.growth >= 25 + i * 12) {
          ctx.fillStyle = C.blossom;
          ctx.beginPath();
          ctx.arc(nx + r * 0.35, ny - r * 0.25, 6, 0, Math.PI * 2);
          ctx.arc(nx - r * 0.4, ny + r * 0.1, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  class BeatTarget {
    constructor(nodeIndex, x, y, targetTime, leadTime, kind) {
      this.nodeIndex = nodeIndex;
      this.x = x;
      this.y = y;
      this.targetTime = targetTime;
      this.leadTime = leadTime;
      this.kind = kind || "prune"; // "prune" | "water" | "bloom"
      this.resolved = false;
      this.hitResult = null;
    }

    draw(ctx, currentTime) {
      if (this.resolved) return;

      const timeLeft = this.targetTime - currentTime;
      const progress = 1 - Math.max(0, Math.min(1, timeLeft / this.leadTime));
      const outerRadius = 46 - progress * 26;

      ctx.save();
      // Target center
      let color = C.gold;
      if (this.kind === "prune") color = C.danger;
      else if (this.kind === "water") color = "#4d8ec4";
      else if (this.kind === "bloom") color = C.blossom;

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 14, 0, Math.PI * 2);
      ctx.fill();

      // Inner white dot
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Shrinking beat ring
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(14, outerRadius), 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  class FloatingText {
    constructor(x, y, text, color) {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.life = 0.75;
      this.maxLife = 0.75;
    }

    update(dt) {
      this.y -= 36 * dt;
      this.life -= dt;
    }

    draw(ctx) {
      if (this.life <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
      ctx.font = "bold 20px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = this.color;
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

  class Particle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 90;
      this.vy = -40 - Math.random() * 60;
      this.size = 3 + Math.random() * 4;
      this.color = color;
      this.life = 0.8 + Math.random() * 0.4;
      this.maxLife = this.life;
    }

    update(dt) {
      this.vy += 140 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;
    }

    draw(ctx) {
      if (this.life <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 28;
      this.h = 40;
      this.vx = 0;
      this.vy = 0;
      this.speed = 240;
      this.jumpForce = -480;
      this.gravity = 1200;
      this.onGround = false;
      this.facing = 1;
    }

    update(dt, input, platforms, boundsWidth) {
      // Horizontal running
      let move = 0;
      if (input.keys.left) move -= 1;
      if (input.keys.right) move += 1;
      this.vx = move * this.speed;
      if (move !== 0) this.facing = move;

      // Jumping
      if (input.consume("jump") && this.onGround) {
        this.vy = this.jumpForce;
        this.onGround = false;
      }

      // Gravity
      this.vy += this.gravity * dt;

      // Resolve X first
      this.x += this.vx * dt;
      if (this.x < 0) this.x = 0;
      if (this.x + this.w > boundsWidth) this.x = boundsWidth - this.w;

      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.solid === false) continue;
        if (this._overlaps(p)) {
          if (this.vx > 0) {
            this.x = p.x - this.w;
          } else if (this.vx < 0) {
            this.x = p.x + p.w;
          }
        }
      }

      // Resolve Y second
      this.y += this.vy * dt;
      this.onGround = false;
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.solid === false) continue;
        if (this._overlaps(p)) {
          if (this.vy > 0) {
            this.y = p.y - this.h;
            this.vy = 0;
            this.onGround = true;
          } else if (this.vy < 0) {
            this.y = p.y + p.h;
            this.vy = 0;
          }
        }
      }
    }

    _overlaps(p) {
      return (
        this.x < p.x + p.w &&
        this.x + this.w > p.x &&
        this.y < p.y + p.h &&
        this.y + this.h > p.y
      );
    }

    draw(ctx) {
      ctx.save();
      // Gardener robe
      ctx.fillStyle = C.accent;
      ctx.fillRect(this.x + 4, this.y + 14, this.w - 8, this.h - 14);
      // Head
      ctx.fillStyle = "#f2d6b3";
      ctx.beginPath();
      ctx.arc(this.x + this.w * 0.5, this.y + 10, 9, 0, Math.PI * 2);
      ctx.fill();
      // Straw hat
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.ellipse(this.x + this.w * 0.5, this.y + 4, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class BranchKnot {
    constructor(x, y, cycleSpeed, phaseOffset) {
      this.x = x;
      this.y = y;
      this.cycleSpeed = cycleSpeed || 1.6;
      this.phaseOffset = phaseOffset || 0;
      this.radius = 8;
    }

    update(elapsed) {
      const wave = (Math.sin(elapsed * this.cycleSpeed + this.phaseOffset) + 1) * 0.5;
      this.radius = 6 + wave * 10; // Grows from 6 to 16 on a visible cycle
    }

    overlaps(player) {
      const closestX = Math.max(player.x, Math.min(this.x, player.x + player.w));
      const closestY = Math.max(player.y, Math.min(this.y, player.y + player.h));
      const dx = this.x - closestX;
      const dy = this.y - closestY;
      return dx * dx + dy * dy < this.radius * this.radius;
    }

    draw(ctx) {
      ctx.save();
      // Visible growth cycle ring
      ctx.strokeStyle = "rgba(196, 77, 77, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 18, 0, Math.PI * 2);
      ctx.stroke();

      // Knot core
      ctx.fillStyle = C.barkDark;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = C.danger;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  window.BonsaiEntities = {
    BonsaiTree,
    BeatTarget,
    FloatingText,
    Particle,
    Player,
    BranchKnot
  };
})();

// Neon Kick — Street Soccer: the ball.
// A street ball with honest physics: it rolls with friction, bounces off
// the walls and the goal posts, and only the goal mouth lets it through.

class Ball {
  constructor() {
    this.x = CONFIG.pitchWidth / 2;
    this.y = CONFIG.pitchHeight / 2;
    this.vx = 0;
    this.vy = 0;
    this.radius = CONFIG.ballRadius;
    this.spin = 0;
    this.lastTouch = null;
    this.bounceFlash = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.lastTouch = null;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // A loose ball is one nobody has touched lately and barely moving:
  // the AI treats it as a race, not a duel.
  isLoose() {
    return this.speed() < 60;
  }

  kick(angle, power, toucher) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.spin = (Math.random() - 0.5) * 10;
    this.lastTouch = toucher;
    SoundFX.kick(Math.min(1, power / CONFIG.shotSpeed));
  }

  // The player dribbling the ball nudges it along at their own pace.
  dribbleToward(px, py, pvx, pvy) {
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pull = 6;
    this.vx += (dx / dist) * pull + pvx * 0.22;
    this.vy += (dy / dist) * pull + pvy * 0.22;
  }

  update(dt) {
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;
    const mouth = CONFIG.goalMouth;
    const depth = CONFIG.goalDepth;
    const r = this.radius;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Rolling friction: a hard shot still travels, a tap dies quickly.
    const f = Math.exp(-CONFIG.ballFriction * dt);
    this.vx *= f;
    this.vy *= f;
    if (this.speed() < 4) {
      this.vx = 0;
      this.vy = 0;
    }
    this.spin *= Math.exp(-0.8 * dt);
    if (this.bounceFlash > 0) this.bounceFlash -= dt;

    const inMouth = this.y > H / 2 - mouth / 2 && this.y < H / 2 + mouth / 2;

    // Left and right walls, with the goal mouth open on each side.
    if (this.x - r < 0) {
      if (inMouth && this.x < -depth) {
        // Inside the left net: let the match code spot the goal.
      } else if (inMouth && this.x - r < 0 && this.x > -depth) {
        // Rolling inside the mouth: keep going, the net catches it.
      } else {
        this.x = r;
        this.vx = Math.abs(this.vx) * 0.72;
        this.bounceFlash = 0.15;
        SoundFX.click();
      }
    }
    if (this.x + r > W) {
      if (inMouth && this.x > W + depth) {
        // Inside the right net.
      } else if (inMouth && this.x + r > W && this.x < W + depth) {
        // Rolling inside the mouth.
      } else {
        this.x = W - r;
        this.vx = -Math.abs(this.vx) * 0.72;
        this.bounceFlash = 0.15;
        SoundFX.click();
      }
    }
    // Top and bottom walls always bounce: street soccer has no outs.
    if (this.y - r < 0) {
      this.y = r;
      this.vy = Math.abs(this.vy) * 0.72;
      this.bounceFlash = 0.15;
    }
    if (this.y + r > H) {
      this.y = H - r;
      this.vy = -Math.abs(this.vy) * 0.72;
      this.bounceFlash = 0.15;
    }
    // The goal posts are hard: a shot off the woodwork stays in play.
    for (const py of [H / 2 - mouth / 2, H / 2 + mouth / 2]) {
      for (const px of [0, W]) {
        const dx = this.x - px;
        const dy = this.y - py;
        const d = Math.hypot(dx, dy);
        if (d < r + 5 && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const dot = this.vx * nx + this.vy * ny;
          if (dot < 0) {
            this.vx -= 2 * dot * nx;
            this.vy -= 2 * dot * ny;
            this.vx *= 0.8;
            this.vy *= 0.8;
            this.bounceFlash = 0.2;
            SoundFX.click();
          }
          this.x = px + nx * (r + 5);
          this.y = py + ny * (r + 5);
        }
      }
    }
  }

  // True once the ball is fully past a goal line inside the mouth.
  crossedLeftLine() {
    return this.x < -CONFIG.goalDepth + 4;
  }

  crossedRightLine() {
    return this.x > CONFIG.pitchWidth + CONFIG.goalDepth - 4;
  }

  draw(ctx) {
    // Drop shadow so the ball reads against the striped grass.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x + 3, this.y + 5, this.radius * 0.95, this.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Classic panelled ball: white with black patches that spin.
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spin * 0.4);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * this.radius * 0.72, Math.sin(a) * this.radius * 0.72, this.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // A flash ring when the ball smacks a wall or a post.
    if (this.bounceFlash > 0) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${this.bounceFlash * 4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

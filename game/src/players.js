// Neon Kick — Street Soccer: the players.
// One class covers both teams. The human drives the Ember Fox closest
// to the ball; everyone else is run by small, readable AI: defenders
// hold shape, midfielders link play, forwards hunt space, and the
// keeper guards the line and dives at shots.

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

class Player {
  constructor(team, spot, index) {
    this.team = team;
    this.role = spot.role;
    this.number = index + 1;
    // Home spot, in pitch coordinates, from the formation table.
    const dir = team.attackDirection;
    this.homeX = team.attackDirection === 1
      ? spot.x * CONFIG.pitchWidth
      : CONFIG.pitchWidth - spot.x * CONFIG.pitchWidth;
    this.homeY = spot.y * CONFIG.pitchHeight;
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.radius = CONFIG.playerRadius;
    // Sprinting drains stamina; a tired player runs at walking pace.
    this.stamina = 100;
    this.tired = false;
    this.controlled = false;
    this.tackleTimer = 0;
    this.kickTimer = 0;
    this.facing = dir > 0 ? 0 : Math.PI;
    this.runCycle = Math.random() * Math.PI * 2;
    this.name = this.pickName(index);
  }

  // Street nicknames, one per shirt number, so the scoreboard and the
  // goal banner can name the scorer.
  pickName(index) {
    const names = {
      ember: ['Raka', 'Bimo', 'Dimas', 'Fajar', 'Yoga'],
      azure: ['Kaito', 'Ren', 'Sora', 'Hana', 'Yuki'],
    };
    return names[this.team.id][index] || 'Player';
  }

  baseSpeed() {
    if (this.role === 'GK') return 150;
    if (this.role === 'FW') return 185;
    if (this.role === 'MF') return 175;
    return 165;
  }

  speedNow(sprinting) {
    let s = this.baseSpeed();
    if (sprinting && this.stamina > 0 && !this.tired) s *= CONFIG.sprintMultiplier;
    if (this.tired) s *= 0.62;
    return s;
  }

  resetToHome() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.stamina = 100;
    this.tired = false;
  }

  // Move toward a target point at a given fraction of top speed.
  steerToward(tx, ty, speedFrac, dt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
      return;
    }
    const sp = this.baseSpeed() * speedFrac;
    this.vx = (dx / d) * sp;
    this.vy = (dy / d) * sp;
    this.facing = Math.atan2(dy, dx);
  }

  // The human-controlled player: WASD moves, Shift sprints.
  updateControlled(dt) {
    const mv = Input.moveVector();
    const sprinting = Input.sprinting() && (mv.x !== 0 || mv.y !== 0);
    const sp = this.speedNow(sprinting);
    this.vx = mv.x * sp;
    this.vy = mv.y * sp;
    if (mv.x !== 0 || mv.y !== 0) {
      this.facing = Math.atan2(mv.y, mv.x);
      this.runCycle += dt * 11;
    }
    this.spendStamina(sprinting, dt);
  }

  // AI: chase the ball, support the carrier, or hold formation.
  updateAI(ball, mates, foes, dt) {
    const ballDist = distance(this.x, this.y, ball.x, ball.y);
    const myGoalX = this.team.attackDirection === 1 ? 0 : CONFIG.pitchWidth;
    const theirGoalX = this.team.attackDirection === 1 ? CONFIG.pitchWidth : 0;
    const goalY = CONFIG.pitchHeight / 2;

    if (this.role === 'GK') {
      this.updateGoalkeeper(ball, myGoalX, dt);
    } else if (this.isClosestToBall(mates, ball)) {
      // Closest outfield player presses the ball.
      const chase = ball.speed() > 240 ? 0.92 : 1.0;
      this.steerToward(ball.x, ball.y, chase, dt);
    } else if (this.hasBall(ball)) {
      this.carryBall(ball, theirGoalX, goalY, foes, dt);
    } else {
      this.holdShape(ball, myGoalX, dt);
    }
    // A defender who gets within range nicks the ball off the carrier.
    if (this.tackleTimer > 0) this.tackleTimer -= dt;
    // AI players bob as they run so they read as moving, not sliding.
    if (Math.hypot(this.vx, this.vy) > 30) this.runCycle += dt * 9;
    if (ballDist < CONFIG.tackleRange && this.tackleTimer <= 0 && ball.lastTouch && ball.lastTouch.team !== this.team) {
      const angle = angleTo(this.x, this.y, theirGoalX, goalY + (Math.random() - 0.5) * 120);
      ball.kick(angle, CONFIG.passSpeed * 0.7, this);
      this.tackleTimer = CONFIG.tackleCooldownSeconds;
    }
    this.spendStamina(false, dt);
  }

  updateGoalkeeper(ball, myGoalX, dt) {
    const goalY = CONFIG.pitchHeight / 2;
    // Stand a step off the line, shuffling with the ball's height.
    const standX = myGoalX + (myGoalX === 0 ? 26 : -26);
    const standY = clamp(goalY + (ball.y - goalY) * 0.42, goalY - 62, goalY + 62);
    const ballComing = ball.speed() > 300 &&
      ((myGoalX === 0 && ball.vx < 0) || (myGoalX !== 0 && ball.vx > 0));
    const ballNear = distance(this.x, this.y, ball.x, ball.y) < 190;
    if (ballComing && ballNear) {
      // Dive at the shot: full speed toward where it is going.
      this.steerToward(ball.x, ball.y, 1.35, dt);
    } else if (distance(this.x, this.y, ball.x, ball.y) < 90) {
      // A loose ball at the keeper's feet is smothered upfield.
      const angle = angleTo(this.x, this.y, CONFIG.pitchWidth - myGoalX, goalY);
      ball.kick(angle, CONFIG.passSpeed, this);
      this.steerToward(standX, standY, 0.6, dt);
    } else {
      this.steerToward(standX, standY, 0.75, dt);
    }
  }

  // With the ball at their feet, the AI dribbles upfield and shoots
  // when the goal is close, or passes when a mate is better placed.
  carryBall(ball, theirGoalX, goalY, foes, dt) {
    const goalDist = distance(this.x, this.y, theirGoalX, goalY);
    const nearestFoe = Math.min(...foes.map((f) => distance(this.x, this.y, f.x, f.y)));
    if (goalDist < 260 && nearestFoe > 46) {
      const aim = goalY + (Math.random() - 0.5) * 90;
      ball.kick(angleTo(this.x, this.y, theirGoalX, aim), CONFIG.shotSpeed, this);
      this.kickTimer = 0.4;
      return;
    }
    if (nearestFoe < 34 && Math.random() < 0.02) {
      this.passToMate(ball);
      return;
    }
    // Dribble toward the goal, veering away from the nearest defender.
    let tx = theirGoalX;
    let ty = goalY + (this.y - goalY) * 0.4;
    const foe = foes.reduce((a, b) => (distance(this.x, this.y, a.x, a.y) < distance(this.x, this.y, b.x, b.y) ? a : b));
    if (distance(this.x, this.y, foe.x, foe.y) < 90) {
      ty += this.y < foe.y ? -70 : 70;
    }
    this.steerToward(tx, ty, 0.85, dt);
  }

  // Drift back toward the formation slot, biased toward the ball's side.
  holdShape(ball, myGoalX, dt) {
    const bias = (ball.x - CONFIG.pitchWidth / 2) * 0.22 * this.team.attackDirection;
    const tx = clamp(this.homeX + bias, 40, CONFIG.pitchWidth - 40);
    const ty = clamp(this.homeY + (ball.y - CONFIG.pitchHeight / 2) * 0.3, 40, CONFIG.pitchHeight - 40);
    const frac = this.role === 'FW' ? 0.8 : 0.6;
    this.steerToward(tx, ty, frac, dt);
  }

  passToMate(ball) {
    const mates = this.matesRef || [];
    let best = null;
    let bestScore = -1;
    for (const m of mates) {
      if (m === this) continue;
      const forward = (m.x - this.x) * this.team.attackDirection;
      const score = forward * 1.4 - distance(this.x, this.y, m.x, m.y) * 0.4 + Math.random() * 40;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (best) {
      ball.kick(angleTo(this.x, this.y, best.x, best.y), CONFIG.passSpeed, this);
      this.kickTimer = 0.4;
    }
  }

  isClosestToBall(mates, ball) {
    let best = Infinity;
    let me = Infinity;
    for (const m of mates) {
      if (m.role === 'GK') continue;
      const d = distance(m.x, m.y, ball.x, ball.y);
      if (m === this) me = d;
      else if (d < best) best = d;
    }
    return me <= best;
  }

  hasBall(ball) {
    return ball.lastTouch === this && distance(this.x, this.y, ball.x, ball.y) < 26;
  }

  spendStamina(sprinting, dt) {
    if (sprinting) {
      this.stamina -= CONFIG.sprintDrainPerSecond * dt;
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.tired = true;
      }
    } else {
      this.stamina += CONFIG.staminaRegenPerSecond * dt;
      if (this.stamina >= 45) this.tired = false;
      if (this.stamina > 100) this.stamina = 100;
    }
  }

  integrate(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Players stay inside the pitch (keepers may step into the goal).
    const m = this.radius;
    this.x = clamp(this.x, m, CONFIG.pitchWidth - m);
    this.y = clamp(this.y, m, CONFIG.pitchHeight - m);
    if (this.kickTimer > 0) this.kickTimer -= dt;
  }

  // Two players never overlap: push them apart gently.
  separate(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const d = Math.hypot(dx, dy);
    const min = this.radius + other.radius - 4;
    if (d > 0.01 && d < min) {
      const push = (min - d) / 2;
      const nx = dx / d;
      const ny = dy / d;
      this.x += nx * push;
      this.y += ny * push;
      other.x -= nx * push;
      other.y -= ny * push;
    }
  }

  draw(ctx) {
    const bob = Math.abs(Math.sin(this.runCycle)) * 2;
    const moving = Math.hypot(this.vx, this.vy) > 30;

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.8, this.radius * 0.9, this.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body: kit-coloured circle with a trim ring and shirt number.
    ctx.save();
    ctx.translate(this.x, this.y - (moving ? bob : 0));
    ctx.fillStyle = this.team.kit;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.team.kitTrim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Head.
    ctx.fillStyle = this.team.skin;
    ctx.beginPath();
    ctx.arc(0, -this.radius * 0.28, this.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();
    // Hair cap, facing the run direction.
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(Math.cos(this.facing) * 2, -this.radius * 0.28 - 2, this.radius * 0.5, Math.PI, Math.PI * 2);
    ctx.fill();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), 0, this.radius * 0.52);
    ctx.restore();

    // A ring marks the human-controlled player; a stamina bar sits
    // above them so sprinting is a visible choice.
    if (this.controlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      const w = 34;
      const h = 4;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 14, w, h);
      ctx.fillStyle = this.tired ? '#ff5d5d' : '#7ee787';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 14, w * (this.stamina / 100), h);
    }
  }
}

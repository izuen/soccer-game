// Neon Kick — Street Soccer: the pitch and the stands.
// The whole look is drawn here: striped night grass, chalk lines, two
// neon goals, and a crowd of dots that leaps whenever a goal goes in.

const Pitch = {
  // The crowd is seeded once so the stands look the same every frame.
  crowd: [],
  confetti: [],

  initCrowd() {
    if (this.crowd.length) return;
    let seed = 20261207;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let i = 0; i < 260; i++) {
      const top = i < 130;
      this.crowd.push({
        x: 30 + rand() * (CONFIG.pitchWidth - 60),
        y: top ? 8 + rand() * 26 : CONFIG.pitchHeight - 34 + rand() * 26,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
        phase: rand() * Math.PI * 2,
        size: 3 + rand() * 3.5,
      });
    }
  },

  // A burst of coloured paper for a goal celebration.
  launchConfetti(x, y) {
    for (let i = 0; i < 140; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 260;
      this.confetti.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        color: CROWD_COLORS[Math.floor(Math.random() * CROWD_COLORS.length)],
        size: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        life: 1.6 + Math.random() * 0.8,
      });
    }
  },

  updateConfetti(dt) {
    for (const c of this.confetti) {
      c.vy += 420 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0 && c.y < CONFIG.pitchHeight + 20);
  },

  draw(ctx, excitement, time) {
    this.initCrowd();
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;

    // Night grass: alternating mowing stripes.
    const stripeW = W / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1d7a37' : '#227f3c';
      ctx.fillRect(i * stripeW, 0, stripeW, H);
    }

    // Chalk lines: boundary, halfway line, centre circle and spot.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.beginPath();
    ctx.moveTo(W / 2, 4);
    ctx.lineTo(W / 2, H - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes and six-yard boxes on both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 4 : W - 4;
      const dir = side === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.rect(x0, H / 2 - 130, 130 * dir, 260);
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(x0, H / 2 - 70, 56 * dir, 140);
      ctx.stroke();
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(x0 + 92 * dir, H / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      for (const cy of [4, H - 4]) {
        ctx.beginPath();
        ctx.arc(x0, cy, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    this.drawGoal(ctx, 0, H / 2, -1);
    this.drawGoal(ctx, W, H / 2, 1);
    this.drawCrowd(ctx, excitement, time);
    // Floodlight glow in the corners, so the night pitch feels lit.
    for (const [gx, gy] of [[0, 0], [W, 0], [0, H], [W, H]]) {
      const glow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 260);
      glow.addColorStop(0, 'rgba(255, 244, 200, 0.14)');
      glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(Math.min(gx, gx - 260), Math.min(gy, gy - 260), 260, 260);
    }
  },

  drawGoal(ctx, x, cy, dir) {
    const mouth = CONFIG.goalMouth;
    const depth = CONFIG.goalDepth;
    // Net: a translucent box behind the line so a scored ball is seen.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(Math.min(x, x + depth * dir), cy - mouth / 2, depth, mouth);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const ny = cy - mouth / 2 + (mouth / 4) * i;
      ctx.beginPath();
      ctx.moveTo(x, ny);
      ctx.lineTo(x + depth * dir, ny);
      ctx.stroke();
    }
    // Neon posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, cy - mouth / 2);
    ctx.lineTo(x + depth * dir, cy - mouth / 2);
    ctx.lineTo(x + depth * dir, cy + mouth / 2);
    ctx.lineTo(x, cy + mouth / 2);
    ctx.stroke();
    // Glow dots on the posts.
    ctx.fillStyle = '#ffd23f';
    for (const py of [cy - mouth / 2, cy + mouth / 2]) {
      ctx.beginPath();
      ctx.arc(x, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawCrowd(ctx, excitement, time) {
    for (const fan of this.crowd) {
      const jump = excitement * Math.abs(Math.sin(time * 9 + fan.phase)) * 10;
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - jump, fan.size, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
};

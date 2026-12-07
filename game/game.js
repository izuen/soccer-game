// Neon Kick — Street Soccer: bootstrap and main loop.
// Scales the 1000x620 pitch onto the canvas, runs the match at a fixed
// step, and honours ?scene= for screenshots: menu, play, goal or end.
// A scene is just a saved moment of the real game, never a mock-up.

const GameView = {
  canvas: null,
  ctx: null,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  match: null,

  // Convert a click in canvas pixels back to pitch coordinates.
  toPitch(cx, cy) {
    return {
      x: (cx - this.offsetX) / this.scale,
      y: (cy - this.offsetY) / this.scale,
    };
  },

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.scale = Math.min(this.canvas.width / CONFIG.pitchWidth, this.canvas.height / CONFIG.pitchHeight);
    this.offsetX = (this.canvas.width - CONFIG.pitchWidth * this.scale) / 2;
    this.offsetY = (this.canvas.height - CONFIG.pitchHeight * this.scale) / 2;
  },

  // Place the match in a photogenic moment for a screenshot scene.
  applyScene(name) {
    const m = this.match;
    if (name === 'play') {
      m.startMatch();
      m.clock = 72;
      m.score = { ember: 1, azure: 0 };
      // Midfield tussle: the ball loose, both teams converging on it.
      m.ball.reset(CONFIG.pitchWidth / 2 + 60, CONFIG.pitchHeight / 2 - 40);
      m.ball.vx = -90;
      m.ball.vy = 60;
      const fw = m.players.find((p) => p.team === TEAMS.ember && p.role === 'FW');
      fw.x = CONFIG.pitchWidth / 2 + 30;
      fw.y = CONFIG.pitchHeight / 2 - 60;
      const foe = m.players.find((p) => p.team === TEAMS.azure && p.role === 'DF');
      foe.x = CONFIG.pitchWidth / 2 + 110;
      foe.y = CONFIG.pitchHeight / 2 + 10;
    } else if (name === 'goal') {
      m.startMatch();
      m.clock = 55;
      m.score = { ember: 2, azure: 1 };
      m.ball.reset(CONFIG.pitchWidth + CONFIG.goalDepth - 12, CONFIG.pitchHeight / 2 + 8);
      m.ball.lastTouch = m.players.find((p) => p.team === TEAMS.ember && p.role === 'FW');
      m.scorer = m.ball.lastTouch;
      m.lastGoalText = `${m.scorer.name} scores for the Ember Foxes!`;
      m.state = 'goal';
      m.stateTimer = CONFIG.goalCelebrationSeconds;
      m.excitement = 1;
      Pitch.launchConfetti(CONFIG.pitchWidth - 80, CONFIG.pitchHeight / 2);
    } else if (name === 'end') {
      m.startMatch();
      m.clock = 0;
      m.score = { ember: 3, azure: 2 };
      m.state = 'fulltime';
    }
    // 'menu' (and anything else) leaves the match on its title screen.
  },

  start() {
    this.canvas = document.getElementById('pitch');
    this.ctx = this.canvas.getContext('2d');
    this.match = new Match();
    Input.attach(this.canvas);
    this.resize();
    window.addEventListener('resize', () => this.resize());

    const scene = new URLSearchParams(window.location.search).get('scene');
    if (scene) this.applyScene(scene);

    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // M mutes every sound effect at once.
      if (Input.keys.KeyM) {
        Input.keys.KeyM = false;
        SoundFX.toggleMute();
      }

      // Menu and full-time keys are handled here so the match object
      // never has to know about the keyboard.
      if (this.match.state === 'menu' && (Input.startPressed() || Input.takeClick())) {
        SoundFX.unlock();
        this.match.startMatch();
      } else if (this.match.state === 'fulltime' && (Input.restartPressed() || Input.takeClick())) {
        this.match.startMatch();
      } else if (this.match.state === 'menu') {
        Input.takeClick();
      }

      this.match.update(dt);

      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0a0f1e';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);
      Renderer.draw(ctx, this.match);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
};

window.addEventListener('DOMContentLoaded', () => GameView.start());

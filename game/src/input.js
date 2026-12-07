// Neon Kick — Street Soccer: keyboard and mouse input.
// Movement is WASD or the arrow keys. Space shoots, X or a mouse click
// passes, Shift sprints (and drains stamina), Enter starts, R restarts.

const Input = {
  keys: {},
  // The last mouse click in canvas pixels, consumed by the game loop.
  click: null,
  // The mouse position in canvas pixels, for aiming passes.
  mouse: { x: 0, y: 0 },
  // Set on the first key or click so the menu can hand over to play.
  interacted: false,

  attach(canvas) {
    window.addEventListener('keydown', (e) => {
      this.interacted = true;
      this.keys[e.code] = true;
      // Keep the page from scrolling while the arrows drive the player.
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.interacted = true;
      SoundFX.unlock();
      const rect = canvas.getBoundingClientRect();
      this.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // Movement vector from WASD / arrows, normalised to length 1.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyW || this.keys.ArrowUp) y -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  },

  sprinting() {
    return !!(this.keys.ShiftLeft || this.keys.ShiftRight);
  },

  // True once per physical press of the shoot key.
  shootPressed() {
    if (this.keys.Space) {
      this.keys.Space = false;
      return true;
    }
    return false;
  },

  // True once per physical press of a pass key (X or C).
  passPressed() {
    if (this.keys.KeyX || this.keys.KeyC) {
      this.keys.KeyX = false;
      this.keys.KeyC = false;
      return true;
    }
    return false;
  },

  startPressed() {
    if (this.keys.Enter || this.keys.Space) {
      this.keys.Enter = false;
      this.keys.Space = false;
      return true;
    }
    return false;
  },

  restartPressed() {
    if (this.keys.KeyR) {
      this.keys.KeyR = false;
      return true;
    }
    return false;
  },

  // Take the stored click (if any) and clear it, so one click = one pass.
  takeClick() {
    const c = this.click;
    this.click = null;
    return c;
  },
};

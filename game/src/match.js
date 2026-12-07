// Neon Kick — Street Soccer: the match.
// Owns the state machine (menu, playing, goal, full time), the clock,
// the score, kick-offs, and which Ember Fox the human is driving.
// The human always controls the Ember Fox closest to the ball.

class Match {
  constructor() {
    this.state = 'menu'; // menu | playing | goal | fulltime
    this.clock = CONFIG.matchSeconds;
    this.score = { ember: 0, azure: 0 };
    this.scorer = null;
    this.stateTimer = 0;
    this.excitement = 0;
    this.time = 0;
    this.kickoffTeam = 'ember';
    this.ball = new Ball();
    this.players = [];
    this.controlled = null;
    this.lastGoalText = '';
    this.buildTeams();
  }

  buildTeams() {
    this.players = [];
    for (const teamKey of ['ember', 'azure']) {
      const team = TEAMS[teamKey];
      FORMATION.forEach((spot, i) => {
        this.players.push(new Player(team, spot, i));
      });
    }
    for (const p of this.players) {
      p.matesRef = this.players.filter((q) => q.team === p.team);
    }
    this.controlled = this.players.find((p) => p.team === TEAMS.ember && p.role === 'FW');
    this.controlled.controlled = true;
  }

  // A fresh kick-off: everyone home, ball on the spot, one team to play.
  kickoff() {
    for (const p of this.players) p.resetToHome();
    this.ball.reset(CONFIG.pitchWidth / 2, CONFIG.pitchHeight / 2);
    const taker = this.players.find(
      (p) => p.team === TEAMS[this.kickoffTeam] && p.role === 'FW',
    );
    this.ball.lastTouch = taker;
    // The taker taps it gently to a midfielder to get the game moving.
    const mate = this.players.find(
      (p) => p.team === TEAMS[this.kickoffTeam] && p.role === 'MF',
    );
    this.ball.vx = (mate.x - this.ball.x) * 1.4;
    this.ball.vy = (mate.y - this.ball.y) * 1.4;
    this.state = 'playing';
  }

  startMatch() {
    this.score = { ember: 0, azure: 0 };
    this.clock = CONFIG.matchSeconds;
    this.kickoffTeam = 'ember';
    this.kickoff();
    SoundFX.whistle(1);
  }

  // The human's player is whichever Ember Fox is nearest the ball.
  updateControl() {
    const ember = this.players.filter((p) => p.team === TEAMS.ember && p.role !== 'GK');
    let best = null;
    let bestD = Infinity;
    for (const p of ember) {
      const d = distance(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best && best !== this.controlled) {
      if (this.controlled) this.controlled.controlled = false;
      this.controlled = best;
      this.controlled.controlled = true;
    }
  }

  // Shoot toward the goal the Ember Foxes are attacking.
  shoot() {
    const p = this.controlled;
    if (!p || this.state !== 'playing') return;
    if (distance(p.x, p.y, this.ball.x, this.ball.y) > 34) return;
    const goalX = CONFIG.pitchWidth;
    const goalY = CONFIG.pitchHeight / 2;
    const aimY = goalY + (Math.random() - 0.5) * CONFIG.shotSpread;
    const dist = distance(p.x, p.y, goalX, goalY);
    const power = CONFIG.shotSpeed * (0.75 + Math.min(0.25, dist / 1400));
    this.ball.kick(angleTo(p.x, p.y, goalX, aimY), power, p);
    p.kickTimer = 0.35;
  }

  // Pass toward the click (mouse) or to the best-placed mate (X key).
  pass(target) {
    const p = this.controlled;
    if (!p || this.state !== 'playing') return;
    if (distance(p.x, p.y, this.ball.x, this.ball.y) > 34) return;
    if (target) {
      this.ball.kick(angleTo(p.x, p.y, target.x, target.y), CONFIG.passSpeed, p);
    } else {
      p.passToMate(this.ball);
    }
    p.kickTimer = 0.35;
  }

  goalScored(scoringTeam) {
    const other = scoringTeam === TEAMS.ember ? TEAMS.azure : TEAMS.ember;
    this.score[scoringTeam.id] += 1;
    this.scorer = this.ball.lastTouch;
    this.state = 'goal';
    this.stateTimer = CONFIG.goalCelebrationSeconds;
    this.excitement = 1;
    const name = this.scorer ? this.scorer.name : 'Striker';
    this.lastGoalText = `${name} scores for the ${scoringTeam.name}!`;
    this.lastGoalClock = this.clockText();
    Pitch.launchConfetti(
      scoringTeam.attackDirection === 1 ? CONFIG.pitchWidth - 80 : 80,
      CONFIG.pitchHeight / 2,
    );
    SoundFX.horn();
    SoundFX.cheer(CONFIG.goalCelebrationSeconds);
    SoundFX.whistle(1);
  }

  update(dt) {
    this.time += dt;
    this.excitement = Math.max(0, this.excitement - dt * 0.25);
    Pitch.updateConfetti(dt);

    if (this.state === 'menu' || this.state === 'fulltime') {
      // The pitch idles behind the overlays: the ball rests, the
      // crowd sways, nothing else moves.
      return;
    }

    if (this.state === 'goal') {
      this.ball.update(dt);
      // The scorer runs to the nearest corner to celebrate with the crowd.
      if (this.scorer) {
        const cx = this.scorer.team.attackDirection === 1 ? CONFIG.pitchWidth - 70 : 70;
        const cy = this.scorer.y < CONFIG.pitchHeight / 2 ? 70 : CONFIG.pitchHeight - 70;
        this.scorer.steerToward(cx, cy, 0.9, dt);
        this.scorer.integrate(dt);
      }
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.kickoffTeam = this.scorer && this.scorer.team === TEAMS.ember ? 'azure' : 'ember';
        this.kickoff();
      }
      return;
    }

    // Playing: the clock runs, the players run, the ball rolls.
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.state = 'fulltime';
      this.stateTimer = 0;
      SoundFX.whistle(3);
      return;
    }

    this.updateControl();

    // Human input: shoot, pass, or pass toward a click.
    if (Input.shootPressed()) this.shoot();
    if (Input.passPressed()) this.pass(null);
    const click = Input.takeClick();
    if (click) {
      const pt = GameView.toPitch(click.x, click.y);
      this.pass(pt);
    }

    for (const p of this.players) {
      if (p.controlled) p.updateControlled(dt);
      else p.updateAI(this.ball, p.matesRef, this.players.filter((q) => q.team !== p.team), dt);
      p.integrate(dt);
    }
    // Keep bodies from overlapping.
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        this.players[i].separate(this.players[j]);
      }
    }

    // A controlled player standing on the ball dribbles it along.
    const c = this.controlled;
    if (c && distance(c.x, c.y, this.ball.x, this.ball.y) < 24 && this.ball.speed() < 260) {
      this.ball.dribbleToward(c.x, c.y, c.vx, c.vy);
      this.ball.lastTouch = c;
    }
    // Any player close to a slow ball nudges it with them.
    for (const p of this.players) {
      if (p !== c && distance(p.x, p.y, this.ball.x, this.ball.y) < 22 && this.ball.speed() < 200) {
        this.ball.dribbleToward(p.x, p.y, p.vx, p.vy);
        this.ball.lastTouch = p;
      }
    }

    this.ball.update(dt);

    // A goal is a ball fully past the line inside the mouth.
    if (this.ball.crossedLeftLine()) this.goalScored(TEAMS.azure);
    else if (this.ball.crossedRightLine()) this.goalScored(TEAMS.ember);
  }

  clockText() {
    const total = Math.max(0, Math.ceil(this.clock));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  resultText() {
    if (this.score.ember > this.score.azure) return 'Ember Foxes win the night!';
    if (this.score.azure > this.score.ember) return 'Azure Sharks take it!';
    return 'A hard-fought draw under the lights.';
  }
}

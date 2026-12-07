// Neon Kick — Street Soccer: everything drawn on top of the pitch.
// The scoreboard, the clock, the GOAL! banner, the menu and the
// full-time screen all live here, drawn on the canvas so the
// screenshots show the complete game at a glance.

const Renderer = {
  // A dark pill with a thin rim, used for the scoreboard and banners.
  pill(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(8, 12, 24, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  },

  drawScoreboard(ctx, match) {
    const W = CONFIG.pitchWidth;
    const bw = 420;
    const bh = 52;
    const bx = W / 2 - bw / 2;
    const by = 14;
    this.pill(ctx, bx, by, bw, bh);

    ctx.textBaseline = 'middle';
    // Ember Foxes on the left, Azure Sharks on the right.
    ctx.fillStyle = TEAMS.ember.kit;
    ctx.beginPath();
    ctx.arc(bx + 26, by + bh / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('EMB', bx + 42, by + bh / 2 + 1);

    ctx.fillStyle = TEAMS.azure.kit;
    ctx.beginPath();
    ctx.arc(bx + bw - 26, by + bh / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillText('AZU', bx + bw - 42, by + bh / 2 + 1);

    // The score itself, big and centred.
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${match.score.ember}  —  ${match.score.azure}`, W / 2, by + bh / 2 - 7);

    // The clock, small, under the score.
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffd23f';
    const label = match.state === 'fulltime' ? 'FULL TIME' : match.clockText();
    ctx.fillText(label, W / 2, by + bh / 2 + 16);
  },

  drawControlsHint(ctx) {
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(
      'WASD / Arrows — move    SPACE — shoot    X / Click — pass    SHIFT — sprint    R — restart',
      W / 2,
      H - 12,
    );
  },

  drawGoalBanner(ctx, match) {
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;
    const pulse = 1 + Math.sin(match.time * 8) * 0.04;
    ctx.save();
    ctx.translate(W / 2, H / 2 - 60);
    ctx.scale(pulse, pulse);
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(8, 12, 24, 0.9)';
    ctx.strokeText('GOAL!', 0, 0);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('GOAL!', 0, 0);
    ctx.restore();
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(8, 12, 24, 0.9)';
    ctx.strokeText(match.lastGoalText, W / 2, H / 2 + 14);
    ctx.fillText(match.lastGoalText, W / 2, H / 2 + 14);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`${match.score.ember} — ${match.score.azure}`, W / 2, H / 2 + 52);
    if (match.lastGoalClock) {
      ctx.font = '16px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillText(`at ${match.lastGoalClock}`, W / 2, H / 2 + 82);
    }
  },

  drawMenu(ctx, match) {
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;
    // Dim the pitch so the title reads.
    ctx.fillStyle = 'rgba(6, 10, 22, 0.62)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#7ee7ff';
    ctx.fillText('S T R E E T   S O C C E R   U N D E R   T H E   L I G H T S', W / 2, 132);

    ctx.font = 'bold 92px sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(8, 12, 24, 0.9)';
    ctx.strokeText('NEON KICK', W / 2, 216);
    const grad = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
    grad.addColorStop(0, '#ff7a1a');
    grad.addColorStop(0.5, '#ffd23f');
    grad.addColorStop(1, '#1f8fff');
    ctx.fillStyle = grad;
    ctx.fillText('NEON KICK', W / 2, 216);

    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Ember Foxes  vs  Azure Sharks  —  5-a-side, 2 minutes, first to the most goals', W / 2, 292);

    // The two kits, side by side.
    this.drawKitCard(ctx, W / 2 - 150, 330, TEAMS.ember);
    this.drawKitCard(ctx, W / 2 + 150, 330, TEAMS.azure);

    const blink = Math.sin(match.time * 4) > -0.2;
    if (blink) {
      ctx.font = 'bold 26px sans-serif';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('Press ENTER or click to kick off', W / 2, 468);
    }
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('You play the Ember Foxes — the ringed player. Chase the ball, pass with X or a click, shoot with SPACE.', W / 2, 512);
    ctx.fillText('Sprint with SHIFT, but watch the stamina bar: a tired Fox runs at walking pace.', W / 2, 536);
  },

  drawKitCard(ctx, cx, cy, team) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(8, 12, 24, 0.7)';
    ctx.beginPath();
    ctx.roundRect(-110, -34, 220, 68, 12);
    ctx.fill();
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(-78, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.kitTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-78, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(team.name, -48, -8);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText(team.attackDirection === 1 ? 'Attacking right →' : '← Attacking left', -48, 16);
    ctx.restore();
  },

  drawFullTime(ctx, match) {
    const W = CONFIG.pitchWidth;
    const H = CONFIG.pitchHeight;
    ctx.fillStyle = 'rgba(6, 10, 22, 0.68)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#7ee7ff';
    ctx.fillText('F U L L   T I M E', W / 2, 150);

    ctx.font = 'bold 64px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(8, 12, 24, 0.9)';
    ctx.strokeText(`${match.score.ember}  —  ${match.score.azure}`, W / 2, 228);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${match.score.ember}  —  ${match.score.azure}`, W / 2, 228);

    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(match.resultText(), W / 2, 300);

    ctx.font = '18px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Ember Foxes vs Azure Sharks  ·  Neon Street League', W / 2, 344);

    const blink = Math.sin(match.time * 4) > -0.2;
    if (blink) {
      ctx.font = 'bold 24px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Press R to play again', W / 2, 420);
    }
  },

  draw(ctx, match) {
    Pitch.draw(ctx, match.excitement, match.time);
    // Draw the ball under the players, then the players.
    match.ball.draw(ctx);
    const sorted = [...match.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) p.draw(ctx);
    Pitch.drawConfetti(ctx);
    this.drawScoreboard(ctx, match);
    if (match.state === 'goal') this.drawGoalBanner(ctx, match);
    if (match.state === 'menu') this.drawMenu(ctx, match);
    if (match.state === 'fulltime') this.drawFullTime(ctx, match);
    if (match.state === 'playing') this.drawControlsHint(ctx);
  },
};

export class Atmosphere {
  constructor(width, height, torches) {
    this.width = width;
    this.height = height;
    this.torches = torches;
    this.time = 0;

    // Offscreen canvas for darkness mask + visibility cutouts
    this.lightCanvas = document.createElement("canvas");
    this.lightCanvas.width = width;
    this.lightCanvas.height = height;
    this.lightCtx = this.lightCanvas.getContext("2d");

    // Strategic visibility energy system
    this.maxEnergy = 100;
    this.energy = this.maxEnergy;
    this.revealCost = 35;
    this.regenRate = 12; // energy per second when not revealing
    this.cooldownDuration = 1.2; // seconds
    this.cooldownTimer = 0;

    // Temporary visibility pulse state (triggered by Spacebar)
    this.revealTimer = 0;
    this.revealDuration = 2.0; // limited duration
    this.maxRevealRadius = 155;
    this.basePlayerRadius = 30;

    this.particles = Array.from({ length: 45 }, () => this._createParticle());
  }

  _createParticle() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 10,
      vy: -4 - Math.random() * 10,
      size: 1 + Math.random() * 1.8,
      alpha: 0.15 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      isEmber: Math.random() < 0.25,
    };
  }

  canReveal() {
    return this.cooldownTimer <= 0 && this.energy >= this.revealCost;
  }

  triggerReveal() {
    if (!this.canReveal()) return false;
    this.energy = Math.max(0, this.energy - this.revealCost);
    this.revealTimer = this.revealDuration;
    this.cooldownTimer = this.cooldownDuration;
    return true;
  }

  getRevealStrength() {
    if (this.revealTimer <= 0) return 0;
    const elapsed = this.revealDuration - this.revealTimer;
    // Quick expand (0.18s), hold (0.82s), smooth fade out (1.0s)
    if (elapsed < 0.18) {
      return elapsed / 0.18;
    }
    if (elapsed < 1.0) {
      return 1;
    }
    return Math.max(0, this.revealTimer / (this.revealDuration - 1.0));
  }

  update(dt) {
    this.time += dt;

    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    if (this.revealTimer > 0) {
      this.revealTimer = Math.max(0, this.revealTimer - dt);
    } else if (this.energy < this.maxEnergy) {
      // Regenerate energy only when not actively revealing
      this.energy = Math.min(this.maxEnergy, this.energy + this.regenRate * dt);
    }

    for (const p of this.particles) {
      p.x += (p.vx + Math.sin(this.time * 1.5 + p.phase) * 4) * dt;
      p.y += p.vy * dt;

      if (p.y < -4) {
        p.y = this.height + 4;
        p.x = Math.random() * this.width;
      }
      if (p.x < -4) p.x = this.width + 4;
      if (p.x > this.width + 4) p.x = -4;
    }
  }

  renderLighting(ctx, player) {
    const lctx = this.lightCtx;
    lctx.clearRect(0, 0, this.width, this.height);

    // Keep the maze hidden in deep flickering darkness
    const darkFlicker = 0.94 + 0.025 * Math.sin(this.time * 9);
    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = `rgba(3, 4, 10, ${darkFlicker.toFixed(3)})`;
    lctx.fillRect(0, 0, this.width, this.height);

    // Punch out visibility around the player
    lctx.globalCompositeOperation = "destination-out";
    const strength = this.getRevealStrength();
    const radius =
      this.basePlayerRadius +
      (this.maxRevealRadius - this.basePlayerRadius) * strength;

    const playerGrad = lctx.createRadialGradient(
      player.x,
      player.y,
      radius * 0.15,
      player.x,
      player.y,
      radius
    );
    playerGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
    playerGrad.addColorStop(0.6, `rgba(0, 0, 0, ${0.55 + 0.4 * strength})`);
    playerGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    lctx.fillStyle = playerGrad;
    lctx.beginPath();
    lctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
    lctx.fill();

    // Draw the darkness mask onto the main canvas
    ctx.drawImage(this.lightCanvas, 0, 0);

    // Visual pulse ring feedback during active reveal
    if (strength > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.28 * strength})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, radius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle flickering torch embers visible in the dark
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const torch of this.torches) {
      const flicker =
        0.85 +
        0.1 * Math.sin(this.time * 11 + torch.phase) +
        0.05 * Math.cos(this.time * 23 + torch.phase * 2);
      const tRadius = 26 * flicker;

      const grad = ctx.createRadialGradient(
        torch.x,
        torch.y - 3,
        2,
        torch.x,
        torch.y - 3,
        tRadius
      );
      grad.addColorStop(0, "rgba(251, 146, 60, 0.28)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(torch.x, torch.y - 3, tRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const pulse = 0.7 + 0.3 * Math.sin(this.time * 3 + p.phase);
      ctx.globalAlpha = p.alpha * pulse;
      ctx.fillStyle = p.isEmber ? "#fb923c" : "#94a3b8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

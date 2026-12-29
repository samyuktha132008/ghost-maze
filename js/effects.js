export class Atmosphere {
  constructor(width, height, torches) {
    this.width = width;
    this.height = height;
    this.torches = torches;
    this.time = 0;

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

  update(dt) {
    this.time += dt;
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

  renderLighting(ctx) {
    // Dark ambient overlay
    ctx.save();
    ctx.fillStyle = "rgba(4, 5, 12, 0.52)";
    ctx.fillRect(0, 0, this.width, this.height);

    // Flickering torch glows
    ctx.globalCompositeOperation = "lighter";
    for (const torch of this.torches) {
      const flicker =
        0.85 +
        0.1 * Math.sin(this.time * 11 + torch.phase) +
        0.05 * Math.cos(this.time * 23 + torch.phase * 2);
      const radius = 85 * flicker;

      const grad = ctx.createRadialGradient(
        torch.x,
        torch.y - 3,
        4,
        torch.x,
        torch.y - 3,
        radius
      );
      grad.addColorStop(0, "rgba(251, 146, 60, 0.36)");
      grad.addColorStop(0.45, "rgba(234, 88, 12, 0.14)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(torch.x, torch.y - 3, radius, 0, Math.PI * 2);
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

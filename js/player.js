export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 10;
    this.speed = 145;
    this.angle = 0;
    this.isMoving = false;
    this.animTime = 0;
  }

  update(dt, input, maze) {
    const { dx, dy } = input.getMovementVector();
    this.isMoving = dx !== 0 || dy !== 0;

    if (this.isMoving) {
      const targetAngle = Math.atan2(dy, dx);
      // Smoothly rotate toward movement direction
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 14);

      const moveX = dx * this.speed * dt;
      const moveY = dy * this.speed * dt;

      if (!maze.collidesWithCircle(this.x + moveX, this.y, this.radius)) {
        this.x += moveX;
      }
      if (!maze.collidesWithCircle(this.x, this.y + moveY, this.radius)) {
        this.y += moveY;
      }

      this.animTime += dt * 10;
    } else {
      this.animTime += dt * 2.5;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const stride = this.isMoving ? Math.sin(this.animTime) : 0;
    const breath = this.isMoving
      ? 1 + Math.abs(Math.sin(this.animTime)) * 0.04
      : 1 + Math.sin(this.animTime) * 0.03;

    ctx.scale(breath, breath);

    // Feet (visible during walking stride)
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(stride * 4, -5, 3.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(-stride * 4, 5, 3.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cloak / shoulders
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(-1, 0, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Arms / hands
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(4 - stride * 2, -7, 2.3, 0, Math.PI * 2);
    ctx.arc(5 + stride * 2, 7, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Small handheld lantern in right hand
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(7 + stride * 2, 7, 2, 0, Math.PI * 2);
    ctx.fill();

    // Head / hood
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(1, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}

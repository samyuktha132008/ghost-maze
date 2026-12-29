export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.player = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      radius: 14,
      speed: 200,
      color: "#38bdf8",
    };
  }

  update(dt) {
    const { dx, dy } = this.input.getMovementVector();
    this.player.x += dx * this.player.speed * dt;
    this.player.y += dy * this.player.speed * dt;

    // Keep player within canvas bounds
    const r = this.player.radius;
    this.player.x = Math.max(r, Math.min(this.canvas.width - r, this.player.x));
    this.player.y = Math.max(r, Math.min(this.canvas.height - r, this.player.y));
  }

  render() {
    const { ctx, canvas } = this;

    // Clear canvas
    ctx.fillStyle = "#16192b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw subtle grid
    ctx.strokeStyle = "#1e233b";
    ctx.lineWidth = 1;
    const tileSize = 32;
    for (let x = 0; x <= canvas.width; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw player placeholder
    ctx.fillStyle = this.player.color;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

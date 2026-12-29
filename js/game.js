import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.maze = new Maze();
    this.atmosphere = new Atmosphere(
      canvas.width,
      canvas.height,
      this.maze.torches
    );

    this.player = {
      x: this.maze.spawn.x,
      y: this.maze.spawn.y,
      radius: 10,
      speed: 140,
      color: "#38bdf8",
    };
  }

  update(dt) {
    const { dx, dy } = this.input.getMovementVector();
    const moveX = dx * this.player.speed * dt;
    const moveY = dy * this.player.speed * dt;

    // Axis-separated collision for smooth sliding along stone walls
    if (!this.maze.collidesWithCircle(this.player.x + moveX, this.player.y, this.player.radius)) {
      this.player.x += moveX;
    }
    if (!this.maze.collidesWithCircle(this.player.x, this.player.y + moveY, this.player.radius)) {
      this.player.y += moveY;
    }

    this.atmosphere.update(dt);
  }

  render() {
    const { ctx } = this;

    // 1. Stone walls, narrow corridors, broken objects, horror decals
    this.maze.render(ctx);

    // 2. Player
    ctx.fillStyle = this.player.color;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    ctx.fill();

    // 3. Darkness & flickering torch lights
    this.atmosphere.renderLighting(ctx);

    // 4. Floating dust & ember particles
    this.atmosphere.renderParticles(ctx);
  }
}

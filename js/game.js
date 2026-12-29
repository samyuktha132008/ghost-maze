import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";
import { Player } from "./player.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;
    this.statusEl = document.getElementById("status");
    this.level = 1;
    this.spaceWasDown = false;

    this._initLevel();
  }

  _initLevel() {
    this.maze = new Maze();
    this.atmosphere = new Atmosphere(
      this.canvas.width,
      this.canvas.height,
      this.maze.torches
    );
    this.player = new Player(this.maze.spawn.x, this.maze.spawn.y);

    if (this.statusEl) {
      this.statusEl.textContent = `Maze #${this.level} — Hold/Press SPACE to reveal`;
    }
  }

  update(dt) {
    const spaceDown = this.input.isDown("Space");
    if (spaceDown && !this.spaceWasDown) {
      this.atmosphere.triggerReveal();
    }
    this.spaceWasDown = spaceDown;

    this.player.update(dt, this.input, this.maze);
    this.atmosphere.update(dt);

    // Check if player reached the maze exit
    const dx = this.player.x - this.maze.exit.x;
    const dy = this.player.y - this.maze.exit.y;
    if (dx * dx + dy * dy < 16 * 16) {
      this.level += 1;
      this._initLevel();
    }
  }

  render() {
    const { ctx } = this;

    // 1. Stone walls, narrow corridors, broken objects, horror decals, exit
    this.maze.render(ctx);

    // 2. Top-down animated player
    this.player.render(ctx);

    // 3. Darkness mask + Spacebar visibility radius & fade
    this.atmosphere.renderLighting(ctx, this.player);

    // 4. Floating dust & ember particles
    this.atmosphere.renderParticles(ctx);
  }
}

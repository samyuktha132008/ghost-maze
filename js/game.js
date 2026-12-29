import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";
import { Player } from "./player.js";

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
    this.player = new Player(this.maze.spawn.x, this.maze.spawn.y);
  }

  update(dt) {
    this.player.update(dt, this.input, this.maze);
    this.atmosphere.update(dt);
  }

  render() {
    const { ctx } = this;

    // 1. Stone walls, narrow corridors, broken objects, horror decals
    this.maze.render(ctx);

    // 2. Top-down animated player
    this.player.render(ctx);

    // 3. Darkness & flickering torch lights
    this.atmosphere.renderLighting(ctx);

    // 4. Floating dust & ember particles
    this.atmosphere.renderParticles(ctx);
  }
}

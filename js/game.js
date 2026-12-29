import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";
import { Player } from "./player.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;
    this.statusEl = document.getElementById("status");
    this.energyFillEl = document.getElementById("energyFill");
    this.level = 1;
    this.spaceWasDown = false;

    this._initLevel();
  }

  _initLevel() {
    this.maze = new Maze(20, 15, this.level);
    this.atmosphere = new Atmosphere(
      this.canvas.width,
      this.canvas.height,
      this.maze.torches
    );
    this.player = new Player(this.maze.spawn.x, this.maze.spawn.y);
    this._updateHUD();
  }

  _updateHUD() {
    if (this.energyFillEl) {
      const pct = (this.atmosphere.energy / this.atmosphere.maxEnergy) * 100;
      this.energyFillEl.style.width = `${pct.toFixed(1)}%`;
      this.energyFillEl.classList.toggle(
        "low",
        this.atmosphere.energy < this.atmosphere.revealCost
      );
      this.energyFillEl.classList.toggle(
        "cooldown",
        this.atmosphere.cooldownTimer > 0 &&
          this.atmosphere.energy >= this.atmosphere.revealCost
      );
    }

    if (this.statusEl) {
      if (this.atmosphere.cooldownTimer > 0) {
        this.statusEl.textContent = `Maze #${this.level} — Cooldown (${this.atmosphere.cooldownTimer.toFixed(1)}s)`;
      } else if (this.atmosphere.energy < this.atmosphere.revealCost) {
        this.statusEl.textContent = `Maze #${this.level} — Low Energy`;
      } else {
        this.statusEl.textContent = `Maze #${this.level} — SPACE to reveal`;
      }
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
    this._updateHUD();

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

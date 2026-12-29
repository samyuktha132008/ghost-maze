import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";
import { Player } from "./player.js";
import { Minimap } from "./minimap.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;
    this.statusEl = document.getElementById("status");
    this.energyFillEl = document.getElementById("energyFill");
    this.level = 1;
    this.spaceWasDown = false;
    this.mWasDown = false;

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
    this.minimap = new Minimap(
      this.maze.cols,
      this.maze.rows,
      this.maze.tileSize
    );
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
        this.statusEl.textContent = `Maze #${this.level} — SPACE: Reveal | M: Marker`;
      }
    }
  }

  update(dt) {
    const spaceDown = this.input.isDown("Space");
    if (spaceDown && !this.spaceWasDown) {
      this.atmosphere.triggerReveal();
    }
    this.spaceWasDown = spaceDown;

    const mDown = this.input.isDown("KeyM");
    if (mDown && !this.mWasDown) {
      this.minimap.toggleMarker(this.player.x, this.player.y);
    }
    this.mWasDown = mDown;

    this.player.update(dt, this.input, this.maze);
    this.atmosphere.update(dt);

    // Reveal minimap tiles within current visibility radius
    const strength = this.atmosphere.getRevealStrength();
    const currentRadius =
      this.atmosphere.basePlayerRadius +
      (this.atmosphere.maxRevealRadius - this.atmosphere.basePlayerRadius) *
        strength;
    this.minimap.revealAround(this.player.x, this.player.y, currentRadius);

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

    // 2. Optional navigation markers in the maze
    for (const m of this.minimap.markers) {
      const mx = m.col * this.maze.tileSize + this.maze.tileSize / 2;
      const my = m.row * this.maze.tileSize + this.maze.tileSize / 2;
      ctx.fillStyle = "rgba(245, 158, 11, 0.8)";
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Top-down animated player
    this.player.render(ctx);

    // 4. Darkness mask + Spacebar visibility radius & fade
    this.atmosphere.renderLighting(ctx, this.player);

    // 5. Floating dust & ember particles
    this.atmosphere.renderParticles(ctx);

    // 6. Minimap overlay
    this.minimap.render(ctx, this.maze, this.player, this.canvas.width);
  }
}

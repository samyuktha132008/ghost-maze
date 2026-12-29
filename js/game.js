import { Maze } from "./maze.js";
import { Atmosphere } from "./effects.js";
import { Player } from "./player.js";
import { Minimap } from "./minimap.js";
import { HazardManager } from "./hazards.js";
import { ObjectiveManager } from "./objectives.js";
import { SoundManager } from "./audio.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.statusEl = document.getElementById("status");
    this.energyFillEl = document.getElementById("energyFill");
    this.scoreEl = document.getElementById("score");
    this.objectivesEl = document.getElementById("objectives");
    this.victoryOverlayEl = document.getElementById("victoryOverlay");
    this.victoryTitleEl = document.getElementById("victoryTitle");
    this.victoryDetailsEl = document.getElementById("victoryDetails");
    this.nextLevelBtnEl = document.getElementById("nextLevelBtn");
    this.muteBtnEl = document.getElementById("muteBtn");

    this.audio = new SoundManager();
    this.level = 1;
    this.score = 0;
    this.levelTime = 0;
    this.invulnTimer = 0;
    this.footstepTimer = 0;
    this.shakeTimer = 0;
    this.isVictory = false;
    this.spaceWasDown = false;
    this.mWasDown = false;
    this.enterWasDown = false;

    if (this.nextLevelBtnEl) {
      this.nextLevelBtnEl.addEventListener("click", () => this._advanceLevel());
    }
    if (this.muteBtnEl) {
      this.muteBtnEl.addEventListener("click", () => {
        this.audio.init();
        const muted = this.audio.toggleMute();
        this.muteBtnEl.textContent = muted ? "🔇" : "🔊";
      });
    }

    this._initLevel();
  }

  _initLevel() {
    this.isVictory = false;
    this.levelTime = 0;
    if (this.victoryOverlayEl) {
      this.victoryOverlayEl.classList.add("hidden");
    }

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
    this.hazards = new HazardManager(this.maze, this.level);
    this.objectives = new ObjectiveManager(this.maze, this.level);
    this._updateHUD();
  }

  _advanceLevel() {
    if (!this.isVictory) return;
    this.level += 1;
    this._initLevel();
  }

  _showVictory() {
    this.isVictory = true;
    this.shakeTimer = 0.25;
    this.audio.playVictory();
    const exitBonus = 500;
    const energyBonus = Math.round(this.atmosphere.energy * 3);
    const timePenalty = Math.round(this.levelTime * 5);
    const levelPoints = Math.max(100, exitBonus + energyBonus - timePenalty);
    this.score += levelPoints;

    if (this.objectivesEl) {
      if (this.objectives.enabled) {
        const k = this.objectives.keyCollected ? "✓" : "○";
        const s = this.objectives.symbolActivated ? "✓" : "○";
        this.objectivesEl.textContent = `${k} Key  ${s} Symbol`;
      } else {
        this.objectivesEl.textContent = "";
      }
    }

    if (this.scoreEl) {
      this.scoreEl.textContent = `Score: ${this.score}`;
    }
    if (this.victoryTitleEl) {
      this.victoryTitleEl.textContent = `Level ${this.level} Complete!`;
    }
    if (this.victoryDetailsEl) {
      this.victoryDetailsEl.textContent = `Time: ${this.levelTime.toFixed(1)}s (-${timePenalty} pts) | Exit + Energy: +${exitBonus + energyBonus} pts | Total: ${this.score}`;
    }
    if (this.nextLevelBtnEl) {
      this.nextLevelBtnEl.textContent = `Continue to Level ${this.level + 1} (Enter)`;
    }
    if (this.victoryOverlayEl) {
      this.victoryOverlayEl.classList.remove("hidden");
    }
  }

  _updateHUD() {
    if (this.objectivesEl) {
      if (this.objectives.enabled) {
        const k = this.objectives.keyCollected ? "✓" : "○";
        const s = this.objectives.symbolActivated ? "✓" : "○";
        this.objectivesEl.textContent = `${k} Key  ${s} Symbol`;
      } else {
        this.objectivesEl.textContent = "";
      }
    }

    if (this.scoreEl) {
      this.scoreEl.textContent = `Score: ${this.score}`;
    }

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
    if (this.isVictory) {
      const enterDown = this.input.isDown("Enter");
      if (enterDown && !this.enterWasDown) {
        this._advanceLevel();
      }
      this.enterWasDown = enterDown;
      return;
    }

    this.levelTime += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    const spaceDown = this.input.isDown("Space");
    if (spaceDown && !this.spaceWasDown) {
      this.audio.init();
      if (this.atmosphere.triggerReveal()) {
        this.audio.playReveal();
      }
    }
    this.spaceWasDown = spaceDown;

    const mDown = this.input.isDown("KeyM");
    if (mDown && !this.mWasDown) {
      this.minimap.toggleMarker(this.player.x, this.player.y);
    }
    this.mWasDown = mDown;

    this.player.update(dt, this.input, this.maze);
    if (this.player.isMoving) {
      this.audio.init();
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.audio.playFootstep();
        this.footstepTimer = 0.28;
      }
    }
    this.atmosphere.update(dt);
    const objEvents = this.objectives.update(this.player);
    if (objEvents.keyCollectedNow) {
      this.score += 150;
      this.audio.playCollect();
    }
    if (objEvents.symbolActivatedNow) {
      this.score += 150;
      this.audio.playCollect();
    }
    const revealStrength = this.atmosphere.getRevealStrength();
    this.hazards.update(dt, this.player, revealStrength);

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    } else if (this.hazards.checkPlayerCollision(this.player)) {
      this.player.x = this.maze.spawn.x;
      this.player.y = this.maze.spawn.y;
      this.invulnTimer = 1.5;
      this.shakeTimer = 0.35;
      this.audio.playHit();
      this.score = Math.max(0, this.score - 50);
    }

    // Reveal minimap tiles within current visibility radius
    const strength = this.atmosphere.getRevealStrength();
    const currentRadius =
      this.atmosphere.basePlayerRadius +
      (this.atmosphere.maxRevealRadius - this.atmosphere.basePlayerRadius) *
        strength;
    const { newTiles, discoveredHidden } = this.minimap.revealAround(
      this.player.x,
      this.player.y,
      currentRadius,
      this.maze
    );
    if (newTiles > 0) this.score += newTiles * 5;
    if (discoveredHidden > 0) this.score += discoveredHidden * 75;

    this._updateHUD();

    // Check if player reached the maze exit (must unlock in Level 2+)
    const dx = this.player.x - this.maze.exit.x;
    const dy = this.player.y - this.maze.exit.y;
    if (dx * dx + dy * dy < 16 * 16 && this.objectives.isExitUnlocked()) {
      this._showVictory();
    }
  }

  render() {
    const { ctx } = this;
    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = 5 * (this.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Stone walls, narrow corridors, broken objects, horror decals, exit
    this.maze.render(ctx);

    // 2. Optional navigation markers & Level 2+ objectives
    this.objectives.render(ctx, this.atmosphere.time);
    for (const m of this.minimap.markers) {
      const mx = m.col * this.maze.tileSize + this.maze.tileSize / 2;
      const my = m.row * this.maze.tileSize + this.maze.tileSize / 2;
      ctx.fillStyle = "rgba(245, 158, 11, 0.8)";
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Dynamic hazards (ghosts, shadow creatures, haunted traps)
    this.hazards.render(ctx);

    // 4. Top-down animated player (blinks when invulnerable)
    if (this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 10) % 2 === 0) {
      this.player.render(ctx);
    }

    // 4. Darkness mask + Spacebar visibility radius & fade
    this.atmosphere.renderLighting(ctx, this.player);

    // 5. Floating dust & ember particles
    this.atmosphere.renderParticles(ctx);

    // 6. Minimap overlay
    this.minimap.render(ctx, this.maze, this.player, this.canvas.width);
    ctx.restore();

    // 7. Level 1 tutorial hint banner
    if (this.level === 1 && !this.isVictory) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fillRect(10, this.canvas.height - 32, 430, 22);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "12px system-ui, sans-serif";
      ctx.fillText(
        "Tutorial: WASD/Arrows Move • SPACE Reveal • M Marker • Find Green Exit",
        18,
        this.canvas.height - 17
      );
      ctx.restore();
    }
  }
}

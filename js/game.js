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

    // HUD elements
    this.statusEl = document.getElementById("status");
    this.energyFillEl = document.getElementById("energyFill");
    this.scoreEl = document.getElementById("score");
    this.livesEl = document.getElementById("lives");
    this.objectivesEl = document.getElementById("objectives");
    this.muteBtnEl = document.getElementById("muteBtn");
    this.pauseBtnEl = document.getElementById("pauseBtn");

    // Overlays
    this.overlays = {
      menu: document.getElementById("mainMenuOverlay"),
      help: document.getElementById("howToPlayOverlay"),
      intro: document.getElementById("levelIntroOverlay"),
      pause: document.getElementById("pauseOverlay"),
      victory: document.getElementById("victoryOverlay"),
      gameover: document.getElementById("gameOverOverlay"),
      final_victory: document.getElementById("finalVictoryOverlay"),
    };

    this.introTitleEl = document.getElementById("introTitle");
    this.introDetailsEl = document.getElementById("introDetails");
    this.victoryTitleEl = document.getElementById("victoryTitle");
    this.victoryDetailsEl = document.getElementById("victoryDetails");
    this.nextLevelBtnEl = document.getElementById("nextLevelBtn");
    this.gameOverDetailsEl = document.getElementById("gameOverDetails");
    this.finalVictoryDetailsEl = document.getElementById("finalVictoryDetails");

    this.audio = new SoundManager();
    this.level = 1;
    this.maxLevels = 2;
    this.score = 0;
    this.lives = 3;
    this.levelTime = 0;
    this.invulnTimer = 0;
    this.footstepTimer = 0;
    this.shakeTimer = 0;
    this.state = "menu";

    this.spaceWasDown = false;
    this.mWasDown = false;
    this.enterWasDown = false;
    this.escWasDown = false;

    this._bindButtons();
    this._initLevel();
    this._setState("menu");
  }

  _bindButtons() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };

    bind("playBtn", () => {
      this.audio.init();
      this.level = 1;
      this.score = 0;
      this.lives = 3;
      this._initLevel();
      this._showIntro();
    });
    bind("howToPlayBtn", () => this._setState("help"));
    bind("backFromHelpBtn", () => this._setState("menu"));
    bind("startLevelBtn", () => this._setState("playing"));
    bind("pauseBtn", () => {
      if (this.state === "playing") this._setState("paused");
      else if (this.state === "paused") this._setState("playing");
    });
    bind("resumeBtn", () => this._setState("playing"));
    bind("restartBtn", () => {
      this._initLevel();
      this._setState("playing");
    });
    bind("pauseMenuBtn", () => this._setState("menu"));
    bind("nextLevelBtn", () => this._advanceLevel());
    bind("retryBtn", () => {
      this.lives = 3;
      this._initLevel();
      this._setState("playing");
    });
    bind("gameOverMenuBtn", () => this._setState("menu"));
    bind("playAgainBtn", () => {
      this.level = 1;
      this.score = 0;
      this.lives = 3;
      this._initLevel();
      this._showIntro();
    });
    bind("finalMenuBtn", () => this._setState("menu"));

    if (this.muteBtnEl) {
      this.muteBtnEl.addEventListener("click", () => {
        this.audio.init();
        const muted = this.audio.toggleMute();
        this.muteBtnEl.textContent = muted ? "🔇" : "🔊";
      });
    }
  }

  _setState(newState) {
    this.state = newState;
    for (const [key, el] of Object.entries(this.overlays)) {
      if (el) el.classList.toggle("hidden", key !== newState);
    }
  }

  _showIntro() {
    if (this.introTitleEl) {
      this.introTitleEl.textContent = `Level ${this.level}`;
    }
    if (this.introDetailsEl) {
      this.introDetailsEl.textContent =
        this.level === 1
          ? "Learn the ropes: Use SPACE to reveal the dark corridors, avoid obstacles, and reach the green exit."
          : "The Haunted Depths: Collect the Haunted Key and activate the Ancient Symbol to unlock the exit. Watch out for ghosts!";
    }
    this._setState("intro");
  }

  _initLevel() {
    this.levelTime = 0;
    this.invulnTimer = 0;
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
    if (this.state !== "victory") return;
    this.level += 1;
    this._initLevel();
    this._showIntro();
  }

  _showVictory() {
    this.shakeTimer = 0.25;
    this.audio.playVictory();
    const exitBonus = 500;
    const energyBonus = Math.round(this.atmosphere.energy * 3);
    const timePenalty = Math.round(this.levelTime * 5);
    const levelPoints = Math.max(100, exitBonus + energyBonus - timePenalty);
    this.score += levelPoints;
    this._updateHUD();

    if (this.level >= this.maxLevels) {
      if (this.finalVictoryDetailsEl) {
        this.finalVictoryDetailsEl.textContent = `You conquered all ${this.maxLevels} levels! Final Score: ${this.score}`;
      }
      this._setState("final_victory");
      return;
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
    this._setState("victory");
  }

  _showGameOver() {
    if (this.gameOverDetailsEl) {
      this.gameOverDetailsEl.textContent = `Reached Level ${this.level} | Score: ${this.score}`;
    }
    this._setState("gameover");
  }

  _updateHUD() {
    if (this.livesEl) {
      this.livesEl.textContent = "♥".repeat(Math.max(0, this.lives));
    }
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
    const enterDown = this.input.isDown("Enter");
    if (enterDown && !this.enterWasDown) {
      if (this.state === "intro") this._setState("playing");
      else if (this.state === "victory") this._advanceLevel();
    }
    this.enterWasDown = enterDown;

    const escDown = this.input.isDown("Escape") || this.input.isDown("KeyP");
    if (escDown && !this.escWasDown) {
      if (this.state === "playing") this._setState("paused");
      else if (this.state === "paused") this._setState("playing");
    }
    this.escWasDown = escDown;

    if (this.state !== "playing") return;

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
      this.lives -= 1;
      this.shakeTimer = 0.35;
      this.audio.playHit();
      this.score = Math.max(0, this.score - 50);
      if (this.lives <= 0) {
        this._updateHUD();
        this._showGameOver();
        return;
      }
      this.player.x = this.maze.spawn.x;
      this.player.y = this.maze.spawn.y;
      this.invulnTimer = 1.5;
    }

    const currentRadius =
      this.atmosphere.basePlayerRadius +
      (this.atmosphere.maxRevealRadius - this.atmosphere.basePlayerRadius) *
        revealStrength;
    const { newTiles, discoveredHidden } = this.minimap.revealAround(
      this.player.x,
      this.player.y,
      currentRadius,
      this.maze
    );
    if (newTiles > 0) this.score += newTiles * 5;
    if (discoveredHidden > 0) this.score += discoveredHidden * 75;

    this._updateHUD();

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

    this.maze.render(ctx);
    this.objectives.render(ctx, this.atmosphere.time);
    for (const m of this.minimap.markers) {
      const mx = m.col * this.maze.tileSize + this.maze.tileSize / 2;
      const my = m.row * this.maze.tileSize + this.maze.tileSize / 2;
      ctx.fillStyle = "rgba(245, 158, 11, 0.8)";
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    this.hazards.render(ctx);
    if (this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 10) % 2 === 0) {
      this.player.render(ctx);
    }

    this.atmosphere.renderLighting(ctx, this.player);
    this.atmosphere.renderParticles(ctx);
    this.minimap.render(ctx, this.maze, this.player, this.canvas.width);
    ctx.restore();

    if (this.level === 1 && this.state === "playing") {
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

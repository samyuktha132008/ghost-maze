export class ObjectiveManager {
  constructor(maze, level) {
    this.maze = maze;
    this.level = level;
    this.enabled = level >= 2;
    this.keyCollected = !this.enabled;
    this.symbolActivated = !this.enabled;
    this.keyPos = null;
    this.symbolPos = null;

    if (this.enabled) {
      this._placeObjectives();
    }
  }

  _placeObjectives() {
    const ts = this.maze.tileSize;
    const candidates = [];

    for (let r = 1; r < this.maze.rows - 1; r++) {
      for (let c = 1; c < this.maze.cols - 1; c++) {
        if (this.maze.isSolidTile(c, r)) continue;
        if (c === this.maze.exit.col && r === this.maze.exit.row) continue;

        const cx = c * ts + ts / 2;
        const cy = r * ts + ts / 2;
        const dx = cx - this.maze.spawn.x;
        const dy = cy - this.maze.spawn.y;
        if (dx * dx + dy * dy > (ts * 3.5) ** 2) {
          candidates.push({ x: cx, y: cy });
        }
      }
    }

    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    if (candidates.length >= 2) {
      this.keyPos = candidates[0];
      this.symbolPos = candidates[1];
    } else {
      this.keyPos = { x: this.maze.exit.x, y: this.maze.exit.y };
      this.symbolPos = { x: this.maze.exit.x, y: this.maze.exit.y };
    }
  }

  update(player) {
    const events = { keyCollectedNow: false, symbolActivatedNow: false };
    if (!this.enabled) return events;

    if (!this.keyCollected && this.keyPos) {
      const dx = player.x - this.keyPos.x;
      const dy = player.y - this.keyPos.y;
      if (dx * dx + dy * dy < 16 * 16) {
        this.keyCollected = true;
        events.keyCollectedNow = true;
      }
    }

    if (!this.symbolActivated && this.symbolPos) {
      const dx = player.x - this.symbolPos.x;
      const dy = player.y - this.symbolPos.y;
      if (dx * dx + dy * dy < 16 * 16) {
        this.symbolActivated = true;
        events.symbolActivatedNow = true;
      }
    }

    return events;
  }

  isExitUnlocked() {
    return this.keyCollected && this.symbolActivated;
  }

  render(ctx, time) {
    if (!this.enabled) return;

    // Objective A: Haunted Key
    if (!this.keyCollected && this.keyPos) {
      const bob = Math.sin(time * 4) * 2;
      const { x, y } = this.keyPos;
      ctx.save();
      ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
      ctx.beginPath();
      ctx.arc(x, y + bob, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x - 3, y + bob, 3.5, 0, Math.PI * 2);
      ctx.moveTo(x + 0.5, y + bob);
      ctx.lineTo(x + 7, y + bob);
      ctx.lineTo(x + 7, y + bob + 3);
      ctx.stroke();
      ctx.restore();
    }

    // Objective B: Ancient Symbol
    if (this.symbolPos) {
      const { x, y } = this.symbolPos;
      ctx.save();
      ctx.strokeStyle = this.symbolActivated ? "#34d399" : "#c084fc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 5, y + 4);
      ctx.lineTo(x - 5, y + 4);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Lock indicator on exit until both objectives are complete
    if (!this.isExitUnlocked()) {
      const { x, y } = this.maze.exit;
      ctx.save();
      ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 5);
      ctx.lineTo(x + 5, y + 5);
      ctx.moveTo(x + 5, y - 5);
      ctx.lineTo(x - 5, y + 5);
      ctx.stroke();
      ctx.restore();
    }
  }
}

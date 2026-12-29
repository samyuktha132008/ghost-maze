export class HazardManager {
  constructor(maze, level) {
    this.maze = maze;
    this.level = level;
    this.time = 0;
    this.hazards = [];
    this._spawnHazards();
  }

  _spawnHazards() {
    const ts = this.maze.tileSize;
    const openTiles = [];

    for (let r = 1; r < this.maze.rows - 1; r++) {
      for (let c = 1; c < this.maze.cols - 1; c++) {
        if (this.maze.isSolidTile(c, r)) continue;
        const cx = c * ts + ts / 2;
        const cy = r * ts + ts / 2;
        const dx = cx - this.maze.spawn.x;
        const dy = cy - this.maze.spawn.y;
        // Keep a fair safe zone around player spawn
        if (dx * dx + dy * dy > (ts * 4) ** 2) {
          openTiles.push({ c, r, x: cx, y: cy });
        }
      }
    }

    // Shuffle open tiles
    for (let i = openTiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [openTiles[i], openTiles[j]] = [openTiles[j], openTiles[i]];
    }

    const ghostCount = Math.min(4, 1 + Math.floor(this.level / 2));
    const shadowCount = Math.min(3, Math.floor((this.level + 1) / 2));
    const trapCount = Math.min(4, 1 + this.level);

    let idx = 0;
    for (let i = 0; i < ghostCount && idx < openTiles.length; i++, idx++) {
      const t = openTiles[idx];
      this.hazards.push({
        type: "ghost",
        x: t.x,
        y: t.y,
        radius: 9,
        baseSpeed: 52 + this.level * 4,
        chaseSpeed: 84 + this.level * 5,
        speed: 52 + this.level * 4,
        dir: this._randomDir(),
        phase: Math.random() * Math.PI * 2,
        state: "patrol", // patrol | chase | search
        lastSeen: null,
        searchTimer: 0,
        trail: [],
      });
    }

    for (let i = 0; i < shadowCount && idx < openTiles.length; i++, idx++) {
      const t = openTiles[idx];
      this.hazards.push({
        type: "shadow",
        x: t.x,
        y: t.y,
        radius: 9,
        speed: 68 + this.level * 5,
        dir: this._randomDir(),
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < trapCount && idx < openTiles.length; i++, idx++) {
      const t = openTiles[idx];
      this.hazards.push({
        type: "trap",
        x: t.x,
        y: t.y,
        radius: 10,
        phase: Math.random() * 4,
        active: false,
      });
    }
  }

  _randomDir() {
    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];
    return dirs[Math.floor(Math.random() * dirs.length)];
  }

  update(dt, player, revealStrength = 0) {
    this.time += dt;

    for (const h of this.hazards) {
      if (h.type === "trap") {
        // Fair 3.2s cycle: 2.0s dormant/warning, 1.2s active
        const cycle = (this.time + h.phase) % 3.2;
        h.active = cycle >= 2.0;
        h.warning = cycle >= 1.4 && cycle < 2.0;
        continue;
      }

      if (h.type === "ghost" && player) {
        h.trail.push({ x: h.x, y: h.y });
        if (h.trail.length > 8) h.trail.shift();
        this._updateGhostAI(h, dt, player, revealStrength);
        continue;
      }

      this._movePatrol(h, dt);
    }
  }

  _updateGhostAI(h, dt, player, revealStrength) {
    const dx = player.x - h.x;
    const dy = player.y - h.y;
    const dist = Math.hypot(dx, dy);
    // Ghosts detect players farther away when the player uses Spacebar reveal
    const detectRange = 95 + revealStrength * 65;

    if (dist <= detectRange) {
      h.state = "chase";
      h.lastSeen = { x: player.x, y: player.y };
      h.searchTimer = 2.5;
      h.speed = h.chaseSpeed;
      this._moveToward(h, player.x, player.y, dt);
    } else if (h.state === "chase" || h.state === "search") {
      h.state = "search";
      h.speed = h.baseSpeed * 1.1;
      h.searchTimer -= dt;

      if (h.lastSeen) {
        const sdx = h.lastSeen.x - h.x;
        const sdy = h.lastSeen.y - h.y;
        if (Math.hypot(sdx, sdy) > 8) {
          this._moveToward(h, h.lastSeen.x, h.lastSeen.y, dt);
        }
      }

      if (h.searchTimer <= 0) {
        // Lost track of player -> return to patrol
        h.state = "patrol";
        h.lastSeen = null;
        h.speed = h.baseSpeed;
      }
    } else {
      h.speed = h.baseSpeed;
      this._movePatrol(h, dt);
    }
  }

  _moveToward(h, targetX, targetY, dt) {
    const dx = targetX - h.x;
    const dy = targetY - h.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;

    const vx = (dx / len) * h.speed * dt;
    const vy = (dy / len) * h.speed * dt;

    if (!this.maze.collidesWithCircle(h.x + vx, h.y, h.radius)) {
      h.x += vx;
    }
    if (!this.maze.collidesWithCircle(h.x, h.y + vy, h.radius)) {
      h.y += vy;
    }
  }

  _movePatrol(h, dt) {
    const moveX = h.dir.dx * h.speed * dt;
    const moveY = h.dir.dy * h.speed * dt;

    if (!this.maze.collidesWithCircle(h.x + moveX, h.y + moveY, h.radius)) {
      h.x += moveX;
      h.y += moveY;
    } else {
      const dirs = [
        { dx: 1, dy: 0 },
        { dx: -1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 },
      ].sort(() => Math.random() - 0.5);

      for (const d of dirs) {
        if (
          !this.maze.collidesWithCircle(
            h.x + d.dx * 4,
            h.y + d.dy * 4,
            h.radius
          )
        ) {
          h.dir = d;
          break;
        }
      }
    }
  }

  checkPlayerCollision(player) {
    for (const h of this.hazards) {
      if (h.type === "trap" && !h.active) continue;
      const dx = player.x - h.x;
      const dy = player.y - h.y;
      const minDist = player.radius + h.radius - 2;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }
    return false;
  }

  render(ctx) {
    for (const h of this.hazards) {
      if (h.type === "trap") {
        ctx.save();
        ctx.strokeStyle = h.active
          ? "#ef4444"
          : h.warning
          ? "#f59e0b"
          : "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = h.active ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (h.active) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
          ctx.fill();
        }
        ctx.restore();
      } else if (h.type === "ghost") {
        const bob = Math.sin(this.time * 4 + h.phase) * 2.5;
        const gy = h.y + bob;
        ctx.save();

        // Spectral ghost trail
        for (let i = 0; i < h.trail.length; i++) {
          const tp = h.trail[i];
          const alpha = ((i + 1) / h.trail.length) * 0.18;
          ctx.fillStyle =
            h.state === "chase"
              ? `rgba(239, 68, 68, ${alpha})`
              : `rgba(186, 230, 253, ${alpha})`;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, h.radius * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }

        // Spectral aura
        ctx.fillStyle =
          h.state === "chase"
            ? "rgba(239, 68, 68, 0.25)"
            : h.state === "search"
            ? "rgba(245, 158, 11, 0.2)"
            : "rgba(186, 230, 253, 0.14)";
        ctx.beginPath();
        ctx.arc(h.x, gy, h.radius + 4, 0, Math.PI * 2);
        ctx.fill();

        // Ghost body + wavy tail
        ctx.fillStyle =
          h.state === "chase"
            ? "rgba(252, 165, 165, 0.88)"
            : "rgba(226, 232, 240, 0.82)";
        ctx.beginPath();
        ctx.arc(h.x, gy - 1, h.radius, Math.PI, 0);
        const wave = Math.sin(this.time * 8 + h.phase) * 2;
        ctx.lineTo(h.x + h.radius, gy + h.radius - 2);
        ctx.quadraticCurveTo(h.x + 4, gy + h.radius + wave, h.x, gy + h.radius - 2);
        ctx.quadraticCurveTo(h.x - 4, gy + h.radius - wave, h.x - h.radius, gy + h.radius - 2);
        ctx.closePath();
        ctx.fill();

        // Eerie eyes
        ctx.fillStyle = h.state === "chase" ? "#991b1b" : "#0f172a";
        ctx.fillRect(h.x - 4, gy - 3, 2.2, 3);
        ctx.fillRect(h.x + 2, gy - 3, 2.2, 3);

        // Visual warning indicator (! for chase, ? for search)
        if (h.state === "chase" || h.state === "search") {
          ctx.font = "bold 11px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = h.state === "chase" ? "#ef4444" : "#f59e0b";
          ctx.fillText(h.state === "chase" ? "!" : "?", h.x, gy - h.radius - 5);
        }
        ctx.restore();
      } else if (h.type === "shadow") {
        ctx.save();
        ctx.fillStyle = "rgba(15, 10, 25, 0.9)";
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(168, 85, 247, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Glowing red eyes
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(h.x - 4, h.y - 2, 2, 2);
        ctx.fillRect(h.x + 2, h.y - 2, 2, 2);
        ctx.restore();
      }
    }
  }
}

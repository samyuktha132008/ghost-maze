export class Minimap {
  constructor(cols, rows, tileSize) {
    this.cols = cols;
    this.rows = rows;
    this.tileSize = tileSize;
    this.scale = 4; // 4px per tile -> 80x60 minimap
    this.explored = Array.from({ length: rows }, () =>
      Array(cols).fill(false)
    );
    this.markers = [];
  }

  revealAround(x, y, radiusPx, maze = null) {
    const minCol = Math.max(0, Math.floor((x - radiusPx) / this.tileSize));
    const maxCol = Math.min(
      this.cols - 1,
      Math.floor((x + radiusPx) / this.tileSize)
    );
    const minRow = Math.max(0, Math.floor((y - radiusPx) / this.tileSize));
    const maxRow = Math.min(
      this.rows - 1,
      Math.floor((y + radiusPx) / this.tileSize)
    );

    let newTiles = 0;
    let discoveredHidden = 0;
    const rSq = radiusPx * radiusPx;
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        if (this.explored[r][c]) continue;
        const cx = c * this.tileSize + this.tileSize / 2;
        const cy = r * this.tileSize + this.tileSize / 2;
        const dx = cx - x;
        const dy = cy - y;
        if (dx * dx + dy * dy <= rSq) {
          this.explored[r][c] = true;
          newTiles++;
          if (maze && maze.grid[r][c] === "H") {
            discoveredHidden++;
          }
        }
      }
    }
    return { newTiles, discoveredHidden };
  }

  toggleMarker(x, y) {
    const col = Math.floor(x / this.tileSize);
    const row = Math.floor(y / this.tileSize);
    const idx = this.markers.findIndex((m) => m.col === col && m.row === row);
    if (idx !== -1) {
      this.markers.splice(idx, 1);
    } else {
      this.markers.push({ col, row });
    }
  }

  render(ctx, maze, player, canvasWidth) {
    const s = this.scale;
    const mapW = this.cols * s;
    const mapH = this.rows * s;
    const offsetX = canvasWidth - mapW - 10;
    const offsetY = 10;

    ctx.save();
    // Minimap background & border
    ctx.fillStyle = "rgba(9, 11, 18, 0.85)";
    ctx.fillRect(offsetX - 2, offsetY - 2, mapW + 4, mapH + 4);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(offsetX - 2, offsetY - 2, mapW + 4, mapH + 4);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (!this.explored[r][c]) continue;

        const ch = maze.grid[r][c];
        if (ch === "#" || ch === "D") {
          ctx.fillStyle = "#475569";
        } else if (ch === "B" || ch === "P") {
          ctx.fillStyle = "#64748b";
        } else if (ch === "X") {
          ctx.fillStyle = "#10b981";
        } else {
          ctx.fillStyle = "#1e293b";
        }
        ctx.fillRect(offsetX + c * s, offsetY + r * s, s, s);
      }
    }

    // Navigation markers
    ctx.fillStyle = "#f59e0b";
    for (const m of this.markers) {
      ctx.fillRect(offsetX + m.col * s + 1, offsetY + m.row * s + 1, s - 2, s - 2);
    }

    // Player dot
    const pCol = player.x / this.tileSize;
    const pRow = player.y / this.tileSize;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(
      offsetX + pCol * s,
      offsetY + pRow * s,
      Math.max(2, s * 0.55),
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }
}

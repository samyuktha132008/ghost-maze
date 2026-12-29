export const TILE_SIZE = 32;

// Tile legend:
// '#' = Stone wall
// '.' = Flagstone floor
// 'T' = Floor with wall torch (flickering light source)
// 'B' = Broken furniture (crates/tables, solid)
// 'P' = Cracked pillar (solid, circular hitbox)
// 'D' = Blocked passage / collapsed rubble (solid)
// 'S' = Skull / bones decoration (walkable)
// 'W' = Cobweb corner decoration (walkable)
// 'R' = Eerie floor stain / rune (walkable)
// 'E' = Player spawn (Start)
// 'X' = Maze Exit

const LEVEL_1_MAP = [
  "####################",
  "#E....#............#",
  "###.#.#.####.#####.#",
  "#...#...#..#.#...#.#",
  "#.#####.#..#.#.P.#.#",
  "#.#...#.#..#.#...#.#",
  "#.#.P.#.#..#.###.#.#",
  "#.#...#....#...#.#.#",
  "#.###.########.#.#.#",
  "#...B.#..T...#.#.B.#",
  "###.###.####.#.#.#.#",
  "#D..#...#..#.#...#.#",
  "#.###.###..#.#####.#",
  "#.....W....#......X#",
  "####################",
];

const LEVEL_2_MAP = [
  "####################",
  "#E..#...T..#..W...X#",
  "#.#.#.####.#.#####.#",
  "#.#...#..B.#.....#.#",
  "#.###.#.##.###.#.#.#",
  "#T..#.#..S...#.#.T.#",
  "###.#.###H##.#.###.#",
  "#...#....T...#.....#",
  "#.#####.####.#####.#",
  "#.#...B.#..R.#...#.#",
  "#.#.###.#.##.#.#.#.#",
  "#T..#...#....#.#..T#",
  "###.#.######.#.###.#",
  "#D..P....S......B..#",
  "####################",
];

export class Maze {
  constructor(cols = 20, rows = 15, level = 1) {
    this.cols = cols;
    this.rows = rows;
    this.level = level;
    this.tileSize = TILE_SIZE;
    this.torches = [];
    this.spawn = { x: TILE_SIZE * 1.5, y: TILE_SIZE * 1.5 };
    this.exit = { x: TILE_SIZE * 1.5, y: TILE_SIZE * 1.5, col: 1, row: 1 };

    if (level === 1) {
      this.grid = LEVEL_1_MAP.map((row) => row.split(""));
    } else if (level === 2) {
      this.grid = LEVEL_2_MAP.map((row) => row.split(""));
    } else {
      this.grid = this._generateSolvableMaze();
    }
    this._parseEntities();
    this.staticCanvas = this._buildStaticLayer();
  }

  _generateSolvableMaze() {
    // Use odd dimensions for clean 1-tile corridors and 1-tile walls
    const genCols = this.cols % 2 === 0 ? this.cols - 1 : this.cols;
    const genRows = this.rows % 2 === 0 ? this.rows - 1 : this.rows;

    const grid = Array.from({ length: this.rows }, () =>
      Array(this.cols).fill("#")
    );

    // Randomized Depth-First Search (Recursive Backtracker)
    const startCol = 1;
    const startRow = 1;
    grid[startRow][startCol] = ".";
    const stack = [[startCol, startRow]];
    const dirs = [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ];

    while (stack.length > 0) {
      const [c, r] = stack[stack.length - 1];
      const neighbors = [];

      for (const [dc, dr] of dirs) {
        const nc = c + dc;
        const nr = r + dr;
        if (
          nc > 0 &&
          nc < genCols &&
          nr > 0 &&
          nr < genRows &&
          grid[nr][nc] === "#"
        ) {
          neighbors.push([nc, nr, c + dc / 2, r + dr / 2]);
        }
      }

      if (neighbors.length > 0) {
        const [nc, nr, wc, wr] =
          neighbors[Math.floor(Math.random() * neighbors.length)];
        grid[wr][wc] = ".";
        grid[nr][nc] = ".";
        stack.push([nc, nr]);
      } else {
        stack.pop();
      }
    }

    // BFS from start to find the farthest reachable cell for the Exit
    const { farthest, distances } = this._bfs(grid, startCol, startRow);
    grid[startRow][startCol] = "E";
    grid[farthest.row][farthest.col] = "X";

    // Decorate corridors, intersections, and dead ends
    this._decorateMaze(grid, startCol, startRow, farthest, distances);

    return grid;
  }

  _bfs(grid, startCol, startRow) {
    const visited = Array.from({ length: this.rows }, () =>
      Array(this.cols).fill(false)
    );
    const distances = Array.from({ length: this.rows }, () =>
      Array(this.cols).fill(-1)
    );
    const queue = [[startCol, startRow, 0]];
    visited[startRow][startCol] = true;
    distances[startRow][startCol] = 0;

    let farthest = { col: startCol, row: startRow, dist: 0 };
    const stepDirs = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];

    while (queue.length > 0) {
      const [c, r, d] = queue.shift();
      if (d > farthest.dist) {
        farthest = { col: c, row: r, dist: d };
      }

      for (const [dc, dr] of stepDirs) {
        const nc = c + dc;
        const nr = r + dr;
        if (
          nr >= 0 &&
          nr < this.rows &&
          nc >= 0 &&
          nc < this.cols &&
          !visited[nr][nc] &&
          grid[nr][nc] !== "#" &&
          grid[nr][nc] !== "B" &&
          grid[nr][nc] !== "P" &&
          grid[nr][nc] !== "D"
        ) {
          visited[nr][nc] = true;
          distances[nr][nc] = d + 1;
          queue.push([nc, nr, d + 1]);
        }
      }
    }

    return { farthest, distances };
  }

  isSolvable() {
    const startCol = Math.floor(this.spawn.x / this.tileSize);
    const startRow = Math.floor(this.spawn.y / this.tileSize);
    const { distances } = this._bfs(this.grid, startCol, startRow);
    return distances[this.exit.row][this.exit.col] !== -1;
  }

  _decorateMaze(grid, startCol, startRow, exitPos) {
    const stepDirs = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];

    for (let r = 1; r < this.rows - 1; r++) {
      for (let c = 1; c < this.cols - 1; c++) {
        if (grid[r][c] !== ".") continue;

        let openNeighbors = 0;
        for (const [dc, dr] of stepDirs) {
          if (grid[r + dr][c + dc] !== "#") openNeighbors++;
        }

        const rand = Math.random();
        // Place torches at intersections or occasional corridors
        if (openNeighbors >= 3 && rand < 0.45) {
          grid[r][c] = "T";
        } else if (openNeighbors === 1 && rand < 0.45) {
          // Dead ends: place broken furniture, cracked pillar, blocked passage, or skulls
          const pick = Math.random();
          if (pick < 0.35) grid[r][c] = "B";
          else if (pick < 0.6) grid[r][c] = "P";
          else if (pick < 0.8) grid[r][c] = "D";
          else grid[r][c] = "S";
        } else if (rand < 0.06) {
          grid[r][c] = "W";
        } else if (rand < 0.1) {
          grid[r][c] = "R";
        } else if (rand < 0.13) {
          grid[r][c] = "T";
        }
      }
    }

    // Ensure start and exit remain intact
    grid[startRow][startCol] = "E";
    grid[exitPos.row][exitPos.col] = "X";
  }

  _parseEntities() {
    this.torches = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const cx = c * this.tileSize + this.tileSize / 2;
        const cy = r * this.tileSize + this.tileSize / 2;

        if (ch === "T") {
          this.torches.push({ x: cx, y: cy, phase: (r * 7 + c * 13) % 100 });
        } else if (ch === "E") {
          this.spawn = { x: cx, y: cy };
        } else if (ch === "X") {
          this.exit = { x: cx, y: cy, col: c, row: r };
        }
      }
    }
  }

  isSolidTile(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return true;
    }
    const ch = this.grid[row][col];
    return ch === "#" || ch === "B" || ch === "P" || ch === "D";
  }

  collidesWithCircle(x, y, radius) {
    const minCol = Math.floor((x - radius) / this.tileSize);
    const maxCol = Math.floor((x + radius) / this.tileSize);
    const minRow = Math.floor((y - radius) / this.tileSize);
    const maxRow = Math.floor((y + radius) / this.tileSize);

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        if (!this.isSolidTile(c, r)) continue;

        const ch =
          r >= 0 && r < this.rows && c >= 0 && c < this.cols
            ? this.grid[r][c]
            : "#";
        const rx = c * this.tileSize;
        const ry = r * this.tileSize;

        if (ch === "P") {
          // Accurate circular hitbox for stone pillars
          const cx = rx + this.tileSize / 2;
          const cy = ry + this.tileSize / 2;
          const dx = x - cx;
          const dy = y - cy;
          const minDist = radius + 11;
          if (dx * dx + dy * dy < minDist * minDist) return true;
        } else if (ch === "B") {
          // Accurate AABB hitbox for broken furniture
          const bx = rx + 6;
          const by = ry + 7;
          const bw = 20;
          const bh = 18;
          const closestX = Math.max(bx, Math.min(x, bx + bw));
          const closestY = Math.max(by, Math.min(y, by + bh));
          const dx = x - closestX;
          const dy = y - closestY;
          if (dx * dx + dy * dy < radius * radius) return true;
        } else {
          // Full-tile AABB for stone walls (#) and blocked passages (D)
          const closestX = Math.max(rx, Math.min(x, rx + this.tileSize));
          const closestY = Math.max(ry, Math.min(y, ry + this.tileSize));
          const dx = x - closestX;
          const dy = y - closestY;
          if (dx * dx + dy * dy < radius * radius) return true;
        }
      }
    }
    return false;
  }

  _buildStaticLayer() {
    const canvas = document.createElement("canvas");
    canvas.width = this.cols * this.tileSize;
    canvas.height = this.rows * this.tileSize;
    const ctx = canvas.getContext("2d");

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const x = c * this.tileSize;
        const y = r * this.tileSize;

        if (ch === "#") {
          this._drawStoneWall(ctx, x, y, r, c);
        } else {
          this._drawFloor(ctx, x, y, r, c);
          if (ch === "B") this._drawBrokenCrate(ctx, x, y);
          else if (ch === "P") this._drawCrackedPillar(ctx, x, y);
          else if (ch === "D") this._drawBlockedPassage(ctx, x, y);
          else if (ch === "S") this._drawSkulls(ctx, x, y);
          else if (ch === "W") this._drawCobweb(ctx, x, y);
          else if (ch === "R") this._drawEerieRune(ctx, x, y);
          else if (ch === "T") this._drawTorchBracket(ctx, x, y);
          else if (ch === "X") this._drawExit(ctx, x, y);
          else if (ch === "H") this._drawHiddenPassage(ctx, x, y);
        }
      }
    }

    return canvas;
  }

  _drawFloor(ctx, x, y, r, c) {
    const ts = this.tileSize;
    const shade = ((r * 3 + c * 5) % 3) * 2;
    ctx.fillStyle = `rgb(${18 + shade}, ${20 + shade}, ${30 + shade})`;
    ctx.fillRect(x, y, ts, ts);

    ctx.strokeStyle = "rgba(8, 10, 16, 0.65)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);

    if ((r * 11 + c * 17) % 7 === 0) {
      ctx.strokeStyle = "rgba(5, 6, 10, 0.7)";
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8);
      ctx.lineTo(x + 14, y + 15);
      ctx.lineTo(x + 22, y + 13);
      ctx.stroke();
    }
  }

  _drawStoneWall(ctx, x, y, r, c) {
    const ts = this.tileSize;
    ctx.fillStyle = "#252936";
    ctx.fillRect(x, y, ts, ts);

    ctx.fillStyle = "#2f3444";
    ctx.fillRect(x + 2, y + 2, ts / 2 - 3, ts / 2 - 3);
    ctx.fillRect(x + ts / 2 + 1, y + 2, ts / 2 - 3, ts / 2 - 3);
    ctx.fillRect(x + 2, y + ts / 2 + 1, ts - 4, ts / 2 - 3);

    ctx.strokeStyle = "#12141c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y + 0.75, ts - 1.5, ts - 1.5);

    if ((r * 7 + c * 13) % 5 === 0) {
      ctx.fillStyle = "rgba(42, 74, 52, 0.35)";
      ctx.fillRect(x + 3, y + ts - 8, 12, 5);
    }
  }

  _drawBrokenCrate(ctx, x, y) {
    ctx.fillStyle = "#4a3525";
    ctx.fillRect(x + 6, y + 8, 18, 16);
    ctx.strokeStyle = "#24180f";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 6, y + 8, 18, 16);

    ctx.strokeStyle = "#6b4d35";
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 8);
    ctx.lineTo(x + 20, y + 22);
    ctx.moveTo(x + 24, y + 10);
    ctx.lineTo(x + 12, y + 24);
    ctx.stroke();

    ctx.fillStyle = "#5c422e";
    ctx.fillRect(x + 22, y + 23, 6, 2);
    ctx.fillRect(x + 3, y + 20, 4, 2);
  }

  _drawCrackedPillar(ctx, x, y) {
    const cx = x + this.tileSize / 2;
    const cy = y + this.tileSize / 2;
    ctx.fillStyle = "#3a3f4f";
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#161922";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = "#11131a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 7);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.stroke();
  }

  _drawBlockedPassage(ctx, x, y) {
    const ts = this.tileSize;
    // Collapsed stone rubble & iron bars
    ctx.fillStyle = "#1f2430";
    ctx.fillRect(x + 2, y + 4, ts - 4, ts - 8);

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    for (let bx = x + 6; bx <= x + ts - 6; bx += 6) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 3);
      ctx.lineTo(bx, y + ts - 3);
      ctx.stroke();
    }

    // Rubble stones at base
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(x + 9, y + 22, 5, 0, Math.PI * 2);
    ctx.arc(x + 20, y + 23, 6, 0, Math.PI * 2);
    ctx.arc(x + 15, y + 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSkulls(ctx, x, y) {
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(x + 14, y + 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + 12, y + 15, 1.5, 1.5);
    ctx.fillRect(x + 15, y + 15, 1.5, 1.5);

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 20);
    ctx.lineTo(x + 25, y + 14);
    ctx.stroke();
  }

  _drawCobweb(ctx, x, y) {
    ctx.strokeStyle = "rgba(203, 213, 225, 0.28)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + 2 + i * 7, y + 22 - i * 4);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 12, 0, Math.PI / 2);
    ctx.stroke();
  }

  _drawEerieRune(ctx, x, y) {
    const cx = x + this.tileSize / 2;
    const cy = y + this.tileSize / 2;
    ctx.strokeStyle = "rgba(153, 27, 27, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 4);
    ctx.lineTo(cx + 5, cy + 4);
    ctx.moveTo(cx + 5, cy - 4);
    ctx.lineTo(cx - 5, cy + 4);
    ctx.stroke();
  }

  _drawTorchBracket(ctx, x, y) {
    const cx = x + this.tileSize / 2;
    const cy = y + this.tileSize / 2;
    ctx.fillStyle = "#3b2f2f";
    ctx.fillRect(cx - 2, cy - 2, 4, 7);
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawHiddenPassage(ctx, x, y) {
    // Walkable secret passage with faint cracked-stone markings
    ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x + 3, y + 3, this.tileSize - 6, this.tileSize - 6);
    ctx.setLineDash([]);
  }

  _drawExit(ctx, x, y) {
    const cx = x + this.tileSize / 2;
    const cy = y + this.tileSize / 2;

    ctx.fillStyle = "rgba(16, 185, 129, 0.25)";
    ctx.fillRect(x + 4, y + 4, this.tileSize - 8, this.tileSize - 8);

    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  render(ctx) {
    ctx.drawImage(this.staticCanvas, 0, 0);
  }
}

export class InputHandler {
  constructor() {
    this.keys = new Set();
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
  }

  _handleKeyDown(event) {
    const relevantKeys = [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "Space",
    ];
    if (relevantKeys.includes(event.code)) {
      event.preventDefault();
    }
    this.keys.add(event.code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  isDown(code) {
    return this.keys.has(code);
  }

  getMovementVector() {
    let dx = 0;
    let dy = 0;

    if (this.isDown("ArrowLeft") || this.isDown("KeyA")) dx -= 1;
    if (this.isDown("ArrowRight") || this.isDown("KeyD")) dx += 1;
    if (this.isDown("ArrowUp") || this.isDown("KeyW")) dy -= 1;
    if (this.isDown("ArrowDown") || this.isDown("KeyS")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    return { dx, dy };
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    this.keys.clear();
  }
}

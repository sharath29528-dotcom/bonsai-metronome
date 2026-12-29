// Input handler for keyboard and pointer events
window.BonsaiInput = class BonsaiInput {
  constructor(canvas) {
    this.canvas = canvas;
    this.actions = {
      beat: false,
      pause: false,
      restart: false,
      start: false
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
  }

  _onKeyDown(e) {
    if (e.repeat) return;

    if (e.code === "Space" || e.code === "KeyJ" || e.code === "KeyK") {
      e.preventDefault();
      this.actions.beat = true;
      this.actions.start = true;
    } else if (e.code === "Enter") {
      e.preventDefault();
      this.actions.start = true;
      this.actions.beat = true;
    } else if (e.code === "KeyP" || e.code === "Escape") {
      e.preventDefault();
      this.actions.pause = true;
    } else if (e.code === "KeyR") {
      e.preventDefault();
      this.actions.restart = true;
    }
  }

  _onPointerDown(e) {
    e.preventDefault();
    this.actions.beat = true;
    this.actions.start = true;
  }

  consume(actionName) {
    if (this.actions[actionName]) {
      this.actions[actionName] = false;
      return true;
    }
    return false;
  }

  clearAll() {
    this.actions.beat = false;
    this.actions.pause = false;
    this.actions.restart = false;
    this.actions.start = false;
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
  }
};

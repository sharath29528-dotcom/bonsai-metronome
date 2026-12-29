// Input handler for keyboard and pointer events
window.BonsaiInput = class BonsaiInput {
  constructor(canvas) {
    this.canvas = canvas;
    this.actions = {
      beat: false,
      pause: false,
      restart: false,
      start: false,
      jump: false,
      switchLane: false,
      selectLevel: 0,
      mute: false,
      help: false
    };
    this.keys = {
      left: false,
      right: false
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
  }

  _onKeyDown(e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      this.keys.left = true;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      this.keys.right = true;
    } else if (e.code === "ArrowUp" || e.code === "KeyW") {
      if (!e.repeat) this.actions.jump = true;
    }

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
    } else if (e.code === "Tab") {
      e.preventDefault();
      this.actions.switchLane = true;
    } else if (e.code >= "Digit1" && e.code <= "Digit5") {
      this.actions.selectLevel = parseInt(e.code.replace("Digit", ""), 10);
    } else if (e.code === "KeyM") {
      e.preventDefault();
      this.actions.mute = true;
    } else if (e.code === "KeyH") {
      e.preventDefault();
      this.actions.help = true;
    }
  }

  _onKeyUp(e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
      this.keys.left = false;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      this.keys.right = false;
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
    window.removeEventListener("keyup", this._onKeyUp);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
  }
};

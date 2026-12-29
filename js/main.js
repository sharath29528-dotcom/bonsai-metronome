// Entry point for Bonsai Metronome
(function () {
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;

    const input = new window.BonsaiInput(canvas);
    const game = new window.BonsaiGame(canvas, input);

    let lastTime = performance.now();

    function loop(now) {
      const dt = Math.min(0.333, (now - lastTime) / 1000);
      lastTime = now;

      game.update(dt);
      game.draw();

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  });
})();

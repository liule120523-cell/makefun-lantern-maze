// Keyboard and mouse input. Keys are tracked as a set so movement reads
// "what is held right now"; one-shot actions go through callbacks.

const MOVE_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput(canvas, handlers) {
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    if (MOVE_KEYS[event.code]) held.add(MOVE_KEYS[event.code]);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'Space') held.add('dash');
    handlers.onAnyKey();
    if (event.code === 'KeyF') handlers.onFlare();
    if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPause();
    if (event.code === 'KeyR') handlers.onRestart();
    if (event.code === 'KeyM') handlers.onMute();
    if (event.code === 'Enter') handlers.onConfirm();
  });

  window.addEventListener('keyup', (event) => {
    if (MOVE_KEYS[event.code]) held.delete(MOVE_KEYS[event.code]);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'Space') held.delete('dash');
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onAnyKey();
    handlers.onClick(x, y);
  });

  return {
    /** Current movement intent: dx/dy in -1..1 plus whether dash is held. */
    moveIntent() {
      return {
        dx: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0),
        dy: (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0),
        dash: held.has('dash'),
      };
    },
    anyMoveKeyHeld() {
      return ['up', 'down', 'left', 'right'].some((k) => held.has(k));
    },
  };
}

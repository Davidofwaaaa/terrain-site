export class InputHandler {
  constructor(canvas, { onStrokeStart, onStrokeMove, onStrokeEnd }) {
    this.canvas = canvas;
    this.onStrokeStart = onStrokeStart;
    this.onStrokeMove = onStrokeMove;
    this.onStrokeEnd = onStrokeEnd;
    this.active = false;
    this.points = [];

    canvas.addEventListener("pointerdown", this.handleDown);
    canvas.addEventListener("pointermove", this.handleMove);
    canvas.addEventListener("pointerup", this.handleUp);
    canvas.addEventListener("pointercancel", this.handleUp);
    canvas.addEventListener("pointerleave", this.handleLeave);
  }

  getPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    const pressure = event.pressure > 0 ? event.pressure : 0.5;
    return { x, y, pressure, time: performance.now() };
  }

  handleDown = (event) => {
    if (event.button !== 0) return;
    this.canvas.setPointerCapture(event.pointerId);
    this.active = true;
    this.points = [this.getPoint(event)];
    this.onStrokeStart?.(this.points);
  };

  handleMove = (event) => {
    if (!this.active) return;
    const point = this.getPoint(event);
    const last = this.points[this.points.length - 1];
    const dx = point.x - last.x;
    const dy = point.y - last.y;
    if (dx * dx + dy * dy < 1) return;
    this.points.push(point);
    this.onStrokeMove?.(this.points);
  };

  finishStroke = () => {
    if (!this.active) return;
    this.active = false;
    const points = this.points;
    this.points = [];
    if (points.length >= 2) this.onStrokeEnd?.(points);
  };

  handleUp = (event) => {
    if (!this.active) return;
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
    this.finishStroke();
  };

  handleLeave = () => {
    this.finishStroke();
  };

  destroy() {
    this.canvas.removeEventListener("pointerdown", this.handleDown);
    this.canvas.removeEventListener("pointermove", this.handleMove);
    this.canvas.removeEventListener("pointerup", this.handleUp);
    this.canvas.removeEventListener("pointercancel", this.handleUp);
    this.canvas.removeEventListener("pointerleave", this.handleLeave);
  }
}

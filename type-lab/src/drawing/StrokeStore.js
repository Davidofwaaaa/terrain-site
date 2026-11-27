export class StrokeStore {
  constructor() {
    this.strokes = [];
    this.brush = {
      size: 36,
      thinning: 0.5,
      smoothing: 0.5,
      streamline: 0.5,
    };
  }

  setBrush(partial) {
    Object.assign(this.brush, partial);
  }

  addStroke(points) {
    if (points.length < 2) return null;
    const stroke = {
      id: crypto.randomUUID(),
      points: points.map((p) => ({ ...p })),
      brush: { ...this.brush },
    };
    this.strokes.push(stroke);
    return stroke;
  }

  undo() {
    return this.strokes.pop() ?? null;
  }

  clear() {
    this.strokes = [];
  }

  get isEmpty() {
    return this.strokes.length === 0;
  }
}

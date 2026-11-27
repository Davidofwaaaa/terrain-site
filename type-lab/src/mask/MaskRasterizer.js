import getStroke from "perfect-freehand";

function strokePolygon(points, brush) {
  const outline = getStroke(
    points.map((p) => [p.x, p.y, p.pressure]),
    {
      size: brush.size,
      thinning: brush.thinning,
      smoothing: brush.smoothing,
      streamline: brush.streamline,
      simulatePressure: true,
    },
  );

  if (outline.length < 3) return null;
  return outline;
}

function drawPolygon(ctx, polygon) {
  ctx.beginPath();
  ctx.moveTo(polygon[0][0], polygon[0][1]);
  for (let i = 1; i < polygon.length; i++) {
    ctx.lineTo(polygon[i][0], polygon[i][1]);
  }
  ctx.closePath();
  ctx.fill();
}

export class MaskRasterizer {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
  }

  rasterize(strokes, width, height, { previewStroke = null } = {}) {
    this.canvas.width = width;
    this.canvas.height = height;

    const ctx = this.ctx;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fff";
    ctx.globalCompositeOperation = "source-over";

    const allStrokes = previewStroke ? [...strokes, previewStroke] : strokes;

    for (const stroke of allStrokes) {
      const polygon = strokePolygon(stroke.points, stroke.brush);
      if (polygon) drawPolygon(ctx, polygon);
    }

    return this.canvas;
  }
}

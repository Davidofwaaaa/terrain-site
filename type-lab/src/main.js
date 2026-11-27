import { StrokeStore } from "./drawing/StrokeStore.js";
import { InputHandler } from "./drawing/InputHandler.js";
import { MaskRasterizer } from "./mask/MaskRasterizer.js";
import { Renderer } from "./gl/Renderer.js";
import { exportHighRes } from "./export/exporter.js";
import { bindControls } from "./ui/controls.js";

const DISPLAY_SIZE = 1024;

const canvas = document.getElementById("gl-canvas");
const frame = document.getElementById("canvas-frame");
const hint = document.getElementById("canvas-hint");
const exportStatus = document.getElementById("export-status");

const store = new StrokeStore();
const rasterizer = new MaskRasterizer();
const renderer = new Renderer(canvas);

let previewPoints = null;
let displayWidth = DISPLAY_SIZE;
let displayHeight = DISPLAY_SIZE;
let rafId = 0;

function scheduleRender() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    renderFrame();
  });
}

function renderFrame() {
  const previewStroke = previewPoints
    ? { points: previewPoints, brush: { ...store.brush } }
    : null;

  const maskCanvas = rasterizer.rasterize(store.strokes, displayWidth, displayHeight, {
    previewStroke,
  });

  renderer.uploadMask(maskCanvas);
  renderer.render();
  hint.classList.toggle("is-hidden", !store.isEmpty || previewPoints);
}

function resizeDisplay() {
  const rect = frame.getBoundingClientRect();
  const size = Math.max(1, Math.floor(Math.min(rect.width, rect.height)));
  if (size === displayWidth && size === displayHeight) return;
  displayWidth = size;
  displayHeight = size;
  renderer.resize(displayWidth, displayHeight);
  scheduleRender();
}

function restoreDisplaySize() {
  renderer.resize(displayWidth, displayHeight);
  scheduleRender();
}

async function handleExport() {
  const exportWidth = Number(document.getElementById("export-width").value);
  const btn = document.getElementById("btn-export");
  btn.disabled = true;
  exportStatus.textContent = "Rendering export…";

  try {
    const result = await exportHighRes({
      strokes: store.strokes,
      rasterizer,
      renderer,
      targetWidth: exportWidth,
      modulators: { ...renderer.modulators },
    });
    exportStatus.textContent = `Exported ${result.filename}`;
  } catch (error) {
    exportStatus.textContent = error.message;
  } finally {
    restoreDisplaySize();
    btn.disabled = false;
  }
}

bindControls(document, {
  onChange: (key, value) => {
    if (key === "brushSize") {
      store.setBrush({ size: value });
      return;
    }
    if (key === "brushThinning") {
      store.setBrush({ thinning: value });
      return;
    }
    renderer.setModulators({ [key]: value });
    scheduleRender();
  },
  onInkColor: (hex) => {
    renderer.setInkColorHex(hex);
    scheduleRender();
  },
  onPaperColor: (hex) => {
    renderer.setPaperColorHex(hex);
    scheduleRender();
  },
  onUndo: () => {
    store.undo();
    scheduleRender();
  },
  onClear: () => {
    store.clear();
    previewPoints = null;
    scheduleRender();
  },
  onExport: handleExport,
});

new InputHandler(canvas, {
  onStrokeStart: (points) => {
    previewPoints = points;
    scheduleRender();
  },
  onStrokeMove: (points) => {
    previewPoints = points;
    scheduleRender();
  },
  onStrokeEnd: (points) => {
    previewPoints = null;
    store.addStroke(points);
    scheduleRender();
  },
});

const resizeObserver = new ResizeObserver(() => resizeDisplay());
resizeObserver.observe(frame);

renderer.resize(displayWidth, displayHeight);
scheduleRender();

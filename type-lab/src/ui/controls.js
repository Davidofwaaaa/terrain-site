const TOGGLES = [
  ["mod-glitch", "glitchEnabled"],
  ["mod-warp", "warpEnabled"],
  ["mod-ripple", "rippleEnabled"],
  ["mod-swirl", "swirlEnabled"],
  ["mod-pixelate", "pixelateEnabled"],
  ["mod-flow", "flowEnabled"],
  ["mod-grain", "grainEnabled"],
  ["mod-cellular", "cellularEnabled"],
  ["mod-turbulence", "turbulenceEnabled"],
  ["mod-speckle", "speckleEnabled"],
  ["mod-dither", "ditherEnabled"],
  ["mod-edge", "edgeEnabled"],
  ["mod-erode", "erodeEnabled"],
  ["mod-dilate", "dilateEnabled"],
  ["mod-feather", "featherEnabled"],
  ["mod-threshold", "thresholdEnabled"],
  ["mod-invert", "invertEnabled"],
];

const SLIDERS = [
  ["glitch-amount", "glitch-amount-value", "glitchAmount", 0.01, 2],
  ["warp-amount", "warp-amount-value", "warpAmount", 0.01, 2],
  ["warp-scale", "warp-scale-value", "warpScale", 1, 1],
  ["ripple-amount", "ripple-amount-value", "rippleAmount", 0.01, 2],
  ["ripple-scale", "ripple-scale-value", "rippleScale", 1, 1],
  ["swirl-amount", "swirl-amount-value", "swirlAmount", 0.01, 2],
  ["pixelate-amount", "pixelate-amount-value", "pixelateAmount", 0.01, 2],
  ["flow-scale", "flow-scale-value", "flowScale", 1, 1],
  ["flow-density", "flow-density-value", "flowDensity", 0.01, 2],
  ["grain-amount", "grain-amount-value", "grainAmount", 0.01, 2],
  ["cellular-scale", "cellular-scale-value", "cellularScale", 1, 1],
  ["cellular-strength", "cellular-strength-value", "cellularStrength", 0.01, 2],
  ["turbulence-amount", "turbulence-amount-value", "turbulenceAmount", 0.01, 2],
  ["turbulence-scale", "turbulence-scale-value", "turbulenceScale", 1, 1],
  ["speckle-amount", "speckle-amount-value", "speckleAmount", 0.01, 2],
  ["speckle-scale", "speckle-scale-value", "speckleScale", 0.1, 1],
  ["dither-strength", "dither-strength-value", "ditherStrength", 0.01, 2],
  ["edge-amount", "edge-amount-value", "edgeAmount", 0.01, 2],
  ["erode-amount", "erode-amount-value", "erodeAmount", 0.01, 2],
  ["dilate-amount", "dilate-amount-value", "dilateAmount", 0.01, 2],
  ["feather-amount", "feather-amount-value", "featherAmount", 0.01, 2],
  ["threshold-amount", "threshold-amount-value", "thresholdAmount", 0.01, 2],
  ["brush-size", "brush-size-value", "brushSize", 1, 0],
  ["brush-thinning", "brush-thinning-value", "brushThinning", 0.01, 2],
];

function formatValue(value, decimals) {
  if (decimals === 0) return String(Math.round(value));
  return value.toFixed(decimals);
}

export function bindControls(root, handlers) {
  for (const [inputId, outputId, key, scale, decimals] of SLIDERS) {
    const input = root.querySelector(`#${inputId}`);
    const output = root.querySelector(`#${outputId}`);
    if (!input || !output) continue;

    const emit = () => {
      const value = Number(input.value) * scale;
      output.textContent = formatValue(value, decimals);
      handlers.onChange(key, value);
    };

    input.addEventListener("input", emit);
    emit();
  }

  for (const [id, key] of TOGGLES) {
    const input = root.querySelector(`#${id}`);
    if (!input) continue;
    const emit = () => handlers.onChange(key, input.checked);
    input.addEventListener("change", emit);
    emit();
  }

  const inkColor = root.querySelector("#ink-color");
  const paperColor = root.querySelector("#paper-color");
  inkColor?.addEventListener("input", () => handlers.onInkColor(inkColor.value));
  paperColor?.addEventListener("input", () => handlers.onPaperColor(paperColor.value));
  handlers.onInkColor(inkColor?.value ?? "#000000");
  handlers.onPaperColor(paperColor?.value ?? "#ffffff");

  root.querySelector("#btn-undo")?.addEventListener("click", handlers.onUndo);
  root.querySelector("#btn-clear")?.addEventListener("click", handlers.onClear);
  root.querySelector("#btn-export")?.addEventListener("click", handlers.onExport);
}

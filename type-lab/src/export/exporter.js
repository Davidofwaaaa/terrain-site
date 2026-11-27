export async function exportHighRes({
  strokes,
  rasterizer,
  renderer,
  targetWidth,
  modulators,
}) {
  if (!strokes.length) {
    throw new Error("Nothing to export — draw something first.");
  }

  const aspect = renderer.renderHeight / renderer.renderWidth;
  const targetHeight = Math.max(1, Math.round(targetWidth * aspect));

  const maskCanvas = rasterizer.rasterize(strokes, targetWidth, targetHeight);
  renderer.resize(targetWidth, targetHeight);
  renderer.setModulators(modulators);
  renderer.uploadMask(maskCanvas);
  renderer.render({ time: 42 });

  const blob = await renderer.toBlob("image/png");
  const filename = `type-lab-${targetWidth}x${targetHeight}.png`;
  downloadBlob(blob, filename);

  return { width: targetWidth, height: targetHeight, filename };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

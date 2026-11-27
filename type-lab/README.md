# Type Lab

Draw gestural strokes in the browser. Modulators texture the ink inside your drawn shapes. Export at high resolution for print.

## Run locally

```bash
cd type-lab
npm install
npm run dev
```

Open [http://localhost:5174](http://localhost:5174).

## Usage

1. Draw on the white canvas with mouse, trackpad, or stylus.
2. Adjust modulators in the sidebar (flow lines, dither, edge noise, glitch).
3. Set export width (default 4096px) and click **Export PNG**.

Exports re-rasterize all strokes at the target resolution, so quality scales with export size.

## Stack

- Vite + vanilla JS
- `perfect-freehand` for pressure-sensitive strokes
- WebGL2 fragment shader modulator pipeline
- Vector stroke history for lossless high-res export

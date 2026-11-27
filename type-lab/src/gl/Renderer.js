import vertSource from "./shaders/vert.glsl?raw";
import fragSource from "./shaders/composite.frag.glsl?raw";
import { DEFAULT_MODULATORS } from "../modulators/defaults.js";

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log || "Shader compile failed");
  }
  return shader;
}

function createProgram(gl, vert, frag) {
  const program = gl.createProgram();
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(log || "Program link failed");
  }
  return program;
}

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((c) => c / 255);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });

    if (!this.gl) {
      throw new Error("WebGL2 is required for Type Lab.");
    }

    this.gl.disable(this.gl.DEPTH_TEST);

    const gl = this.gl;
    const vert = compileShader(gl, gl.VERTEX_SHADER, vertSource);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
    this.program = createProgram(gl, vert, frag);

    this.attribs = {
      position: gl.getAttribLocation(this.program, "a_position"),
    };

    this.uniforms = {
      mask: gl.getUniformLocation(this.program, "u_mask"),
      resolution: gl.getUniformLocation(this.program, "u_resolution"),
      time: gl.getUniformLocation(this.program, "u_time"),
      glitchEnabled: gl.getUniformLocation(this.program, "u_glitchEnabled"),
      glitchAmount: gl.getUniformLocation(this.program, "u_glitchAmount"),
      warpEnabled: gl.getUniformLocation(this.program, "u_warpEnabled"),
      warpAmount: gl.getUniformLocation(this.program, "u_warpAmount"),
      warpScale: gl.getUniformLocation(this.program, "u_warpScale"),
      rippleEnabled: gl.getUniformLocation(this.program, "u_rippleEnabled"),
      rippleAmount: gl.getUniformLocation(this.program, "u_rippleAmount"),
      rippleScale: gl.getUniformLocation(this.program, "u_rippleScale"),
      swirlEnabled: gl.getUniformLocation(this.program, "u_swirlEnabled"),
      swirlAmount: gl.getUniformLocation(this.program, "u_swirlAmount"),
      pixelateEnabled: gl.getUniformLocation(this.program, "u_pixelateEnabled"),
      pixelateAmount: gl.getUniformLocation(this.program, "u_pixelateAmount"),
      flowEnabled: gl.getUniformLocation(this.program, "u_flowEnabled"),
      flowScale: gl.getUniformLocation(this.program, "u_flowScale"),
      flowDensity: gl.getUniformLocation(this.program, "u_flowDensity"),
      grainEnabled: gl.getUniformLocation(this.program, "u_grainEnabled"),
      grainAmount: gl.getUniformLocation(this.program, "u_grainAmount"),
      cellularEnabled: gl.getUniformLocation(this.program, "u_cellularEnabled"),
      cellularScale: gl.getUniformLocation(this.program, "u_cellularScale"),
      cellularStrength: gl.getUniformLocation(this.program, "u_cellularStrength"),
      turbulenceEnabled: gl.getUniformLocation(this.program, "u_turbulenceEnabled"),
      turbulenceAmount: gl.getUniformLocation(this.program, "u_turbulenceAmount"),
      turbulenceScale: gl.getUniformLocation(this.program, "u_turbulenceScale"),
      speckleEnabled: gl.getUniformLocation(this.program, "u_speckleEnabled"),
      speckleAmount: gl.getUniformLocation(this.program, "u_speckleAmount"),
      speckleScale: gl.getUniformLocation(this.program, "u_speckleScale"),
      ditherEnabled: gl.getUniformLocation(this.program, "u_ditherEnabled"),
      ditherStrength: gl.getUniformLocation(this.program, "u_ditherStrength"),
      edgeEnabled: gl.getUniformLocation(this.program, "u_edgeEnabled"),
      edgeAmount: gl.getUniformLocation(this.program, "u_edgeAmount"),
      erodeEnabled: gl.getUniformLocation(this.program, "u_erodeEnabled"),
      erodeAmount: gl.getUniformLocation(this.program, "u_erodeAmount"),
      dilateEnabled: gl.getUniformLocation(this.program, "u_dilateEnabled"),
      dilateAmount: gl.getUniformLocation(this.program, "u_dilateAmount"),
      featherEnabled: gl.getUniformLocation(this.program, "u_featherEnabled"),
      featherAmount: gl.getUniformLocation(this.program, "u_featherAmount"),
      thresholdEnabled: gl.getUniformLocation(this.program, "u_thresholdEnabled"),
      thresholdAmount: gl.getUniformLocation(this.program, "u_thresholdAmount"),
      inkColor: gl.getUniformLocation(this.program, "u_inkColor"),
      paperColor: gl.getUniformLocation(this.program, "u_paperColor"),
      invertEnabled: gl.getUniformLocation(this.program, "u_invertEnabled"),
    };

    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    this.maskTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.modulators = structuredClone(DEFAULT_MODULATORS);
    this.renderWidth = 1;
    this.renderHeight = 1;
  }

  setModulators(values) {
    Object.assign(this.modulators, values);
  }

  setInkColorHex(hex) {
    this.modulators.inkColor = hexToRgb(hex);
  }

  setPaperColorHex(hex) {
    this.modulators.paperColor = hexToRgb(hex);
  }

  resize(width, height) {
    this.renderWidth = width;
    this.renderHeight = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
  }

  uploadMask(maskCanvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  render({ time = performance.now() * 0.001 } = {}) {
    const gl = this.gl;
    const m = this.modulators;
    const u = this.uniforms;

    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(this.attribs.position);
    gl.vertexAttribPointer(this.attribs.position, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    gl.uniform1i(u.mask, 0);

    gl.uniform2f(u.resolution, this.renderWidth, this.renderHeight);
    gl.uniform1f(u.time, time);

    gl.uniform1i(u.glitchEnabled, m.glitchEnabled ? 1 : 0);
    gl.uniform1f(u.glitchAmount, m.glitchAmount);
    gl.uniform1i(u.warpEnabled, m.warpEnabled ? 1 : 0);
    gl.uniform1f(u.warpAmount, m.warpAmount);
    gl.uniform1f(u.warpScale, m.warpScale);
    gl.uniform1i(u.rippleEnabled, m.rippleEnabled ? 1 : 0);
    gl.uniform1f(u.rippleAmount, m.rippleAmount);
    gl.uniform1f(u.rippleScale, m.rippleScale);
    gl.uniform1i(u.swirlEnabled, m.swirlEnabled ? 1 : 0);
    gl.uniform1f(u.swirlAmount, m.swirlAmount);
    gl.uniform1i(u.pixelateEnabled, m.pixelateEnabled ? 1 : 0);
    gl.uniform1f(u.pixelateAmount, m.pixelateAmount);

    gl.uniform1i(u.flowEnabled, m.flowEnabled ? 1 : 0);
    gl.uniform1f(u.flowScale, m.flowScale);
    gl.uniform1f(u.flowDensity, m.flowDensity);
    gl.uniform1i(u.grainEnabled, m.grainEnabled ? 1 : 0);
    gl.uniform1f(u.grainAmount, m.grainAmount);
    gl.uniform1i(u.cellularEnabled, m.cellularEnabled ? 1 : 0);
    gl.uniform1f(u.cellularScale, m.cellularScale);
    gl.uniform1f(u.cellularStrength, m.cellularStrength);
    gl.uniform1i(u.turbulenceEnabled, m.turbulenceEnabled ? 1 : 0);
    gl.uniform1f(u.turbulenceAmount, m.turbulenceAmount);
    gl.uniform1f(u.turbulenceScale, m.turbulenceScale);
    gl.uniform1i(u.speckleEnabled, m.speckleEnabled ? 1 : 0);
    gl.uniform1f(u.speckleAmount, m.speckleAmount);
    gl.uniform1f(u.speckleScale, m.speckleScale);
    gl.uniform1i(u.ditherEnabled, m.ditherEnabled ? 1 : 0);
    gl.uniform1f(u.ditherStrength, m.ditherStrength);
    gl.uniform1i(u.edgeEnabled, m.edgeEnabled ? 1 : 0);
    gl.uniform1f(u.edgeAmount, m.edgeAmount);

    gl.uniform1i(u.erodeEnabled, m.erodeEnabled ? 1 : 0);
    gl.uniform1f(u.erodeAmount, m.erodeAmount);
    gl.uniform1i(u.dilateEnabled, m.dilateEnabled ? 1 : 0);
    gl.uniform1f(u.dilateAmount, m.dilateAmount);
    gl.uniform1i(u.featherEnabled, m.featherEnabled ? 1 : 0);
    gl.uniform1f(u.featherAmount, m.featherAmount);
    gl.uniform1i(u.thresholdEnabled, m.thresholdEnabled ? 1 : 0);
    gl.uniform1f(u.thresholdAmount, m.thresholdAmount);

    gl.uniform3fv(u.inkColor, m.inkColor);
    gl.uniform3fv(u.paperColor, m.paperColor);
    gl.uniform1i(u.invertEnabled, m.invertEnabled ? 1 : 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  toBlob(type = "image/png") {
    return new Promise((resolve, reject) => {
      this.canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Export failed"));
      }, type);
    });
  }
}

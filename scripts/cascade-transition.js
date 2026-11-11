// Animation de fermeture et d'ouverture de WavenSurvival, avec le fond du site.
(function () {
  "use strict";

  if (window.CascadeTransition) return;

  const MASK_URL = new URL("../assets/transition/waven-hex-mask.png", document.currentScript.src).href;
  const CLOSE_MS = 750;
  const PAUSE_MS = 300;
  const OPEN_MS = 750;
  const HEX_R = 104;
  const HEX_W = Math.sqrt(3) * HEX_R;
  const HEX_H = 2 * HEX_R;
  const HEX_STEP_X = HEX_W;
  const HEX_STEP_Y = HEX_H * 0.75;
  const imageCache = new Map();
  let running = false;

  const loadImage = (url) => {
    if (!url) return Promise.resolve(null);
    if (imageCache.has(url)) return imageCache.get(url);

    const pending = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        imageCache.delete(url);
        resolve(null);
      };
      image.src = url;
    });
    imageCache.set(url, pending);
    return pending;
  };

  const vertexSource = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  // Portage du calcul d'alpha de WavenHexTransition.shader.
  const fragmentSource = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D hexGradient;
    uniform float aspect;
    uniform float progress;

    void main() {
      vec2 tile = uv * vec2(8.75, 10.0 * aspect);
      vec3 hexa = texture2D(hexGradient, fract(tile)).rgb;
      float gradient = (floor(tile.x) + hexa.r) * 0.1;
      vec2 phase = 1.5 * clamp(vec2(progress * 2.0, progress * 2.0 - 1.0), 0.0, 1.0);
      float grow = (1.0 - smoothstep(phase.x - 0.5, phase.x, gradient))
        * smoothstep(phase.y - 0.5, phase.y, gradient);
      float threshold = clamp(((1.0 - hexa.b) - grow * 1.2) / -0.2, 0.0, 1.0);
      float alpha = threshold * threshold * (3.0 - 2.0 * threshold);
      gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
    }
  `;

  const compileShader = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  };

  const createMask = (image, width, height) => {
    const mask = document.createElement("canvas");
    mask.width = width;
    mask.height = height;
    const gl = mask.getContext("webgl", { depth: false, antialias: false });
    if (!gl) return null;

    try {
      const program = gl.createProgram();
      const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program));
      }
      gl.useProgram(program);
      gl.viewport(0, 0, width, height);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, "hexGradient"), 0);
      gl.uniform1f(gl.getUniformLocation(program, "aspect"), height / width);
      const progress = gl.getUniformLocation(program, "progress");

      return {
        canvas: mask,
        draw(value) {
          gl.uniform1f(progress, value);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
        release() {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
      };
    } catch (error) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      throw error;
    }
  };

  const createBackdrop = (image, width, height, viewportCover) => {
    const backdrop = document.createElement("canvas");
    backdrop.width = width;
    backdrop.height = height;
    const context = backdrop.getContext("2d");

    context.fillStyle = "#0b0d16";
    context.fillRect(0, 0, width, height);
    if (image) {
      const frameWidth = viewportCover ? width : (Math.ceil(width / HEX_STEP_X) + 4) * HEX_STEP_X;
      const frameHeight = viewportCover ? height : (Math.ceil(height / HEX_STEP_Y) + 4) * HEX_STEP_Y;
      const scale = Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight);
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      const x = (frameWidth - imageWidth) / 2 - (viewportCover ? 0 : HEX_STEP_X);
      const y = (frameHeight - imageHeight) / 2 - (viewportCover ? 0 : HEX_STEP_Y);
      context.drawImage(image, x, y, imageWidth, imageHeight);
    }

    const veil = context.createLinearGradient(0, 0, 0, height);
    veil.addColorStop(0, "rgba(2,3,8,0.75)");
    veil.addColorStop(1, "rgba(2,3,8,0.88)");
    context.fillStyle = veil;
    context.fillRect(0, 0, width, height);
    return backdrop;
  };

  const animate = (duration, draw) => new Promise((resolve, reject) => {
    let start;
    const frame = (now) => {
      start ??= now;
      const t = Math.min((now - start) / duration, 1);
      try {
        draw(t * t * (3 - 2 * t));
        if (t < 1) window.requestAnimationFrame(frame);
        else resolve();
      } catch (error) {
        reject(error);
      }
    };
    window.requestAnimationFrame(frame);
  });

  const runTransition = async ({ bgImageUrl, applySwap, done, viewportCover }) => {
    if (typeof applySwap !== "function" || running) return;
    if (!window.matchMedia("(min-width: 721px)").matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applySwap();
      done?.();
      return;
    }

    running = true;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    let overlay;
    let mask;
    let swapped = false;
    root.style.overflow = "hidden";
    try {
      const [image, gradient] = await Promise.all([loadImage(bgImageUrl), loadImage(MASK_URL)]);
      if (!gradient) return;

      const width = window.innerWidth;
      const height = window.innerHeight;
      mask = createMask(gradient, width, height);
      if (!mask) return;
      const backdrop = createBackdrop(image, width, height, viewportCover);
      overlay = document.createElement("canvas");
      overlay.className = "cascade-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.width = width;
      overlay.height = height;
      overlay.style.background = "transparent";
      overlay.style.width = "100vw";
      overlay.style.height = "100vh";
      const context = overlay.getContext("2d");

      const draw = (progress) => {
        mask.draw(progress);
        context.globalCompositeOperation = "copy";
        context.drawImage(backdrop, 0, 0);
        context.globalCompositeOperation = "destination-in";
        context.drawImage(mask.canvas, 0, 0);
      };

      document.body.appendChild(overlay);
      await animate(CLOSE_MS, (phase) => draw(phase * 0.5));
      swapped = true;
      applySwap();
      await new Promise((resolve) => window.setTimeout(resolve, PAUSE_MS));
      await animate(OPEN_MS, (phase) => draw(0.5 + phase * 0.5));
    } finally {
      overlay?.remove();
      mask?.release();
      root.style.overflow = previousOverflow;
      running = false;
      try {
        if (!swapped) applySwap();
      } finally {
        done?.();
      }
    }
  };

  window.CascadeTransition = { run: runTransition, HEX_R, HEX_W, HEX_H, HEX_STEP_X, HEX_STEP_Y };
})();

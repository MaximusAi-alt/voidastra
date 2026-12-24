(function () {
  "use strict";

  const PI = Math.PI;
  const TAU = 2 * PI;
  const NORMAL = [-0.428, 0.898, -0.101];
  const VERTEX = `
    attribute vec2 position;
    varying vec2 screen;
    void main() {
      screen = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }`;
  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D field;
    uniform vec3 right, up, forward;
    uniform vec2 extent;
    varying vec2 screen;
    void main() {
      vec3 ray = normalize(forward + right * screen.x * extent.x + up * screen.y * extent.y);
      float u = 0.5 + atan(ray.x, ray.z) * 0.159154943;
      float v = 0.5 - asin(clamp(ray.y, -1.0, 1.0)) * 0.318309886;
      gl_FragColor = vec4(texture2D(field, vec2(u, v)).rgb, 1.0);
    }`;

  function clamp(value, lo = 0, hi = 1) {
    return Math.max(lo, Math.min(hi, value));
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function randomGenerator(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function makeNoise() {
    const side = 64;
    const table = new Float32Array(side ** 3);
    const random = randomGenerator(41833807);
    for (let index = 0; index < table.length; index++) table[index] = random();
    return (x, y, z) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const tx = x - ix;
      const ty = y - iy;
      const tz = z - iz;
      const u = tx * tx * (3 - 2 * tx);
      const v = ty * ty * (3 - 2 * ty);
      const w = tz * tz * (3 - 2 * tz);
      const a = ix & 63;
      const b = (ix + 1) & 63;
      const c = (iy & 63) * side;
      const d = ((iy + 1) & 63) * side;
      const e = (iz & 63) * side * side;
      const f = ((iz + 1) & 63) * side * side;
      return mix(
        mix(mix(table[e + c + a], table[e + c + b], u), mix(table[e + d + a], table[e + d + b], u), v),
        mix(mix(table[f + c + a], table[f + c + b], u), mix(table[f + d + a], table[f + d + b], u), v), w
      );
    };
  }

  function drawMist(canvas, simplified, orbital) {
    const width = simplified ? 1024 : 1280;
    const height = width / 2;
    const mist = document.createElement("canvas");
    mist.width = width;
    mist.height = height;
    const context = mist.getContext("2d");
    const field = context.createImageData(width, height);
    const pixels = field.data;
    const noise = makeNoise();
    const random = randomGenerator(837201);
    const longitudes = new Float32Array(width * 2);
    for (let col = 0; col < width; col++) {
      const longitude = ((col + 0.5) / width - 0.5) * TAU;
      longitudes[col * 2] = Math.sin(longitude);
      longitudes[col * 2 + 1] = Math.cos(longitude);
    }

    for (let row = 0; row < height; row++) {
      const latitude = (0.5 - (row + 0.5) / height) * PI;
      const y = Math.sin(latitude);
      const latitudeCosine = Math.cos(latitude);
      for (let col = 0; col < width; col++) {
        const x = longitudes[col * 2] * latitudeCosine;
        const z = longitudes[col * 2 + 1] * latitudeCosine;
        const plane = x * NORMAL[0] + y * NORMAL[1] + z * NORMAL[2];
        const grain = random() - 0.5;
        const offset = (row * width + col) * 4;
        if (Math.abs(plane) > 0.57) {
          pixels[offset] = 2 + grain;
          pixels[offset + 1] = 3 + grain;
          pixels[offset + 2] = 8 + 2 * grain;
          pixels[offset + 3] = 255;
          continue;
        }

        const bend = noise(x * 3 + 7, y * 3, z * 3) - 0.46;
        const waves = noise(x * 7, y * 7 + 13, z * 7) - 0.5;
        const distance = plane - 0.21 * bend - 0.11 * waves;
        const latitudeFalloff = Math.max(0, 1 - Math.abs(plane) / 0.57);
        const envelope = Math.exp(-distance * distance * 13) * latitudeFalloff;
        const ribbon = Math.exp(-((distance + 0.027) ** 2) * 112);
        const scale = 16;
        const sx = x * scale + 4.8 * bend;
        const sy = y * scale + 6.2 * waves;
        const sz = z * scale + 11.3;
        const plume = noise(sx, sy, sz);
        const curls = noise(sx * 2.15 + 9, sy * 2.15, sz * 2.15);
        const detail = noise(sx * 4.35, sy * 4.35, sz * 4.35);
        const filaments = noise(sx * 8.7, sy * 8.7, sz * 8.7);
        const texture = plume * 0.39 + curls * 0.28 + detail * 0.21 + filaments * 0.12;
        const turbulent = clamp((texture - 0.30) * 2.6);
        const knots = Math.pow(turbulent, 2.5);
        const dust = Math.exp(-((distance - 0.035 - 0.16 * (plume - 0.5)) ** 2) * 490);
        const dustVeil = clamp((curls + 0.65 * detail - 0.60) * 1.8);
        const transmission = 1 - dust * (0.31 + 0.59 * dustVeil);
        const bright = envelope * transmission * (14 + 47 * turbulent + 145 * knots * ribbon);
        const colorNoise = noise(x * 4 + 25, y * 4, z * 4);
        const warmth = clamp(0.67 - 1.85 * x * z + 1.05 * (colorNoise - 0.51) - distance * 0.81);
        const heat = orbital ? 0.06 + 0.65 * warmth : warmth;
        const blueHalo = envelope * (1 - heat) * clamp(0.29 - 1.9 * distance) * (17 + turbulent * 48);
        const rust = envelope * transmission * heat * heat * (0.26 + knots) * 36;
        pixels[offset] = 2 + bright * mix(0.30, 1.70, heat) + rust + grain;
        pixels[offset + 1] = 3 + bright * mix(0.73, 0.89, heat) + blueHalo * 0.24 + 1.5 * grain;
        pixels[offset + 2] = 8 + bright * mix(1.68, 0.29, heat) + blueHalo + 2 * grain;
        if (orbital) {
          const cloud = envelope * transmission * (6 + 33 * knots);
          pixels[offset + 1] += cloud * .36;
          pixels[offset + 2] += cloud * (1.24 - .85 * heat);
        }
        pixels[offset + 3] = 255;
      }
    }
    context.putImageData(field, 0, 0);
    const target = canvas.getContext("2d");
    target.imageSmoothingQuality = "high";
    target.drawImage(mist, 0, 0, canvas.width, canvas.height);
  }

  function drawStars(canvas) {
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const density = width / 4096;
    const random = randomGenerator(56120113);
    const pigments = ["171,194,255", "211,223,255", "255,241,217", "255,205,158"];
    const count = width <= 2048 ? 23500 : 46000;
    for (let index = 0; index < count; index++) {
      const longitude = (random() - 0.5) * TAU;
      const sineLatitude = 2 * random() - 1;
      const latitude = Math.asin(sineLatitude);
      const cosLatitude = Math.cos(latitude);
      const plane = Math.sin(longitude) * cosLatitude * NORMAL[0] +
        sineLatitude * NORMAL[1] + Math.cos(longitude) * cosLatitude * NORMAL[2];
      const cluster = Math.exp(-plane * plane * 38);
      if (random() > 0.26 + 0.74 * cluster) continue;

      const magnitude = random();
      const x = (longitude / TAU + 0.5) * width;
      const y = (0.5 - latitude / PI) * height;
      const color = pigments[Math.floor(random() * pigments.length)];
      const brightness = 0.15 + Math.pow(magnitude, 5) * 0.72;
      const radius = Math.max(0.45, (0.58 + 1.22 * Math.pow(magnitude, 8)) * density);
      context.fillStyle = "rgba(" + color + "," + brightness.toFixed(2) + ")";
      context.beginPath();
      context.ellipse(x, y, radius / Math.max(0.24, cosLatitude), radius, 0, 0, TAU);
      context.fill();
      if (magnitude > 0.976) {
        context.fillStyle = "rgba(" + color + ",0.13)";
        context.fillRect(x - 2.1 * density, y - 2.1 * density, 4.2 * density, 4.2 * density);
      }
    }

    // A sparse set of bright guide stars sits in the same fixed sky coordinates on every visit.
    const guideStars = [
      [-0.46, 0.31, 14, "143,181,255"], [0.30, 0.37, 23, "130,190,255"],
      [-0.26, -0.12, 18, "255,190,114"], [0.57, -0.28, 18, "177,201,255"],
      [-0.79, -0.33, 22, "255,179,107"], [0.14, -0.39, 11, "160,177,255"],
      [0.72, 0.21, 17, "145,183,255"], [-1.96, -0.27, 24, "158,190,255"],
      [1.9, 0.56, 21, "255,190,122"], [2.75, -0.13, 18, "157,213,255"]
    ];
    for (const [longitude, latitude, magnitude, color] of guideStars) {
      const x = (longitude / TAU + 0.5) * width;
      const y = (0.5 - latitude / PI) * height;
      const radius = magnitude * density;
      const halo = context.createRadialGradient(x, y, 0, x, y, radius);
      halo.addColorStop(0, "rgba(255,250,242,1)");
      halo.addColorStop(0.12, "rgba(" + color + ",0.86)");
      halo.addColorStop(0.3, "rgba(" + color + ",0.22)");
      halo.addColorStop(1, "rgba(" + color + ",0)");
      context.fillStyle = halo;
      context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      context.fillStyle = halo;
      context.fillRect(x - radius * 2, y - 0.52, 4 * radius, 1.04);
      context.fillRect(x - 0.52, y - radius, 1.04, 2 * radius);
      context.fillStyle = "#fff9ed";
      context.beginPath();
      context.arc(x, y, Math.max(0.7, 1.65 * density), 0, TAU);
      context.fill();
    }
  }

  function makeField(maxSize, narrow, orbital) {
    const canvas = document.createElement("canvas");
    canvas.width = maxSize;
    canvas.height = maxSize / 2;
    drawMist(canvas, narrow, orbital);
    drawStars(canvas);
    return canvas;
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  function prepareWebGL(gl, field) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, field);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const program = gl.createProgram();
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    const positions = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const right = gl.getUniformLocation(program, "right");
    const up = gl.getUniformLocation(program, "up");
    const forward = gl.getUniformLocation(program, "forward");
    const extent = gl.getUniformLocation(program, "extent");
    gl.uniform1i(gl.getUniformLocation(program, "field"), 0);

    return (yaw, pitch, fovY) => {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const height = gl.drawingBufferHeight;
      const width = gl.drawingBufferWidth;
      const span = Math.tan(fovY / 2);
      gl.viewport(0, 0, width, height);
      gl.uniform3f(right, cy, 0, -sy);
      gl.uniform3f(up, -sy * sp, cp, -cy * sp);
      gl.uniform3f(forward, sy * cp, sp, cy * cp);
      gl.uniform2f(extent, span * width / height, span);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  function makeFlatFallback(canvas, field) {
    const context = canvas.getContext("2d", { alpha: false });
    return (yaw, pitch, fovY) => {
      if (!context || !canvas.width || !canvas.height) return;
      const aspect = canvas.width / canvas.height;
      const fovX = 2 * Math.atan(Math.tan(fovY / 2) * aspect);
      const spanX = fovX / TAU * field.width;
      const spanY = fovY / PI * field.height;
      const left = ((((yaw / TAU + 0.5) * field.width - spanX / 2) % field.width)
        + field.width) % field.width;
      const top = clamp((0.5 - pitch / PI) * field.height - spanY / 2, 0, field.height - spanY);
      const first = Math.min(spanX, field.width - left);
      const firstWidth = canvas.width * first / spanX;
      context.drawImage(field, left, top, first, spanY, 0, 0, firstWidth, canvas.height);
      if (first < spanX) {
        context.drawImage(field, 0, top, spanX - first, spanY, firstWidth, 0,
          canvas.width - firstWidth, canvas.height);
      }
    };
  }

  window.makeSky = function (canvas, orbital = false) {
    const narrow = matchMedia("(max-width: 700px)").matches;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power"
    });
    const smallTexture = !gl || navigator.deviceMemory <= 4 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
    const field = makeField(smallTexture ? 2048 : 4096, narrow, orbital);
    if (!gl) return makeFlatFallback(canvas, field);

    let draw = prepareWebGL(gl, field);
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      draw = null;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      draw = prepareWebGL(gl, field);
    });
    return (yaw, pitch, fovY) => {
      if (draw && canvas.width && canvas.height) draw(yaw, pitch, fovY);
    };
  };
})();

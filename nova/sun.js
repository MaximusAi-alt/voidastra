'use strict';

(() => {
  // Portrait adaptation of universe/spheres.js. Maps and their credits are
  // shared with worlds.html. Camera, phase, and ring lighting are illustrative.
  const assets = new URL('../', document.currentScript.src);
  const portraits = [
    ['planets/mercury.webp', .435, .08, .03, 1, 0, [.78, .64, .51], .018],
    ['planets/venus.webp', .54, .07, .06, 1, 0, [1, .77, .46], .28],
    ['horizon/terra.webp', .53, .29, .24, 1.003, 0, [.28, .63, 1], .76],
    ['planets/mars.webp', .298, .27, .13, 1.006, 0, [1, .53, .31], .14],
    ['planets/jupiter.webp', .397, -.09, -.12, 1.069, 0, [.76, .68, .59], .21],
    ['planets/saturn.webp', .49, .64, .39, 1.108, 1, [.95, .76, .55], .22],
    ['planets/uranus.webp', .32, 1.36, .30, 1.023, 2, [.48, .89, .93], .34],
    ['planets/neptune.webp', .47, -.27, .14, 1.018, 0, [.40, .64, 1], .38],

    // The flight atlas supplies every map. Camera orientations are illustrative.
    // Phobos and Deimos use its simplified oblate shapes. A warm rim suggests
    // Titan's thick haze; tenuous atmospheres elsewhere have no visible halo here.
    ['moons/moon.webp', .50, -.13, .08, 1, 0, [1, 1, 1], 0],
    ['moons/phobos.webp', .36, -.39, .10, 1.32, 0, [1, 1, 1], 0],
    ['moons/deimos.webp', .50, .42, -.14, 1.22, 0, [1, 1, 1], 0],
    ['moons/io.webp', .84, -.12, -.06, 1, 0, [1, 1, 1], 0],
    ['moons/europa.webp', .84, .18, -.16, 1, 0, [1, 1, 1], 0],
    ['moons/ganymede.webp', .84, -.16, -.06, 1, 0, [1, 1, 1], 0],
    ['moons/callisto.webp', .67, .14, .05, 1, 0, [1, 1, 1], 0],
    ['moons/titan.webp', .50, .37, -.05, 1, 0, [1, .66, .28], .76],
    ['moons/enceladus.webp', .15, -.105, -.28, 1, 0, [1, 1, 1], 0],
    ['moons/mimas.webp', .285, -.16, .09, 1, 0, [1, 1, 1], 0],
    ['moons/miranda.webp', .50, .15, -.14, 1, 0, [1, 1, 1], 0],
    ['moons/ariel.webp', .50, -.24, -.05, 1, 0, [1, 1, 1], 0],
    ['moons/triton.webp', .50, .17, -.98, 1, 0, [1, 1, 1], 0]
  ];

  const vertex = `
    attribute vec2 corner;
    void main() { gl_Position = vec4(corner, 0., 1.); }
  `;
  const fragment = `
    precision highp float;
    uniform sampler2D map;
    uniform vec2 center;
    uniform float radius, flatten, ring, atmosphere, ocean;
    uniform vec3 pole, prime, sun, tint;

    // The radius of a pixel footprint in the ring plane grows with inclination.
    // Soften unresolved grooves and conserve the brightness of thin strands.
    float strand(float distance, float width, float pixel) {
      float span = length(vec2(width, pixel));
      return (width / span) * (1. - smoothstep(0., span, abs(distance)));
    }
    float ringBands(float r, float pixel) {
      if (ring > 1.5) {
        return .79 * strand(r - 1.95, .022, pixel)
             + .53 * strand(r - 1.79, .017, pixel)
             + .34 * strand(r - 2.15, .013, pixel);
      }
      float h = max(.0001, pixel * .62);
      float broad = .27 + .73 * smoothstep(1.51-h, 1.51+h, r)
                        - .925 * smoothstep(1.94-h, 1.94+h, r)
                        + .655 * smoothstep(2.025-h, 2.025+h, r)
                        - .61 * smoothstep(2.29-h, 2.29+h, r);
      float gaps = smoothstep(2.201-h, 2.201+h, r) - smoothstep(2.219-h, 2.219+h, r)
                 + smoothstep(1.392-h, 1.392+h, r) - smoothstep(1.428-h, 1.428+h, r);
      float edge = smoothstep(1.19-h, 1.19+h, r) * (1. - smoothstep(2.33-h, 2.33+h, r));
      float grooves = .82 + .04*cos(r*38.) + .11*sin(r*193.)*(1.-smoothstep(.004,.020,pixel));
      grooves += .061*sin(r*126. + sin(r*36.)*5.)*(1.-smoothstep(.008,.025,pixel));
      grooves += .038*sin(r*671.)*(1.-smoothstep(.001,.004,pixel));
      return max(0., edge * broad * (1.-.67*gaps) * grooves);
    }

    vec3 warp(vec3 v) {
      return v + pole * (flatten - 1.) * dot(pole, v);
    }

    void main() {
      vec2 xy = (gl_FragCoord.xy - center) / radius;
      float pixel = 1. / radius;
      vec3 ray = vec3(0., 0., 1.);
      vec3 p = vec3(xy, 0.);
      vec3 localRay = normalize(warp(ray));
      vec3 localPoint = warp(p);
      float axis = dot(localPoint, localRay);
      vec3 closest = localPoint - axis * localRay;
      float d = length(closest);
      float depth = (-axis - sqrt(max(0., 1.-d*d))) / length(warp(ray));
      float cover = 1. - smoothstep(1.-pixel*.8, 1.+pixel*.8, d);
      float opacity = 0.;
      vec3 color = vec3(0.);
      if (d < 1.16) {
        vec3 mapped = normalize(closest - sqrt(max(0., 1.-d*d)) * localRay);
        vec3 n = normalize(warp(mapped));
        float face = clamp(-n.z, 0., 1.);
        float cosine = dot(n, sun);
        float day = max(0., cosine);
        float light = pow(day, .63);
        vec3 east = cross(prime, pole);
        float lon = fract(atan(dot(east, mapped), dot(prime, mapped)) / 6.283185307);
        float lat = .5 - asin(clamp(dot(mapped, pole), -1., 1.)) / 3.141592654;

        // Equivalent repeat coordinates move the mip discontinuity away from
        // the sampled meridian, including on systems without gradient extensions.
        vec3 direct = texture2D(map, vec2(lon,lat)).rgb;
        vec3 shifted = texture2D(map, vec2(fract(lon+.5)-.5,lat)).rgb;
        vec3 surface = abs(lon-.5)>.25 ? shifted : direct;
        float shadow = 1.;
        if (ring > .5 && abs(dot(sun, pole)) > .012) {
          vec3 point = p + depth * ray;
          float travel = -dot(point, pole) / dot(sun, pole);
          if (travel > 0.) {
            float r = length(point + sun * travel);
            shadow -= .72 * ringBands(r, .026 + pixel / abs(dot(sun, pole)));
          }
        }

        float edge = 1.-face;
        float limb = edge*edge*edge;
        float illuminatedRim = smoothstep(-.29,.34,cosine);
        float dusk = exp(-abs(cosine)*12.);
        vec3 scattering = mix(tint, vec3(1.,.53,.25), dusk*.42);
        vec3 ink = surface * (.018 + .042*face + 1.025*light*shadow);
        ink += atmosphere * scattering * (limb*.66+.034*edge) * (.035+.965*illuminatedRim);

        // A modest specular shoulder on dark blue open ocean. Clouds and
        // land use the diffuse texture and share the same sun direction.
        if (ocean > .5 && day > 0.) {
          float water = smoothstep(.035,.17,surface.b-surface.r)
                      * (1.-smoothstep(.26,.49,surface.r));
          vec3 halfAngle = normalize(sun - ray);
          float gleam = pow(max(0.,dot(n,halfAngle)), 62.);
          ink += vec3(.53,.69,.82) * gleam * water * day * .20;
        }

        float gap = max(d-1.,0.);
        float haze = atmosphere*(.04+.91*illuminatedRim)
                   * (.67*exp(-gap*145.) + .17*exp(-gap*43.));
        opacity = cover + (1.-cover)*haze;
        color = mix(scattering, ink, cover/max(.001,opacity));
      }

      if (ring > .5) {
        float ringDepth = -dot(p, pole) / pole.z;
        vec3 point = p + ringDepth * ray;
        float r = length(point);
        if (r > 1.12 && r < 2.40) {
          vec2 radial = (point.xy - pole.xy * point.z / pole.z) / r;
          float footprint = pixel * length(radial);
          float front = ringDepth < depth ? 1. : 1.-cover;
          float bands = ringBands(r, footprint);
          float bodyShadow = dot(point,sun) < 0.
                           ? smoothstep(.970,1.028,length(point-dot(point,sun)*sun)) : 1.;
          float incidence = abs(dot(pole,sun));
          vec3 ice = mix(vec3(.65,.49,.35),vec3(.96,.86,.70),
                         .53+.34*sin(31.*r)+.12*sin(431.*r)*(1.-smoothstep(.005,.012,footprint)));
          if (ring > 1.5) ice = vec3(.51,.71,.77);
          vec3 lit = ice * (.07 + bodyShadow*(.34+.50*incidence+.37*bands));
          float ringOpacity = clamp(bands*1.14,0.,.97)*front;
          float merged = ringOpacity + opacity*(1.-ringOpacity);
          color = (lit*ringOpacity + color*opacity*(1.-ringOpacity)) / max(.001,merged);
          opacity = merged;
        }
      }
      if (opacity < .003) discard;
      gl_FragColor = vec4(color * opacity, opacity);
    }
  `;

  const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
  const unit = vector => {
    const length = Math.hypot(...vector);
    return vector.map(v => v / length);
  };
  const radians = Math.PI / 180;

  // Keep the ring tips in frame even on the narrowest supported phone.
  function portraitRadius(width, height, ring) {
    if (ring === 1) return Math.min(height * .29, width * .208);
    if (ring === 2) return Math.min(height * .221, width * .37);
    return Math.min(height * .43, width * .44);
  }

  const cameraOffset = value => Number.isFinite(value) ? Math.max(-.85, Math.min(.85, value)) : 0;

  window.createSunPortrait = (canvas, ready) => {
    let gl, program, buffer, texture, pending, observer;
    let uniforms = {}, index = -1, phase = 0, selection = 0;
    let zoom = 1, centerX = 0, centerY = 0;
    let uploaded = false, reported = false, disposed = false;
    let drawnPhase, drawnWidth, drawnHeight;
    const report = success => {
      if (reported || disposed) return;
      reported = true;
      ready?.(index, success);
    };

    function release() {
      if (texture) gl.deleteTexture(texture);
      texture = null;
      uploaded = false;
      if (pending) {
        pending.onload = pending.onerror = null;
        pending.removeAttribute('src');
        pending = null;
      }
    }

    function initialise() {
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          throw new Error('Could not compile the portrait shader');
        }
        return shader;
      };
      let vert, frag;
      try {
        vert = compile(gl.VERTEX_SHADER, vertex);
        frag = compile(gl.FRAGMENT_SHADER, fragment);
        program = gl.createProgram();
        gl.attachShader(program, vert);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Could not link the portrait shader');
      } finally {
        if (vert) gl.deleteShader(vert);
        if (frag) gl.deleteShader(frag);
      }
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(program, 'corner');
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      uniforms = Object.fromEntries(
        ['center','radius','flatten','ring','atmosphere','ocean','pole','prime','sun','tint']
          .map(key => [key, gl.getUniformLocation(program, key)])
      );
      gl.clearColor(0,0,0,0);
    }

    function draw() {
      if (disposed || !uploaded || !gl || gl.isContextLost()) return;
      const width=canvas.clientWidth, height=canvas.clientHeight;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(1500000 / (width * height)));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      if (drawnPhase === phase && drawnWidth === w && drawnHeight === h) return;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const [, longitude, tilt, latitude, flatten, ring, tint, air] = portraits[index];
      const pole = unit([Math.sin(tilt), Math.cos(tilt), -Math.tan(latitude)]);
      const front = unit(pole.map((c, i) => pole[2] * c - (i === 2 ? 1 : 0)));
      const east = cross(front, pole);
      const turn = longitude * 2 * Math.PI;
      const prime = front.map((value, i) => value*Math.cos(turn) - east[i]*Math.sin(turn));
      const angle = phase * radians;
      const light = [-.839*Math.sin(angle), .544*Math.sin(angle), -Math.cos(angle)];

      const radius = portraitRadius(w, h, ring) * zoom;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // The selected location moves to frame center. WebGL's y axis points up.
      gl.uniform2f(uniforms.center, w * .5 - centerX * radius, h * .5 + centerY * radius);
      gl.uniform1f(uniforms.radius, radius);
      gl.uniform1f(uniforms.flatten, flatten);
      gl.uniform1f(uniforms.ring, ring);
      gl.uniform1f(uniforms.atmosphere, air);
      gl.uniform1f(uniforms.ocean, index === 2 ? 1 : 0);
      gl.uniform3fv(uniforms.pole, pole);
      gl.uniform3fv(uniforms.prime, prime);
      gl.uniform3fv(uniforms.sun, light);
      gl.uniform3fv(uniforms.tint, tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drawnPhase = phase;
      drawnWidth = w;
      drawnHeight = h;
      report(true);
    }

    function load() {
      const active = selection;
      if (!gl || !program || gl.isContextLost()) {
        queueMicrotask(() => { if (selection === active) report(false); });
        return;
      }
      const image = pending = new Image();
      image.decoding = 'async';
      image.fetchPriority = 'low';
      image.onload = () => {
        if (disposed || selection !== active || pending !== image) return;
        pending = null;
        if (gl.isContextLost()) return;
        try {
          const limit = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
          let source = image;
          if (image.naturalWidth > limit) {
            source = document.createElement('canvas');
            source.width = limit;
            source.height = limit / 2;
            const context = source.getContext('2d');
            context.imageSmoothingQuality = 'high';
            context.drawImage(image, 0, 0, source.width, source.height);
          }
          texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
          gl.generateMipmap(gl.TEXTURE_2D);
          if (gl.getError() !== gl.NO_ERROR) throw new Error('Could not upload the portrait map');
          uploaded = true;
        } catch {
          release();
          report(false);
          return;
        }
        draw();
      };
      image.onerror = () => {
        if (selection !== active || pending !== image) return;
        pending = null;
        report(false);
      };
      image.src = new URL(portraits[index][0], assets);
    }

    const lost = event => {
      event.preventDefault();
      release();
      program = null;
      buffer = null;
      if (index >= 0) {
        reported = false;
        report(false);
      }
    };
    const restored = () => {
      if (disposed) return;
      drawnPhase = undefined;
      reported = false;
      try {
        initialise();
        if (index >= 0) load();
      } catch {
        if (index >= 0) report(false);
      }
    };

    try {
      gl = canvas.getContext('webgl', {
        alpha: true, premultipliedAlpha: true, antialias: false,
        depth: false, stencil: false, powerPreference: 'low-power'
      });
      if (gl) {
        initialise();
        canvas.addEventListener('webglcontextlost', lost);
        canvas.addEventListener('webglcontextrestored', restored);
        observer = new ResizeObserver(draw);
        observer.observe(canvas);
      }
    } catch {
      if (program) gl.deleteProgram(program);
      if (buffer) gl.deleteBuffer(buffer);
      program = null;
      buffer = null;
    }

    return {
      set(nextIndex, nextPhase, nextZoom = 1, x = 0, y = 0) {
        if (disposed || !Number.isInteger(nextIndex) || !portraits[nextIndex]) return;
        phase = Number.isFinite(nextPhase) ? Math.max(0, Math.min(180, nextPhase)) : 0;
        const scale = nextZoom === 2 ? 2 : 1;
        const targetX = cameraOffset(x);
        const targetY = cameraOffset(y);
        if (scale !== zoom || targetX !== centerX || targetY !== centerY) {
          zoom = scale;
          centerX = targetX;
          centerY = targetY;
          drawnPhase = undefined;
        }
        if (nextIndex === index) {
          draw();
          return;
        }
        selection++;
        release();
        if (gl && !gl.isContextLost()) gl.clear(gl.COLOR_BUFFER_BIT);
        index = nextIndex;
        drawnPhase = undefined;
        reported = false;
        load();
      },
      radius() {
        if (disposed || index < 0) return 0;
        return portraitRadius(canvas.clientWidth, canvas.clientHeight, portraits[index][5]);
      },
      destroy() {
        if (disposed) return;
        disposed = true;
        observer?.disconnect();
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', restored);
        release();
        if (gl) {
          if (program) gl.deleteProgram(program);
          if (buffer) gl.deleteBuffer(buffer);
          canvas.width = 1;
          canvas.height = 1;
        }
      }
    };
  };
})();

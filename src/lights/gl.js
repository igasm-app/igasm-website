// ONE CANVAS FOR EVERY LIGHT. Each picture is a rectangle just large enough for its corona, so the cost follows what is
// lit, not the size of the screen. Shaders are compiled the first time they are needed, off to the side when the browser
// can, and a program that is not ready yet simply is not drawn on this frame.
import { ECLIPSE, MEET, RING, THREAD, VERT, YEAR } from "./film.js";

const SOURCE = { eclipse: ECLIPSE, meet: MEET, ring: RING, year: YEAR, thread: THREAD };

export function openLight(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const programs = {};
  const textures = {};
  const view = { w: 1, h: 1, x: 0, y: 0 };
  let waiting = false;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const shader = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    return s;
  };

  function program(name) {
    let P = programs[name];
    if (!P) {
      const id = gl.createProgram();
      const vs = shader(gl.VERTEX_SHADER, VERT);
      const fs = shader(gl.FRAGMENT_SHADER, SOURCE[name]);
      gl.attachShader(id, vs);
      gl.attachShader(id, fs);
      gl.bindAttribLocation(id, 0, "a");
      gl.linkProgram(id);
      P = programs[name] = { id, vs, fs, ready: false, dead: false, u: {} };
      if (aside) {
        waiting = true;
        return null;
      }
    }
    if (P.dead) return null;
    if (!P.ready) {
      if (aside && !gl.getProgramParameter(P.id, aside.COMPLETION_STATUS_KHR)) {
        waiting = true;
        return null;
      }
      if (!gl.getProgramParameter(P.id, gl.LINK_STATUS)) {
        P.dead = true;
        if (!gl.isContextLost()) console.error("light", name, gl.getShaderInfoLog(P.fs) || gl.getShaderInfoLog(P.vs) || gl.getProgramInfoLog(P.id));
        return null;
      }
      const n = gl.getProgramParameter(P.id, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(P.id, i);
        P.u[info.name] = { at: gl.getUniformLocation(P.id, info.name), type: info.type };
      }
      P.ready = true;
    }
    return P;
  }

  return {
    gl,
    /** True when something could not be drawn yet: ask for another frame. */
    get waiting() {
      return waiting;
    },
    /** Make a light ready before it is needed: the driver finishes a program only at its first draw, so it gets an empty
        one here. True when there is nothing left to wait for. */
    warm(name) {
      const P = program(name);
      if (!P) return !!programs[name].dead;
      gl.useProgram(P.id);
      gl.uniform2f(P.u.uView.at, 1, 1);
      gl.uniform4f(P.u.uBox.at, 0, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    },
    size(cssW, cssH, dpr) {
      const w = Math.max(1, Math.round(cssW * dpr));
      const h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      view.w = w / dpr;
      view.h = h / dpr;
    },
    begin(x, y) {
      waiting = false;
      view.x = x;
      view.y = y;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    /** A small picture of data (RGBA bytes). */
    data(name, w, h, bytes, repeat = false) {
      let t = textures[name];
      if (!t) {
        t = textures[name] = { id: gl.createTexture(), w: 0, h: 0 };
        gl.bindTexture(gl.TEXTURE_2D, t.id);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      } else gl.bindTexture(gl.TEXTURE_2D, t.id);
      if (t.w === w && t.h === h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      t.w = w;
      t.h = h;
    },
    /** Draw one light in the rectangle [x, y, w, h] of the page. */
    draw(name, box, values, texture) {
      if (box[1] > view.y + view.h || box[1] + box[3] < view.y || box[0] > view.x + view.w || box[0] + box[2] < view.x) return;
      const P = program(name);
      if (!P) return;
      gl.useProgram(P.id);
      const put = (key, v) => {
        const u = P.u[key];
        if (!u) return;
        if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
        else if (u.type === gl.FLOAT_VEC2) gl.uniform2f(u.at, v[0], v[1]);
        else if (u.type === gl.FLOAT_VEC3) gl.uniform3f(u.at, v[0], v[1], v[2]);
        else if (u.type === gl.FLOAT_VEC4) gl.uniform4f(u.at, v[0], v[1], v[2], v[3]);
        else gl.uniform1i(u.at, v);
      };
      put("uView", [view.w, view.h]);
      put("uOrg", [view.x, view.y]);
      put("uBox", box);
      for (const k in values) put(k, values[k]);
      if (texture && textures[texture]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[texture].id);
        put("uProf", 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    close() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

// ONE CANVAS, ONE SHEET. The heavy part (folds, threads, how it lies over the thing) is worked out once for a window; what
// moves only reads it. `draw` says everything about one picture; whoever calls it decides when.
import { BED, LAID, LIES_OVER, OVER, THREADS, VERT } from "./shaders.js";

const ROOM = 150; // so much cloth round the thing is its own

/** How the sheet has fallen in a window this wide, and where the hand was that drew it up: the same bed on every page. */
export const falls = (w) => [w > 1000 ? 2.1 : 0, w / 2 + Math.min(w * 0.61, 760)];

export function openCloth(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  // the folds are kept as half floats: eight bits would show steps on so smooth a cloth
  if (!gl.getExtension("EXT_color_buffer_half_float") && !gl.getExtension("EXT_color_buffer_float")) return null;
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const make = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    return s;
  };
  const program = (text) => {
    const id = gl.createProgram();
    const fs = make(gl.FRAGMENT_SHADER, text);
    gl.attachShader(id, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(id, fs);
    gl.bindAttribLocation(id, 0, "a");
    gl.linkProgram(id);
    return { id, fs, u: null };
  };
  const P = { laid: program(LAID), threads: program(THREADS), over: program(LIES_OVER), bed: program(BED) };
  const use = (p, values) => {
    gl.useProgram(p.id);
    if (!p.u) {
      p.u = {};
      for (let i = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i--; ) {
        const { name, type } = gl.getActiveUniform(p.id, i);
        p.u[name.replace("[0]", "")] = [gl.getUniformLocation(p.id, name), type];
      }
    }
    for (const k in values) {
      const at = p.u[k];
      if (!at) continue;
      const v = values[k];
      if (at[1] === gl.FLOAT_VEC2) gl.uniform2fv(at[0], v);
      else if (at[1] === gl.FLOAT_VEC3) gl.uniform3fv(at[0], v);
      else if (at[1] === gl.FLOAT_VEC4) gl.uniform4fv(at[0], v);
      else if (at[1] === gl.SAMPLER_2D) gl.uniform1i(at[0], v);
      else if (v.length) gl.uniform1fv(at[0], v);
      else gl.uniform1f(at[0], v);
    }
  };

  const target = gl.createFramebuffer();
  const kept = {};
  /** Draw a picture once and keep it. */
  const keep = (name, unit, w, h, soft, p, values) => {
    gl.deleteTexture(kept[name]);
    const t = (kept[name] = gl.createTexture());
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, soft ? gl.RGBA16F : gl.R8, w, h);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no half floats here");
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, w, h);
    use(p, values);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const view = { w: 0, h: 0, dense: 1, tall: 0 };
  let body = "";
  let about = [1, 1];
  return {
    gl,
    /** True once every shader is there; it never makes the page wait. */
    ready() {
      if (gl.isContextLost()) return false; // stage.js hears of it in a moment
      const all = Object.values(P);
      if (aside && !all.every((p) => gl.getProgramParameter(p.id, aside.COMPLETION_STATUS_KHR))) return false;
      for (const p of all) if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(p.fs) || gl.getProgramInfoLog(p.id) || "the cloth");
      return true;
    },
    /** The window, in points, and how many dots of the glass there are to a point. `way`: how the cloth has fallen. */
    size(w, h, dense, way = 0, pull = w * 1.11) {
      if (view.w === w && view.h === h && view.dense === dense && view.way === way && view.pull === pull) return;
      const wide = view.w !== w || view.dense !== dense || view.way !== way || view.pull !== pull;
      Object.assign(view, { w, h, dense, way, pull });
      canvas.width = Math.round(w * dense);
      canvas.height = Math.round(h * dense);
      const tall = Math.ceil(h + OVER + 80);
      if (!wide && tall <= view.tall) return;
      view.tall = wide ? tall : Math.max(tall, view.tall);
      const grain = w > 1100 ? 1 : 1.5;
      const room = [w, view.tall];
      keep("laid", 0, Math.ceil(w * grain), Math.ceil(view.tall * grain), true, P.laid, { size: [w, h], grain, way, pull });
      keep("threads", 1, canvas.width, Math.ceil(view.tall * dense), false, P.threads, { size: [w, h], laid: 0, room, dense });
    },
    /** What lies under it: half its width and height, its round corners, and how high it is. */
    thing(x, y, round, tall) {
      const key = [x, y, round, tall, view.w].join();
      if (key === body) return;
      body = key;
      about = [Math.ceil(x * 2 + ROOM * 2), Math.ceil(y * 2 + ROOM * 2)];
      keep("over", 2, Math.ceil(about[0] * 1.25), Math.ceil(about[1] * 1.25), true, P.over, { size: [view.w, view.h], room: about, grain: 1.25, body: [x, y, round], tall });
    },
    draw(s) {
      const { w, h, dense } = view;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const top = Math.max(0, Math.floor((s.hem - 44) * dense));
      if (top >= canvas.height) return;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, canvas.width, canvas.height - top);
      use(P.bed, { size: [w, h], pull: view.pull, dense, room: [w, view.tall], weave: [w, Math.ceil(view.tall * dense) / dense], about, laid: 0, threads: 1, lain: 2, ...s });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    close() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

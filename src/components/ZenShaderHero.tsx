"use client";

import { useEffect, useRef, useState } from "react";

const VERT_SRC = `
precision highp float;
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Procedural liquid-metal / folded-silk shader adapted from the Zen WebGL aesthetic
// Recolored for PulseGrid: deep obsidian (#06070B), electric cyan (#00F0C8), MagicBlock violet (#8B5CF6)
const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_scroll;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.4, 2.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float asp = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);

  // Subtle pointer & scroll warp
  vec2 m = (u_mouse - 0.5) * vec2(asp, 1.0);
  float md = length(p - m);
  p += normalize(p - m + 1e-4) * exp(-md * 2.6) * 0.09;
  p.y += u_scroll * 0.14;

  float t = u_time * 0.22;

  // Domain-warped silk / liquid metal folds
  vec2 q = vec2(
    fbm(p * 1.9 + vec2(t, -t * 0.6)),
    fbm(p * 1.9 + vec2(5.2 - t * 0.5, 1.3 + t * 0.4))
  );
  vec2 r = vec2(
    fbm(p * 2.3 + 2.4 * q + vec2(1.7, 9.2) + t * 0.35),
    fbm(p * 2.3 + 2.4 * q + vec2(8.3, 2.8) - t * 0.3)
  );
  float h = fbm(p * 2.1 + 2.2 * r);

  // Estimate surface normal from finite differences of fold field
  float eps = 0.015;
  float hx = fbm((p + vec2(eps, 0.0)) * 2.1 + 2.2 * r);
  float hy = fbm((p + vec2(0.0, eps)) * 2.1 + 2.2 * r);
  vec3 normal = normalize(vec3((h - hx) * 6.5, (h - hy) * 6.5, 1.0));

  vec3 light1 = normalize(vec3(-0.55, 0.65, 0.72));
  vec3 light2 = normalize(vec3(0.65, -0.35, 0.65));
  float diff1 = max(dot(normal, light1), 0.0);
  float spec1 = pow(max(dot(reflect(-light1, normal), vec3(0.0, 0.0, 1.0)), 0.0), 22.0);
  float spec2 = pow(max(dot(reflect(-light2, normal), vec3(0.0, 0.0, 1.0)), 0.0), 16.0);

  // PulseGrid Solar Arcade colors: deep plum-black, hot magenta, volt lime, solar gold
  vec3 voidCol = vec3(0.035, 0.024, 0.071);      // #090612
  vec3 plumCol = vec3(0.145, 0.078, 0.275);      // rich electric plum
  vec3 pinkCol = vec3(1.0, 0.239, 0.604);        // #FF3D9A
  vec3 limeCol = vec3(0.784, 1.0, 0.180);        // #C8FF2E
  vec3 goldCol = vec3(1.0, 0.624, 0.110);        // #FF9F1C

  float ridge = smoothstep(0.32, 0.78, h);
  vec3 col = mix(voidCol, plumCol, diff1 * 0.92);
  col = mix(col, pinkCol * 0.52, smoothstep(0.30, 0.76, q.x) * 0.68);
  col += limeCol * spec1 * 0.56;
  col += pinkCol * spec2 * 0.42;
  col += goldCol * pow(ridge, 3.0) * 0.22;

  // Vignette toward obsidian edges so editorial text stays ultra-legible
  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(1.15, 1.05)));
  col = mix(voidCol, col, 0.32 + 0.68 * vig);

  // Subtle bottom fade into #06070B
  float bottomFade = smoothstep(0.0, 0.24, uv.y);
  col = mix(voidCol, col, bottomFade);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function ZenShaderHero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uScroll = gl.getUniformLocation(prog, "u_scroll");

    let mouseX = 0.55;
    let mouseY = 0.52;
    let targetX = 0.55;
    let targetY = 0.52;
    let scrollNorm = 0;
    let raf = 0;
    const startMs = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX / Math.max(window.innerWidth, 1);
      targetY = 1 - e.clientY / Math.max(window.innerHeight, 1);
    };

    const onScroll = () => {
      scrollNorm = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
    };

    const draw = (now: number) => {
      resize();
      mouseX += (targetX - mouseX) * 0.06;
      mouseY += (targetY - mouseY) * 0.06;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTime, prefersReduced ? 3.2 : (now - startMs) / 1000);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.uniform1f(uScroll, scrollNorm);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(65% 55% at 72% 35%, rgba(200,255,46,0.2), transparent 60%), radial-gradient(55% 50% at 24% 62%, rgba(255,61,154,0.25), transparent 62%), #090612",
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

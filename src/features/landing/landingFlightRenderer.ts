import { flightGeometry, type LandingFlightVariant } from "./landingFlightRig";

const vertex = `
  attribute vec2 a_uv;
  attribute vec4 a_joints;
  uniform vec2 u_stride;
  uniform vec2 u_float;
  uniform float u_pitch;
  varying vec2 v_uv;
  void main() {
    v_uv = a_uv;
    vec2 position = a_uv + vec2(dot(a_joints.xy,u_stride), dot(a_joints.zw,u_stride));
    position += u_float + vec2(0.0, (a_uv.x - .5) * u_pitch);
    gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
  }
`;

const fragment = `
  precision mediump float;
  uniform sampler2D u_image;
  varying vec2 v_uv;
  void main() { gl_FragColor = texture2D(u_image, v_uv); }
`;

function createProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function createLandingFlightRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!context) return null;
  const gl = context;
  const program = createProgram(gl);
  if (!program) return null;
  const vertices = gl.createBuffer();
  const indices = gl.createBuffer();
  const sky = gl.createTexture();
  const subjects = gl.createTexture();
  const resources = { vertices, indices, sky, subjects };

  function dispose() {
    gl.deleteTexture(sky);
    gl.deleteTexture(subjects);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  }

  if (!Object.values(resources).every(Boolean)) {
    dispose();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  const uv = gl.getAttribLocation(program, "a_uv");
  const joints = gl.getAttribLocation(program, "a_joints");
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(joints);
  gl.vertexAttribPointer(joints, 4, gl.FLOAT, false, 24, 8);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const stride = gl.getUniformLocation(program, "u_stride");
  const drift = gl.getUniformLocation(program, "u_float");
  const pitch = gl.getUniformLocation(program, "u_pitch");
  let count = 0;

  function upload(texture: WebGLTexture | null, image: HTMLImageElement) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  return {
    dispose,
    prepare(variant: LandingFlightVariant, skyImage: HTMLImageElement, subjectImage: HTMLImageElement) {
      const geometry = flightGeometry(variant);
      gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
      upload(sky, skyImage);
      upload(subjects, subjectImage);
      count = geometry.indices.length;
    },
    draw(seconds: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(stride, 0, 0);
      gl.uniform2f(drift, 0, 0);
      gl.uniform1f(pitch, 0);
      gl.bindTexture(gl.TEXTURE_2D, sky);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

      const loop = seconds * Math.PI / 4;
      const gait = loop * 5;
      gl.uniform2f(stride, Math.sin(gait), Math.cos(gait));
      gl.uniform2f(drift, (Math.cos(loop) - 1) * .006, Math.sin(loop) * .026);
      gl.uniform1f(pitch, Math.sin(loop) * .024);
      gl.bindTexture(gl.TEXTURE_2D, subjects);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
  };
}

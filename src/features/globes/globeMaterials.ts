import { Color, Vector2, type MeshStandardMaterial } from "three";

export const applyWoodGrain: MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader = "varying vec3 grainPosition;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>", "#include <begin_vertex>\ngrainPosition = position;",
  );
  shader.fragmentShader = "varying vec3 grainPosition;\n" + shader.fragmentShader.replace(
    "#include <color_fragment>", `
      #include <color_fragment>
      float warp = 1.5 * sin(10.0 * grainPosition.x + 9.0 * grainPosition.z);
      float grain = pow(0.5 + 0.5 * sin(132.0 * grainPosition.y + warp), 4.0);
      diffuseColor.rgb *= 1.03 - 0.19 * grain + 0.075 * sin(31.0 * grainPosition.y + warp);
    `,
  );
};

export const BASE_PROFILE = [
  [0, -1.16], [0.92, -1.16], [0.99, -1.14], [1.01, -1.10],
  [0.99, -1.055], [0.943, -1.035], [0.927, -0.997], [0.902, -0.83],
  [0.868, -0.777], [0.884, -0.743], [0.875, -0.71], [0.819, -0.69],
  [0, -0.69],
].map(([radius, height]) => new Vector2(radius, height));

export const GLASS_UNIFORMS = {
  edgeColor: { value: new Color("#a8d9f3") },
  keyColor: { value: new Color("#ffe6c4") },
};

export const GLASS_VERTEX = `
  varying vec3 normalView;
  varying vec3 viewDirection;
  varying float height;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    normalView = normalize(normalMatrix * normal);
    viewDirection = -viewPosition.xyz;
    height = position.y;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

export const GLASS_FRAGMENT = `
  uniform vec3 edgeColor;
  uniform vec3 keyColor;
  varying vec3 normalView;
  varying vec3 viewDirection;
  varying float height;

  void main() {
    if (height < -0.693) discard;
    vec3 n = normalize(normalView);
    vec3 view = normalize(viewDirection);
    float grazing = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float fresnel = 0.026 + pow(grazing, 3.9) * (0.42 + 0.5 * smoothstep(-0.35, 0.88, n.y));
    vec3 reflection = reflect(-view, n);
    vec3 key = normalize(vec3(-0.76, 0.48, 0.54));
    vec3 fill = normalize(vec3(0.81, 0.24, 0.57));
    float softbox = pow(max(0.0, dot(n, normalize(vec3(-0.62, 0.63, 0.47)))), 18.0);
    float panel = exp(-pow(abs(reflection.x - key.x) * 7.0, 2.0)
                      -pow(abs(reflection.y - key.y) * 4.3, 4.0))
                  * smoothstep(0.14, 0.65, dot(reflection, key));
    float edgeLight = pow(max(0.0, dot(reflection, fill)), 28.0);
    float foot = pow(max(0.0, -n.y), 10.0) * grazing;
    vec3 color = mix(edgeColor, keyColor, clamp(panel * 0.67 + softbox * 0.62, 0.0, 1.0));
    gl_FragColor = vec4(color, clamp(fresnel * 0.66 + panel * 0.18 + softbox * 0.21
                                     + edgeLight * 0.13 + foot * 0.09, 0.0, 0.83));
    #include <colorspace_fragment>
  }
`;

export const SHADOW_VERTEX = `
  varying vec2 surfaceUv;
  void main() {
    surfaceUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHADOW_FRAGMENT = `
  varying vec2 surfaceUv;
  void main() {
    float radius = length((surfaceUv - 0.5) * 2.0);
    float opacity = 0.27 * pow(max(0.0, 1.0 - radius), 1.25);
    gl_FragColor = vec4(0.055, 0.043, 0.05, opacity);
  }
`;

export const WINDOW_GLOW_FRAGMENT = `
  varying vec2 surfaceUv;
  void main() {
    float d = length((surfaceUv - 0.5) * 2.0);
    float alpha = 0.27 * exp(-d * d * 6.0) * (1.0 - smoothstep(0.65, 1.0, d));
    gl_FragColor = vec4(1.0, 0.58, 0.24, alpha);
  }
`;

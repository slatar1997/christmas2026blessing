import { Color, Vector2 } from "three";

export const BASE_PROFILE = [
  [0, -1.16], [0.92, -1.16], [0.99, -1.14], [1.01, -1.10],
  [0.99, -1.055], [0.943, -1.035], [0.927, -0.997], [0.902, -0.83],
  [0.868, -0.777], [0.884, -0.743], [0.875, -0.71], [0.819, -0.69],
  [0, -0.69],
].map(([radius, height]) => new Vector2(radius, height));

export const GLASS_UNIFORMS = {
  edgeColor: { value: new Color("#bfdddf") },
  keyColor: { value: new Color("#ffecd3") },
};

export const GLASS_VERTEX = `
  varying vec3 normalView;
  varying vec3 viewDirection;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    normalView = normalize(normalMatrix * normal);
    viewDirection = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

export const GLASS_FRAGMENT = `
  uniform vec3 edgeColor;
  uniform vec3 keyColor;
  varying vec3 normalView;
  varying vec3 viewDirection;

  void main() {
    vec3 n = normalize(normalView);
    vec3 view = normalize(viewDirection);
    float grazing = 1.0 - clamp(dot(n, view), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * pow(grazing, 5.0);
    vec3 reflection = reflect(-view, n);
    vec3 key = normalize(vec3(-0.76, 0.48, 0.54));
    vec3 fill = normalize(vec3(0.81, 0.24, 0.57));
    float panel = exp(-pow(abs(reflection.x - key.x) * 13.0, 2.0)
                      -pow(abs(reflection.y - key.y) * 3.9, 4.0))
                  * smoothstep(0.14, 0.65, dot(reflection, key));
    float edgeLight = pow(max(0.0, dot(reflection, fill)), 28.0);
    float foot = pow(max(0.0, -n.y), 10.0) * grazing;
    vec3 color = mix(edgeColor, keyColor, panel * 0.86 + foot * 0.13);
    gl_FragColor = vec4(color, clamp(fresnel * 0.65 + panel * 0.29
                                     + edgeLight * 0.11 + foot * 0.11, 0.0, 0.76));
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

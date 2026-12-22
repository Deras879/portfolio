// Los colores van en sRGB directo, sin conversión: son los mismos que en el CSS.

const COMUN = /* glsl */ `
uniform float uTiempo;
uniform float uOleada;   // segundo en que se lanzó la última oleada
uniform vec3 uPuntero;   // dirección del rayo del puntero, en espacio de cámara
uniform float uFuerza;   // 0 sin puntero, 1 con él
uniform float uFoco;     // distancia enfocada
uniform float uPixel;    // tamaño de un píxel a distancia 1

attribute vec3 aP0;
attribute vec3 aP1;
attribute vec3 aP2;
attribute vec3 aP3;
attribute vec3 aColor;
attribute vec3 aDatos;   // radio, fase, periodo

vec3 bezier(float t) {
  float s = 1.0 - t;
  return s*s*s*aP0 + 3.0*s*s*t*aP1 + 3.0*s*t*t*aP2 + t*t*t*aP3;
}

vec3 empuje(vec3 v, float t) {
  vec3 delta = v - uPuntero * dot(v, uPuntero);
  float d = length(delta) + 1e-4;
  float e = length(modelMatrix[0].xyz);   // el doblez encoge con el haz en móvil
  return delta / d * exp(-d * d / (0.8 * e * e)) * 0.42 * e * uFuerza * smoothstep(0.04, 0.45, t);
}

// Punto de la hebra en espacio de cámara, con el vaivén y sin el empuje.
vec3 reposo(float t) {
  vec3 p = bezier(t);
  float f = aDatos.y * 6.283;
  p += vec3(sin(uTiempo * 0.55 + f), 0.0, cos(uTiempo * 0.43 + f)) * 0.07 * t * t;
  return (modelViewMatrix * vec4(p, 1.0)).xyz;
}

// Cabeza del pulso: recorre la hebra de 0 a 1 y sigue hasta 1.7 para dejar una pausa.
float cabeza() { return fract(uTiempo / aDatos.z + aDatos.y) * 1.7; }
float cabezaOleada() { return (uTiempo - uOleada) * 0.75 - aDatos.y * 0.25; }

float desenfoque(float z) { return abs(-z - uFoco) * 0.0085; }
`

export const HEBRA_VERT = /* glsl */ `
${COMUN}
varying float vT;
varying float vX;        // distancia al eje, en radios
varying float vBorde;    // suavizado por desenfoque, en radios
varying float vTenue;
varying float vVisible;
varying float vCabeza;
varying float vOleada;
varying float vFuga;
varying vec3 vColor;

void main() {
  float t = position.x;
  const float e = 0.012;
  vec3 a = reposo(t - e), b = reposo(t), c = reposo(t + e);
  vec3 ea = empuje(a, t - e), eb = empuje(b, t), ec = empuje(c, t + e);
  vec3 v = b + eb;
  vec3 tangente = (c + ec) - (a + ea);

  // Como en la fibra real, la luz se escapa donde la curva se cierra.
  float paso = length(tangente) * 0.5;
  vFuga = clamp(length(ea + ec - 2.0 * eb) / (paso * paso) * 0.6 * length(modelMatrix[0].xyz), 0.0, 1.0);

  float radio = max(aDatos.x, uPixel * -v.z * 0.6);
  float coc = desenfoque(v.z);
  float ancho = radio * 5.0 + coc;
  vec3 lado = cross(normalize(tangente), normalize(v));
  // De frente a la cámara, o bajo una punta desenfocada, la cinta se vería como un corte.
  float frente = smoothstep(0.02, 0.2, length(lado));
  float remate = mix(1.0, smoothstep(1.0, 0.93, t), clamp(coc / radio, 0.0, 1.0));
  vTenue = aDatos.x / radio;
  vVisible = frente * remate;
  lado = normalize(lado);
  v += lado * position.y * ancho;

  vT = t;
  vX = position.y * ancho / radio;
  vBorde = coc / radio;
  vCabeza = cabeza();
  vOleada = cabezaOleada();
  vColor = aColor;
  gl_Position = projectionMatrix * vec4(v, 1.0);
}
`

export const HEBRA_FRAG = /* glsl */ `
uniform vec3 uLaser;
uniform vec3 uVidrio;
varying float vT;
varying float vX;
varying float vBorde;
varying float vTenue;
varying float vVisible;
varying float vCabeza;
varying float vOleada;
varying float vFuga;
varying vec3 vColor;

float pulso(float cabeza) {
  float d = cabeza - vT;
  return d > 0.0 ? exp(-d * 9.0) : exp(d * 70.0);
}

void main() {
  float x = abs(vX);
  float suave = vBorde + fwidth(vX) * 0.75;
  float cuerpo = smoothstep(1.0 + suave, 1.0 - suave, x) / max(1.0, suave) * vTenue;

  // Vidrio: transparente en el centro, oscuro en el borde y con un reflejo fino.
  float canto = clamp(x, 0.0, 1.0);
  canto *= canto;
  float reflejo = exp(-pow((vX + 0.4) * 5.0, 2.0));
  vec3 color = mix(mix(vec3(0.93, 0.98, 0.97), uVidrio, canto), vec3(1.0), reflejo);
  float alfa = cuerpo * mix(0.55, 0.95, canto);

  // Los primeros centímetros conservan el recubrimiento de color.
  float pelada = smoothstep(0.17, 0.19, vT + fract(vBorde + vColor.r * 7.0) * 0.06);
  vec3 funda = vColor * (1.08 - 0.45 * canto) + reflejo * 0.2;
  color = mix(funda, color, pelada);
  alfa = mix(cuerpo, alfa, pelada);

  float luz = max(pulso(vCabeza), pulso(vOleada));
  float nucleo = max(luz, 0.1) * pelada;
  float fuga = vFuga * (0.45 + 0.55 * luz) * pelada;
  float s = 1.0 + vBorde;
  float halo = exp(-x * 0.95 / s) * (nucleo * 0.6 + fuga) / sqrt(s);
  halo *= smoothstep(5.0 + vBorde, 3.0, x);
  halo = clamp(halo, 0.0, 1.0);
  color = mix(color * alfa, uLaser, halo);
  alfa = alfa + halo - alfa * halo;

  // Por dentro la luz llena la hebra; la cabeza del pulso satura casi a blanco.
  float dentro = exp(-pow(x / (0.95 * s), 4.0)) * smoothstep(0.02, 0.5, luz) * pelada / sqrt(s);
  color = mix(color, uLaser, dentro);
  alfa = alfa + dentro - alfa * dentro;
  float blanco = exp(-pow(x / (0.5 * s), 2.0)) * smoothstep(0.55, 1.0, luz) * pelada / sqrt(s);
  color = mix(color, vec3(1.0, 0.94, 0.88), blanco);
  alfa = alfa + blanco - alfa * blanco;

  gl_FragColor = vec4(color, alfa) * vVisible;
}
`

export const PUNTA_VERT = /* glsl */ `
${COMUN}
varying vec2 vP;         // posición en radios
varying float vBorde;
varying float vLuz;

float llegada(float cabeza) {
  float d = cabeza - 1.0;
  return d > 0.0 ? exp(-d * 5.5) : exp(d * 45.0);
}

void main() {
  vec3 v = reposo(1.0);
  v += empuje(v, 1.0);
  float radio = max(aDatos.x * 1.25, uPixel * -v.z * 0.9);
  float coc = desenfoque(v.z) * 1.5;
  float ancho = radio * 9.0 + coc;
  v.xy += position.xy * ancho;
  vP = position.xy * ancho / radio;
  vBorde = coc / radio;
  vLuz = max(llegada(cabeza()), llegada(cabezaOleada()));
  gl_Position = projectionMatrix * vec4(v, 1.0);
}
`

export const PUNTA_FRAG = /* glsl */ `
uniform vec3 uLaser;
uniform vec3 uVidrio;
varying vec2 vP;
varying float vBorde;
varying float vLuz;

void main() {
  float d = length(vP);
  float suave = 0.25 + fwidth(d);
  float radio = 1.0 + vBorde;
  float disco = smoothstep(radio + suave, radio - suave, d);

  // Cara cortada de la fibra: revestimiento claro y núcleo rojo.
  float nucleo = smoothstep(0.75, 0.35, d / radio);
  vec3 cara = mix(mix(uVidrio, vec3(0.95, 0.99, 0.98), 0.65), uLaser, nucleo * 0.8);
  vec3 encendida = mix(uLaser, vec3(1.0, 0.95, 0.9), smoothstep(1.0, 0.2, d / radio));
  float opaco = disco * mix(1.0, 0.45, clamp(vBorde * 0.25, 0.0, 1.0));
  vec3 color = mix(cara, encendida, vLuz) * opaco;
  float alfa = opaco;

  float halo = exp(-max(d - radio, 0.0) * 0.55) * vLuz * 0.75 * smoothstep(9.0 + vBorde, 5.0, d) * (1.0 - disco);
  color = mix(color, uLaser, halo);
  alfa = alfa + halo - alfa * halo;
  gl_FragColor = vec4(color, alfa);
}
`

export const PLASTICO_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vVista;
void main() {
  vec4 v = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalMatrix * normal;
  vVista = -v.xyz;
  gl_Position = projectionMatrix * v;
}
`

export const PLASTICO_FRAG = /* glsl */ `
uniform vec3 uColor;
varying vec3 vNormal;
varying vec3 vVista;
void main() {
  vec3 n = normalize(vNormal);
  vec3 l = normalize(vec3(-0.45, 0.75, 0.6));
  float difusa = 0.5 + 0.5 * dot(n, l);
  float brillo = pow(max(dot(n, normalize(l + normalize(vVista))), 0.0), 45.0);
  gl_FragColor = vec4(uColor * mix(0.66, 1.1, difusa) + brillo * 0.3, 1.0);
}
`

// Los colores van en sRGB directo, sin conversión: son los mismos que en el CSS.

const COMUN = /* glsl */ `
uniform float uTiempo;
uniform float uOleada;   // segundo en que se lanzó la última oleada
uniform vec3 uPuntero;   // dirección del rayo del puntero, en espacio de cámara
uniform float uFuerza;   // 0 sin puntero, 1 con él
uniform float uFoco;     // distancia enfocada
uniform float uPixel;    // tamaño de un píxel a distancia 1

uniform sampler2D uCaminos;   // una fila por hebra: posición y distancia recorrida
uniform float uParalaje;      // 0 con "reducir movimiento": todo se desplaza con la página
uniform float uMedioAlto;     // media ventana, en unidades 3D
uniform vec2 uFunda;          // alturas entre las que las hebras van dentro del cable
uniform float uLlegada;       // 1 al llegar al final de la página
uniform float uOrigen;        // altura desde la que baja la última oleada

attribute vec3 aColor;
attribute vec4 aDatos;        // radio, fase, separación entre pulsos, destino

const float ULTIMO = float(PUNTOS - 1);

vec4 camino(float i) {
  return texelFetch(uCaminos, ivec2(int(clamp(i, 0.0, ULTIMO)), gl_InstanceID), 0);
}

// Al espacio de la cámara. Sin paralaje, la altura en pantalla no depende de la profundidad.
vec3 aCamara(vec3 p) {
  vec3 v = (modelViewMatrix * vec4(p, 1.0)).xyz;
  v.y *= mix(-v.z / uFoco, 1.0, uParalaje);
  return v;
}

// Dentro del cable cerrado las hebras no se mueven: atravesarían la funda.
float libre(float y) {
  return max(smoothstep(uFunda.x, uFunda.x + 0.5, y), 1.0 - smoothstep(uFunda.y - 0.5, uFunda.y, y));
}

vec3 empuje(vec3 v, vec4 c) {
  vec3 delta = v - uPuntero * dot(v, uPuntero);
  float d = length(delta) + 1e-4;
  return delta / d * exp(-d * d / 0.8) * 0.42 * uFuerza * smoothstep(0.2, 1.4, c.w) * libre(c.y);
}

// Punto de la hebra con el vaivén y sin el empuje.
vec3 reposo(vec4 c) {
  float f = aDatos.y * 6.283;
  vec3 vaiven = vec3(sin(uTiempo * 0.55 + f), 0.0, cos(uTiempo * 0.43 + f));
  return aCamara(c.xyz + vaiven * 0.045 * smoothstep(0.3, 2.5, c.w) * (1.0 - 0.8 * aDatos.w) * libre(c.y));
}

// Distancia por detrás de la cabeza del pulso: los pulsos bajan en fila por la hebra.
float trasPulso(float s) {
  return mod(uTiempo * 1.5 + aDatos.y * 40.0 - s, aDatos.z);
}
float trasOleada(float y) {
  return (uTiempo - uOleada) * 5.0 - (uOrigen - y) - aDatos.y * 1.2;
}

float desenfoque(float z) { return abs(-z - uFoco) * 0.0085; }
`

export const HEBRA_VERT = /* glsl */ `
${COMUN}
varying float vRecorrido;
varying float vX;        // distancia al eje, en radios
varying float vBorde;    // suavizado por desenfoque, en radios
varying float vTenue;
varying float vVisible;
varying float vPulso;
varying float vTrasOleada;
varying float vFuga;
varying vec3 vColor;

void main() {
  float i = position.x;
  vec4 ca = camino(i - 1.0), cb = camino(i), cc = camino(i + 1.0);
  float recorrido = cb.w;
  float resta = camino(ULTIMO).w - recorrido;
  vec3 a = reposo(ca), b = reposo(cb), c = reposo(cc);
  vec3 ea = empuje(a, ca), eb = empuje(b, cb), ec = empuje(c, cc);
  vec3 v = b + eb;
  vec3 tangente = (c + ec) - (a + ea);

  // Como en la fibra real, la luz se escapa donde la curva se cierra.
  float paso = length(tangente) * 0.5;
  vFuga = clamp(length(ea + ec - 2.0 * eb) / (paso * paso) * 0.6, 0.0, 1.0)
    * step(0.5, i) * step(i, ULTIMO - 0.5);

  float radio = max(aDatos.x, uPixel * -v.z * 0.6);
  float coc = desenfoque(v.z);
  float ancho = radio * 5.0 + coc;
  vec3 lado = cross(normalize(tangente), normalize(v));
  // De frente a la cámara, o bajo una punta desenfocada, la cinta se vería como un corte.
  float frente = smoothstep(0.02, 0.2, length(lado));
  float remate = mix(1.0, smoothstep(0.0, 0.3, resta), clamp(coc / radio, 0.0, 1.0));
  vTenue = aDatos.x / radio;
  vVisible = frente * remate;
  lado = normalize(lado);
  v += lado * position.y * ancho;

  vRecorrido = recorrido;
  vX = position.y * ancho / radio;
  vBorde = coc / radio;
  vPulso = trasPulso(recorrido);
  vTrasOleada = trasOleada(cb.y);
  vColor = aColor;
  gl_Position = projectionMatrix * vec4(v, 1.0);
}
`

export const HEBRA_FRAG = /* glsl */ `
uniform vec3 uLaser;
uniform vec3 uVidrio;
varying float vRecorrido;
varying float vX;
varying float vBorde;
varying float vTenue;
varying float vVisible;
varying float vPulso;
varying float vTrasOleada;
varying float vFuga;
varying vec3 vColor;

float brilla(float d) {
  return smoothstep(0.0, 0.06, d) * exp(-max(d, 0.0) * 2.1);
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
  float pelada = smoothstep(0.55, 0.6, vRecorrido + fract(vColor.r * 7.0) * 0.2);
  vec3 funda = vColor * (1.08 - 0.45 * canto) + reflejo * 0.2;
  color = mix(funda, color, pelada);
  alfa = mix(cuerpo, alfa, pelada);

  float luz = max(brilla(vPulso), brilla(vTrasOleada));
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

float llegada(float d) {
  return smoothstep(0.0, 0.08, d) * exp(-max(d, 0.0) * 1.3);
}

void main() {
  vec4 c = camino(ULTIMO);
  vec3 v = reposo(c);
  v += empuje(v, c);
  float radio = max(aDatos.x * (1.25 + 0.55 * aDatos.w), uPixel * -v.z * (0.9 + 0.6 * aDatos.w));
  float coc = desenfoque(v.z) * 1.5;
  float ancho = radio * 9.0 + coc;
  v.xy += position.xy * ancho;
  vP = position.xy * ancho / radio;
  vBorde = coc / radio;
  gl_Position = projectionMatrix * vec4(v, 1.0);
  // Las que llegan a un título se encienden al entrar en pantalla y ya no se apagan.
  float enPantalla = -v.y / (uMedioAlto * -v.z / uFoco);
  float destino = aDatos.w * mix(1.0, max(uLlegada, 1.0 - smoothstep(0.35, 0.85, enPantalla)), uParalaje);
  vLuz = max(destino, max(llegada(trasPulso(c.w)), llegada(trasOleada(c.y))));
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
uniform float uParalaje;
uniform float uFoco;
void main() {
  vec4 v = modelViewMatrix * vec4(position, 1.0);
  v.y *= mix(-v.z / uFoco, 1.0, uParalaje);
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

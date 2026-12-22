# Portfolio

Sitio personal de [Deras879](https://github.com/Deras879). En construcción.

## Desarrollo

Probado con Node.js 24.14.

```sh
npm ci          # instalar dependencias
npm run dev     # servidor de desarrollo
npm run lint    # revisar el código con ESLint
npm test        # ejecutar los tests una vez
npm run build   # compilar en dist/
```

## Cómo está hecho

La página es un mundo 3D que se recorre con el scroll. La versión en texto (`#texto`) reúne todo el contenido y es la que aparece si WebGL no está disponible.

- `src/paradas.ts`, `src/proyectos.ts` y `src/trayectoria.ts`: los textos, en español e inglés.
- `src/logica/`: los pasos de cada interacción, sin dibujo. Es lo que cubren los tests.
- `src/mundo/`: la escena con three.js, que se descarga aparte. Cada zona tiene su archivo en `src/mundo/zonas/`.
- `src/Mundo.tsx` y `src/VersionTexto.tsx`: la interfaz de cada versión.

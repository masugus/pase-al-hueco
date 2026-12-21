# Pase al hueco

**Jugar:** https://masugus.github.io/pase-al-hueco/

Juego de fútbol 3D para el navegador, pensado para jugar con el móvil en horizontal. También funciona con teclado o mando.

Es un juego original inspirado en los simuladores de fútbol de los años 2000. Equipos, jugadores, estadio, sonido y menús son inventados. No tiene relación con ninguna saga ni usa material de otros juegos.

## Qué tiene

- Balón con física propia: rozamiento, efecto, bote, postes y red.
- Pase al hueco, barra de potencia, vaselina, tiro colocado, remate al primer toque y cuatro regates.
- Jugadores con atributos, habilidades, cansancio y forma del día.
- Fuera de juego, faltas con barrera, tarjetas, penaltis, prórroga y repeticiones.
- Partido rápido, copa, modo club con fichajes y entrenamiento.
- Cinco niveles de dificultad, lluvia, nieve y tres horas del día.

## Controles

| Acción | Móvil | Teclado |
| --- | --- | --- |
| Moverse | Arrastrar en la mitad izquierda | Flechas o WASD |
| Esprintar | Pasar del aro del stick | Mayúsculas |
| Pase / Presión | Pase | J |
| Tiro / Entrada | Tiro | K |
| Centro / Ayuda | Centro | L |
| Hueco / Portero | Hueco | I |
| Regate / Cambio | Regate | Espacio |

Mantén el botón para dar más fuerza. En Tiro, desliza hacia arriba para la vaselina y hacia abajo para el tiro colocado.

## Ejecutarlo

No hay compilación: son módulos de JavaScript sin empaquetar. Three.js se carga desde jsDelivr.

```sh
npm start        # http://localhost:8080
npm test         # partidos de la CPU contra la CPU, sin pantalla
npm run test:bot # un jugador automático en varias dificultades
```

## Archivos

- `js/sim.js`: el partido (IA, reglamento, porteros y balón parado), sin pantalla ni sonido.
- `js/fisica.js`: el balón.
- `js/datos.js`: equipos, jugadores y formaciones.
- `js/modos.js`: copa, modo club y guardado.
- `js/escena.js` y `js/cuerpo.js`: estadio, cámaras, clima y futbolistas animados.
- `js/mandos.js`, `js/ui.js`, `js/sonido.js` y `js/main.js`: entrada, menús, audio y bucle.

Hecho con Claude Opus 5.6.

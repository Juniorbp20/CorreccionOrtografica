# Ortografía — Especificación (v1)

App tipo juego, para niños y adultos, que detecta palabras mal escritas y **enseña la regla** detrás de cada error para que el usuario no lo vuelva a cometer.

## Decisiones

| Tema | Decisión |
| --- | --- |
| Plataforma | Web instalable (PWA), funciona offline en móvil y PC |
| Tecnología | React + TypeScript + Vite, Zustand (estado), vite-plugin-pwa, Vitest |
| Idiomas v1 | Español, Inglés (EE. UU.), Portugués (Brasil), Francés |
| Contenido | Banco curado local (JSON) de reglas y palabras; sin IA ni servidor |
| Público | Perfiles **Niño** / **Adulto** en el mismo dispositivo |
| Guardado | Local en el dispositivo (localStorage), por perfil, con exportar/importar copia |
| Voz | Dictado con la voz del navegador (Web Speech API) |

## Primer arranque

1. **Elegir idioma.** Toda la app (interfaz, explicaciones y palabras) usa ese idioma. Se puede cambiar en Ajustes.
2. **Crear perfil:** nombre, avatar, tipo Niño o Adulto. Puede haber varios perfiles.
3. **Prueba de nivel** opcional (~10 palabras) para decidir el nivel inicial.

## Modos

- **Práctica — "Corrígela":** se muestra una palabra mal escrita y el usuario la escribe bien. Variantes: elegir la correcta entre 3, y dictado.
- **Al fallar, la app enseña:** resalta las letras erróneas, explica la regla, da ejemplos, un truco para recordarla y palabras relacionadas. Para niños la explicación es simple y visual; para adultos, completa y con excepciones.
- **Aprende:** fichas por regla.
- **Repaso:** los errores se guardan y se repiten con repetición espaciada hasta dominarlos.
- **Prueba:** ejercicios mixtos sin pistas y con nota. Con 80 % o más se desbloquea el siguiente nivel.

## Juego

- **Racha diaria:** cuenta si se cumple la meta del día (p. ej. 10 ejercicios). 1 protector de racha por semana.
- **XP y niveles.**
- **5 vidas por ronda** de práctica. Sin vidas termina la ronda y se ofrece repasar los errores; se recargan en la siguiente ronda.
- **Logros** (7 días de racha, 100 palabras corregidas, regla dominada…).

## Modelo de contenido (por idioma)

- **Regla:** id, título, explicación para niño, explicación para adulto, ejemplos, truco, excepciones.
- **Palabra:** forma correcta, errores típicos, ids de reglas, nivel (1–5), apta para niños.

v1: unas 10 reglas × ~30 palabras por idioma. El francés y el portugués deberían revisarlos hablantes nativos.

## Fases

1. Base: proyecto, selección de idioma, perfiles y guardado local. ✅ en curso
2. Modo Práctica con explicaciones (español).
3. Contenido en inglés, portugués y francés.
4. Repaso de errores y modo Prueba.
5. Racha, XP, vidas y logros.
6. Instalación PWA pulida, sonidos, animaciones y pruebas.

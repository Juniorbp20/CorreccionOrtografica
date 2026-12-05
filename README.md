# CorreccionOrtografica — Ortografía

App tipo juego, para niños y adultos, que detecta palabras mal escritas y enseña la regla detrás de cada error. Funciona en español, inglés, portugués y francés, sin conexión, y guarda el progreso en el dispositivo.

La idea completa está en [docs/SPEC.md](docs/SPEC.md).

## Estado

- **Fase 1 (base):** selección de idioma, perfiles Niño/Adulto, pantalla de inicio con racha, XP y meta diaria, ajustes, guardado local y copia de seguridad (exportar/importar).
- **Fase 2 (Corrígela, español):** banco de 11 reglas y ~160 palabras; ejercicios de corregir, elegir la correcta y dictado por voz; al fallar se marcan las letras y se explica la regla (versión niño o adulto) con truco y ejemplos; rondas de 10 palabras con 5 vidas, repetición de los fallos, XP, racha y resumen. Los fallos se guardan para el futuro modo Repaso.

## Desarrollo

Requiere Node 20 o superior.

```bash
npm install
npm run dev      # servidor local en http://localhost:5173
npm test         # pruebas (Vitest)
npm run build    # versión de producción en dist/ (incluye la PWA)
npm run lint
```

## Estructura

```
src/
  types.ts              Tipos: idioma, perfil, progreso, racha
  i18n/                 Textos de la interfaz en los 4 idiomas
  store/useAppStore.ts  Estado global + guardado local + copia de seguridad
  lib/progress.ts       Racha diaria, protector semanal, niveles por XP, fallos
  lib/check.ts          Comparar respuestas y marcar letras (tildes incluidas)
  lib/session.ts        Rondas: elección de palabras, tipos de ejercicio, vidas, XP
  lib/speech.ts         Dictado con la voz del navegador
  content/              Reglas y palabras por idioma (es.ts)
  screens/              Pantallas (idioma, perfiles, inicio, ajustes, práctica)
```

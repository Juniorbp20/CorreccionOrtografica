# CorreccionOrtografica — Ortografía

App tipo juego, para niños y adultos, que detecta palabras mal escritas y enseña la regla detrás de cada error. Funciona en español, inglés, portugués y francés, sin conexión, y guarda el progreso en el dispositivo.

La idea completa está en [docs/SPEC.md](docs/SPEC.md).

## Estado

**Fase 1 (base):** selección de idioma, perfiles Niño/Adulto, pantalla de inicio con racha, XP y meta diaria, ajustes, guardado local y copia de seguridad (exportar/importar). Los modos de juego aparecen como "Próximamente".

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
  lib/progress.ts       Racha diaria, protector semanal, niveles por XP
  screens/              Pantallas (idioma, crear perfil, elegir perfil, inicio, ajustes)
```

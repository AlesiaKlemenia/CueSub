# CueSub

Precision Subtitle Editor — веб-редактор субтитров (SRT / ASS) на React + TypeScript + Vite. Работает полностью в браузере, без бэкенда.

## Деплой на Render

В репозитории есть `render.yaml` (Render Blueprint) — статический сайт:

- **Branch:** `develop`
- **Build command:** `npm install && npm run build`
- **Publish directory:** `dist`
- **Auto-deploy:** при каждом пуше в `develop`

Чтобы включить деплой: [Render Dashboard](https://dashboard.render.com) → **New → Blueprint** → подключить GitHub и выбрать репозиторий `AlesiaKlemenia/CueSub` → **Apply**. Render создаст сайт вида `https://cuesub.onrender.com`.

Или вручную: **New → Static Site**, те же branch / build command / publish directory.

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

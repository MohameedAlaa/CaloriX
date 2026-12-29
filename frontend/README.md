# CaloriX frontend

React 18, Vite and Tailwind CSS. Setup, features and deployment are described in the [main README](../README.md) and [DEPLOY.md](../DEPLOY.md).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 5173; `/api` is proxied to `127.0.0.1:8000` |
| `npm run lint` | ESLint |
| `npm run build` | Production build in `dist/` (needs `VITE_API_URL`, see `env.production.example`) |

```text
src/
├── pages/        one file per route
├── components/   ui/ (generic), meals/, metrics/, ai/
├── context/      sign-in state
├── services/     API calls, token storage and renewal
├── hooks/  lib/  loading helper; dates, nutrition maths, error texts, image resizing
└── index.css     design tokens and the cx-* component classes
```

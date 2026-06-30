# Ziwei Doushu App

Web/H5 first, mini-program ready Ziwei Doushu system.

## Layout

- `apps/api`: FastAPI backend for chart calculation, rule interpretation, AI report orchestration, and report storage.
- `apps/web`: Taro + React client for input, chart display, and report pages.
- `packages/shared`: Shared domain constants and TypeScript types.
- `data/rules`: Versioned interpretation rule library.
- `docs`: Product, algorithm, and deployment notes.

## Backend Quick Start

```bash
cd apps/api
python3 -m pytest
uvicorn ziwei_api.main:app --reload
```

## Frontend Quick Start

```bash
cd apps/web
npm install
npm run dev:h5
```

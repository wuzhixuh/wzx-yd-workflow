# Phone Accessories Inventory Server

This is the learning backend for the phone accessories inventory app.

## First Run

```bash
cd server
npm install
cp .env.example .env
npm run db:migrate -- --name init
npm run db:seed
npm run dev
```

Health check:

```bash
curl http://127.0.0.1:4000/api/health
```

## Learning Order

1. Read `prisma/schema.prisma` to understand the database shape.
2. Run Prisma Studio with `npm run db:studio`.
3. Open `src/routes/categories.ts` and test category CRUD.
4. Add frontend API calls to replace the current `localStorage` state step by step.

## Useful Endpoints

- `GET /api/health`
- `GET /api/categories`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `DELETE /api/categories/:id`
- `GET /api/category-nodes?categoryId=...`
- `GET /api/skus?categoryId=...`
- `POST /api/inventory/in`
- `POST /api/inventory/out`
- `POST /api/inventory/adjust`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/low-stock`

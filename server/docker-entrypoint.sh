#!/bin/sh
set -e

mkdir -p /app/data

npx prisma db push --skip-generate
npm run db:seed

exec node dist/src/index.js

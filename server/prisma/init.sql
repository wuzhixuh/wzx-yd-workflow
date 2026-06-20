PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL UNIQUE,
  "isProtected" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CategoryNode" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "categoryId" TEXT NOT NULL,
  "parentId" TEXT,
  "name" TEXT NOT NULL,
  "nodeType" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CategoryNode_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CategoryNode_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CategoryNode" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CategoryNode_categoryId_idx" ON "CategoryNode" ("categoryId");
CREATE INDEX IF NOT EXISTS "CategoryNode_parentId_idx" ON "CategoryNode" ("parentId");

CREATE TABLE IF NOT EXISTS "Sku" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "categoryId" TEXT NOT NULL,
  "nodeId" TEXT,
  "name" TEXT NOT NULL,
  "modelName" TEXT,
  "partName" TEXT,
  "brand" TEXT,
  "color" TEXT,
  "spec" TEXT,
  "attributes" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Sku_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Sku_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "CategoryNode" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Sku_categoryId_idx" ON "Sku" ("categoryId");
CREATE INDEX IF NOT EXISTS "Sku_nodeId_idx" ON "Sku" ("nodeId");

CREATE TABLE IF NOT EXISTS "Price" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "skuId" TEXT NOT NULL UNIQUE,
  "price" REAL,
  "costPrice" REAL,
  "currency" TEXT NOT NULL DEFAULT 'CNY',
  "note" TEXT,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Price_skuId_fkey" FOREIGN KEY ("skuId") REFERENCES "Sku" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Inventory" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "skuId" TEXT NOT NULL UNIQUE,
  "quantity" INTEGER NOT NULL DEFAULT 0,
  "lowStockThreshold" INTEGER NOT NULL DEFAULT 10,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Inventory_skuId_fkey" FOREIGN KEY ("skuId") REFERENCES "Sku" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "InventoryMovement" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "skuId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "beforeQuantity" INTEGER NOT NULL,
  "afterQuantity" INTEGER NOT NULL,
  "reason" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryMovement_skuId_fkey" FOREIGN KEY ("skuId") REFERENCES "Sku" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "InventoryMovement_skuId_idx" ON "InventoryMovement" ("skuId");
CREATE INDEX IF NOT EXISTS "InventoryMovement_type_idx" ON "InventoryMovement" ("type");
CREATE INDEX IF NOT EXISTS "InventoryMovement_createdAt_idx" ON "InventoryMovement" ("createdAt");

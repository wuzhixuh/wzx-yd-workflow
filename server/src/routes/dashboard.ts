import { Router } from "express";
import { prisma } from "../prisma.js";

export const dashboardRouter = Router();

dashboardRouter.get("/summary", async (_req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [skuCount, inventoryTotal, inventories, todayMovements] = await Promise.all([
    prisma.sku.count(),
    prisma.inventory.aggregate({ _sum: { quantity: true } }),
    prisma.inventory.findMany({
      select: { quantity: true, lowStockThreshold: true },
    }),
    prisma.inventoryMovement.groupBy({
      by: ["type"],
      where: { createdAt: { gte: startOfToday } },
      _count: { _all: true },
      _sum: { quantity: true },
    }),
  ]);

  const today = todayMovements.reduce<Record<string, { count: number; quantity: number }>>((acc, item) => {
    acc[item.type] = {
      count: item._count._all,
      quantity: item._sum.quantity ?? 0,
    };
    return acc;
  }, {});

  res.json({
    data: {
      skuCount,
      totalQuantity: inventoryTotal._sum.quantity ?? 0,
      lowStockCount: inventories.filter(item => item.quantity < item.lowStockThreshold).length,
      today,
    },
  });
});

dashboardRouter.get("/low-stock", async (_req, res) => {
  const items = await prisma.inventory.findMany({
    include: {
      sku: {
        include: {
          category: true,
          node: true,
        },
      },
    },
    orderBy: { quantity: "asc" },
  });

  res.json({
    data: items
      .filter(item => item.quantity < item.lowStockThreshold)
      .slice(0, 20),
  });
});

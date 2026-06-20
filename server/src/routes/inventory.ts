import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { sendError } from "../http.js";

export const inventoryRouter = Router();

const movementInput = z.object({
  skuId: z.string().min(1),
  quantity: z.number().int().positive(),
  reason: z.string().trim().optional(),
});

const adjustInput = z.object({
  skuId: z.string().min(1),
  quantity: z.number().int().min(0),
  reason: z.string().trim().optional(),
});

inventoryRouter.post("/in", async (req, res) => {
  try {
    const input = movementInput.parse(req.body);
    const movement = await changeStock(input.skuId, "IN", input.quantity, input.reason);
    res.status(201).json({ data: movement });
  } catch (error) {
    sendError(res, error);
  }
});

inventoryRouter.post("/out", async (req, res) => {
  try {
    const input = movementInput.parse(req.body);
    const movement = await changeStock(input.skuId, "OUT", -input.quantity, input.reason);
    res.status(201).json({ data: movement });
  } catch (error) {
    sendError(res, error);
  }
});

inventoryRouter.post("/adjust", async (req, res) => {
  try {
    const input = adjustInput.parse(req.body);
    const movement = await prisma.$transaction(async (tx) => {
      const current = await tx.inventory.upsert({
        where: { skuId: input.skuId },
        update: {},
        create: { skuId: input.skuId, quantity: 0 },
      });

      const beforeQuantity = current.quantity;
      const afterQuantity = input.quantity;
      await tx.inventory.update({
        where: { skuId: input.skuId },
        data: { quantity: afterQuantity },
      });

      return tx.inventoryMovement.create({
        data: {
          skuId: input.skuId,
          type: "ADJUST",
          quantity: afterQuantity - beforeQuantity,
          beforeQuantity,
          afterQuantity,
          reason: input.reason,
        },
      });
    });

    res.status(201).json({ data: movement });
  } catch (error) {
    sendError(res, error);
  }
});

inventoryRouter.get("/movements", async (_req, res) => {
  const movements = await prisma.inventoryMovement.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      sku: true,
    },
  });

  res.json({ data: movements });
});

async function changeStock(skuId: string, type: "IN" | "OUT", delta: number, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.inventory.upsert({
      where: { skuId },
      update: {},
      create: { skuId, quantity: 0 },
    });

    const beforeQuantity = current.quantity;
    const afterQuantity = beforeQuantity + delta;
    if (afterQuantity < 0) throw new Error("Inventory cannot be negative");

    await tx.inventory.update({
      where: { skuId },
      data: { quantity: afterQuantity },
    });

    return tx.inventoryMovement.create({
      data: {
        skuId,
        type,
        quantity: Math.abs(delta),
        beforeQuantity,
        afterQuantity,
        reason,
      },
    });
  });
}

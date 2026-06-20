import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { sendError } from "../http.js";

export const skusRouter = Router();

const skuInput = z.object({
  categoryId: z.string().min(1),
  nodeId: z.string().min(1).nullable().optional(),
  name: z.string().trim().min(1),
  modelName: z.string().trim().nullable().optional(),
  partName: z.string().trim().nullable().optional(),
  brand: z.string().trim().nullable().optional(),
  color: z.string().trim().nullable().optional(),
  spec: z.string().trim().nullable().optional(),
  attributes: z.record(z.unknown()).nullable().optional(),
  sortOrder: z.number().int().optional(),
  price: z.coerce.number().nonnegative().nullable().optional(),
  quantity: z.number().int().min(0).optional(),
});

skusRouter.get("/", async (req, res) => {
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const nodeId = typeof req.query.nodeId === "string" ? req.query.nodeId : undefined;

  const skus = await prisma.sku.findMany({
    where: {
      ...(categoryId ? { categoryId } : {}),
      ...(nodeId ? { nodeId } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      price: true,
      inventory: true,
    },
  });

  res.json({ data: skus });
});

skusRouter.post("/", async (req, res) => {
  try {
    const { price, quantity, attributes, ...data } = skuInput.parse(req.body);
    const sku = await prisma.sku.create({
      data: {
        ...data,
        attributes: attributes ? JSON.stringify(attributes) : undefined,
        price: price !== undefined && price !== null ? { create: { price } } : undefined,
        inventory: { create: { quantity: quantity ?? 0 } },
      },
      include: { price: true, inventory: true },
    });
    res.status(201).json({ data: sku });
  } catch (error) {
    sendError(res, error);
  }
});

skusRouter.patch("/:id", async (req, res) => {
  try {
    const { price, quantity, attributes, ...data } = skuInput.partial().parse(req.body);
    const sku = await prisma.$transaction(async (tx) => {
      const updated = await tx.sku.update({
        where: { id: req.params.id },
        data: {
          ...data,
          ...(attributes !== undefined ? { attributes: attributes ? JSON.stringify(attributes) : null } : {}),
        },
      });

      if (price !== undefined) {
        await tx.price.upsert({
          where: { skuId: updated.id },
          update: { price },
          create: { skuId: updated.id, price },
        });
      }

      if (quantity !== undefined) {
        await tx.inventory.upsert({
          where: { skuId: updated.id },
          update: { quantity },
          create: { skuId: updated.id, quantity },
        });
      }

      return tx.sku.findUnique({
        where: { id: updated.id },
        include: { price: true, inventory: true },
      });
    });

    res.json({ data: sku });
  } catch (error) {
    sendError(res, error);
  }
});

skusRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.sku.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    sendError(res, error);
  }
});

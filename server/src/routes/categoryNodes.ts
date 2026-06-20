import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { sendError } from "../http.js";

export const categoryNodesRouter = Router();

const nodeInput = z.object({
  categoryId: z.string().min(1),
  parentId: z.string().min(1).nullable().optional(),
  name: z.string().trim().min(1),
  nodeType: z.string().trim().nullable().optional(),
  sortOrder: z.number().int().optional(),
});

categoryNodesRouter.get("/", async (req, res) => {
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const parentId = typeof req.query.parentId === "string" ? req.query.parentId : undefined;

  const nodes = await prisma.categoryNode.findMany({
    where: {
      ...(categoryId ? { categoryId } : {}),
      ...(parentId ? { parentId } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { children: true, skus: true },
      },
    },
  });

  res.json({ data: nodes });
});

categoryNodesRouter.post("/", async (req, res) => {
  try {
    const data = nodeInput.parse(req.body);
    const node = await prisma.categoryNode.create({ data });
    res.status(201).json({ data: node });
  } catch (error) {
    sendError(res, error);
  }
});

categoryNodesRouter.patch("/:id", async (req, res) => {
  try {
    const data = nodeInput.partial().parse(req.body);
    const node = await prisma.categoryNode.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ data: node });
  } catch (error) {
    sendError(res, error);
  }
});

categoryNodesRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.categoryNode.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    sendError(res, error);
  }
});

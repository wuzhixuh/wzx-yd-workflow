import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { sendError } from "../http.js";

export const categoriesRouter = Router();

const categoryInput = z.object({
  name: z.string().trim().min(1),
  type: z.string().trim().min(1),
  isProtected: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const reorderInput = z.object({
  ids: z.array(z.string().min(1)),
});

categoriesRouter.get("/", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { nodes: true, skus: true },
      },
    },
  });

  res.json({ data: categories });
});

categoriesRouter.post("/", async (req, res) => {
  try {
    const data = categoryInput.parse(req.body);
    const category = await prisma.category.create({ data });
    res.status(201).json({ data: category });
  } catch (error) {
    sendError(res, error);
  }
});

categoriesRouter.patch("/-/reorder", async (req, res) => {
  try {
    const { ids } = reorderInput.parse(req.body);
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.category.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );
    res.json({ data: { ids } });
  } catch (error) {
    sendError(res, error);
  }
});

categoriesRouter.patch("/:id", async (req, res) => {
  try {
    const data = categoryInput.partial().parse(req.body);
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ data: category });
  } catch (error) {
    sendError(res, error);
  }
});

categoriesRouter.delete("/:id", async (req, res) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { nodes: true, skus: true } } },
    });

    if (!category) return res.status(404).json({ error: "NOT_FOUND" });
    if (category.isProtected) throw new Error("Protected categories cannot be deleted");
    if (category._count.nodes > 0 || category._count.skus > 0) {
      throw new Error("Category still has child data");
    }

    await prisma.category.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    sendError(res, error);
  }
});

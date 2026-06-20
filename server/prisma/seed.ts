import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "南方科技苹果小件报价", type: "apple-parts", isProtected: true },
  { name: "石家庄南方科技屏幕报价", type: "screen", isProtected: true },
  { name: "石家庄南方科技电池报价", type: "battery", isProtected: true },
  { name: "全新全原后壳报价", type: "back-cover", isProtected: true },
  { name: "所有手机型号", type: "all-models", isProtected: true },
];

async function main() {
  for (const [sortOrder, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { type: category.type },
      update: {
        name: category.name,
        isProtected: category.isProtected,
        sortOrder,
      },
      create: {
        ...category,
        sortOrder,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

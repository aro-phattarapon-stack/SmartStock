import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.stockTransaction.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
  ]);

  const [products, transactions, categories, settings] = await Promise.all([
    prisma.product.count(),
    prisma.stockTransaction.count(),
    prisma.category.count(),
    prisma.warehouseSetting.count(),
  ]);

  console.log(
    `Cleared mock data -> products=${products}, transactions=${transactions}, categories=${categories}, settings=${settings}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

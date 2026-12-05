/**
 * Seeds the four diffusers + the oil kit from src/lib/catalog.ts.
 *
 *   npm run db:push   # create the schema
 *   npm run db:seed   # this file
 *
 * Idempotent: re-running updates copy/pricing in place rather than duplicating
 * rows, so it is safe to run after every catalogue edit.
 *
 * NOTE: this seeds products only. It deliberately does not create sample
 * orders, waitlist signups or reviews — the admin dashboard should show real
 * data from day one, never invented data.
 */
import { PrismaClient } from "@prisma/client";
import { CATALOG } from "../src/lib/catalog";

const prisma = new PrismaClient();

async function main() {
  for (const product of CATALOG) {
    const data = {
      name: product.name,
      kind: product.kind,
      sizeMl: product.sizeMl,
      priceInr: product.priceInr,
      tagline: product.tagline,
      description: product.description,
      images: JSON.stringify(product.images),
      highlights: JSON.stringify(product.highlights),
      sortOrder: product.sortOrder,
      active: true,
    };

    await prisma.product.upsert({
      where: { slug: product.slug },
      create: { slug: product.slug, ...data },
      update: data,
    });

    console.log(`  seeded  ${product.slug.padEnd(24)} ₹${product.priceInr}`);
  }

  const count = await prisma.product.count();
  console.log(`\nDone. ${count} products in the catalogue.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

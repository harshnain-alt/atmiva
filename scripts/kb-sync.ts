/**
 * Syncs the Atmiva knowledge base into Pinecone Assistant.
 *
 *   npm run kb:sync
 *
 * What it does, in order:
 *   1. Creates the assistant if it does not exist, or updates its instructions
 *      if it does. Safe to run repeatedly.
 *   2. Regenerates the "Live catalogue" document from the storefront, so prices
 *      and stock are current as of this run.
 *   3. Builds one document per product from the storefront's own descriptions.
 *   4. Loads the reviewed markdown files from content/knowledge/, skipping any
 *      that still carry the NEEDS-REVIEW marker.
 *   5. Uploads new documents and replaces changed ones in place.
 *
 * Run it after editing anything in content/knowledge/, and on a schedule (or
 * from a Shopify product webhook) to keep prices fresh.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { Pinecone } from "@pinecone-database/pinecone";

import { ASSISTANT_INSTRUCTIONS, CHAT_CONFIG, UNREVIEWED_MARKER } from "../src/lib/chat/config";
import {
  buildGuideDocuments,
  buildLiveCatalogDocument,
  buildProductDocuments,
  type KnowledgeDocument,
} from "../src/lib/chat/kb";

const KNOWLEDGE_DIR = path.join(process.cwd(), "content", "knowledge");

async function ensureAssistant(pc: Pinecone): Promise<void> {
  const { assistants } = await pc.listAssistants();
  const exists = (assistants ?? []).some((a) => a.name === CHAT_CONFIG.assistantName);

  if (exists) {
    await pc.updateAssistant({
      name: CHAT_CONFIG.assistantName,
      instructions: ASSISTANT_INSTRUCTIONS,
    });
    console.log(`  assistant "${CHAT_CONFIG.assistantName}" found — instructions updated`);
    return;
  }

  await pc.createAssistant({
    name: CHAT_CONFIG.assistantName,
    instructions: ASSISTANT_INSTRUCTIONS,
    region: CHAT_CONFIG.region,
    metadata: { project: "atmiva", surface: "storefront-support" },
  });
  console.log(`  assistant "${CHAT_CONFIG.assistantName}" created in region ${CHAT_CONFIG.region}`);
}

async function main() {
  if (!process.env.PINECONE_API_KEY) {
    console.error(
      "\n  PINECONE_API_KEY is not set.\n\n" +
        "  Create a key at https://app.pinecone.io (API Keys), then add it to .env:\n" +
        '    PINECONE_API_KEY="pcsk_..."\n',
    );
    process.exit(1);
  }

  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

  console.log("\nAssistant");
  await ensureAssistant(pc);

  console.log("\nBuilding documents");
  const documents: KnowledgeDocument[] = [];

  const catalogue = await buildLiveCatalogDocument();
  documents.push(catalogue);
  console.log(`  ${catalogue.name.padEnd(38)} (prices + stock, regenerated now)`);

  const products = await buildProductDocuments();
  documents.push(...products);
  console.log(`  ${String(products.length).padStart(2)} product documents from the storefront`);

  const { documents: guides, skipped } = await buildGuideDocuments(KNOWLEDGE_DIR);
  documents.push(...guides);
  for (const guide of guides) {
    console.log(`  ${guide.name.padEnd(38)} (reviewed)`);
  }

  if (skipped.length > 0) {
    console.log(`\n  Skipped ${skipped.length} unreviewed file(s):`);
    for (const name of skipped) console.log(`    - ${name}`);
    console.log(
      `\n  These still contain "${UNREVIEWED_MARKER}". Replace the PLACEHOLDER values\n` +
        "  with your real answers, delete the marker line, and run this again.\n" +
        "  Until then the bot will say it doesn't know, which is the safe answer.",
    );
  }

  // The SDK uploads from a file path, so stage the generated documents on disk.
  const stageDir = await mkdtemp(path.join(tmpdir(), "atmiva-kb-"));
  const assistant = pc.assistant(CHAT_CONFIG.assistantName);

  try {
    const existing = await assistant.listFiles({});
    const byName = new Map(
      (existing.files ?? [])
        .filter((file) => typeof file.name === "string" && typeof file.id === "string")
        .map((file) => [file.name as string, file.id as string]),
    );

    console.log("\nUploading");
    let created = 0;
    let replaced = 0;

    for (const doc of documents) {
      const filePath = path.join(stageDir, doc.name);
      await writeFile(filePath, doc.content, "utf8");

      const existingId = byName.get(doc.name);
      if (existingId) {
        // Replace in place so citations keep pointing at one stable file
        // rather than accumulating duplicates on every sync.
        await assistant.upsertFile({ assistantFileId: existingId, path: filePath });
        replaced += 1;
      } else {
        await assistant.uploadFile({ path: filePath });
        created += 1;
      }
      process.stdout.write(".");
    }

    console.log(`\n  ${created} new, ${replaced} replaced, ${documents.length} total`);

    // A document removed from the repo should stop being answerable.
    const wanted = new Set(documents.map((doc) => doc.name));
    const orphans = [...byName.entries()].filter(([name]) => !wanted.has(name));
    for (const [name, id] of orphans) {
      await assistant.deleteFile(id);
      console.log(`  removed stale document: ${name}`);
    }

    console.log(
      "\nDone. Pinecone processes uploads asynchronously, so give it a minute\n" +
        "before the newest text is answerable.\n",
    );
  } finally {
    await rm(stageDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error("\nSync failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});

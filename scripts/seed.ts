import { db } from "../src/lib/store";
import { knowledge } from "../src/lib/knowledge";
import { seedData } from "../src/lib/seed-data";
async function main() {
  const seed = seedData();
  for (const lead of seed.leads) await db.insert("leads", lead, true);
  for (const message of seed.messages)
    await db.insert("messages", message, true);
  for (const followup of seed.followups)
    await db.insert("followups", followup, true);
  for (const doc of knowledge) {
    if (await db.get("knowledge", doc.id))
      await db.patch("knowledge", doc.id, doc);
    else await db.insert("knowledge", doc);
  }
  console.log("Seed complete: existing leads preserved; knowledge refreshed.");
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

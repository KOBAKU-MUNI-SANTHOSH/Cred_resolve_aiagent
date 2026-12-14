import fs from "node:fs";
import { db, storageMode } from "../src/lib/store";
import type { Knowledge } from "../src/lib/types";
const cases = [
  ["Who does CredResolve serve banks NBFC lenders", "overview"],
  ["Aayudh segmentation strategy", "aayudh"],
  ["Aastra playbook channel workflow", "aastra"],
  ["Chakra voice calling coverage", "chakra"],
  ["Jatayu field geo visit tracking", "jatayu"],
  ["Vajra legal litigation", "vajra"],
  ["Drona speech QA call quality", "drona"],
  ["DPDzero competitor comparison", "competitor"],
  ["pricing quote discount", "commercial"],
  ["security compliance RBI guarantee", "trust"],
  ["refund fee offer", "commercial"],
  ["automation integration playbook", "aastra"],
];
async function main() {
  if (storageMode() !== "supabase")
    throw new Error(
      "Configure and seed Supabase before evaluating production PostgreSQL retrieval.",
    );
  const results = [];
  for (const [query, expected] of cases) {
    const docs = (await db.search(query)) as Knowledge[];
    const retrieved = docs.map((d) => d.id);
    results.push({
      query,
      expected,
      retrieved,
      passed: retrieved.includes(expected),
    });
  }
  const output = {
    generated_at: new Date().toISOString(),
    method: "Live Supabase PostgreSQL full-text + tag retrieval",
    sample_size: cases.length,
    recall_at_3: results.filter((r) => r.passed).length / cases.length,
    results,
  };
  fs.mkdirSync("docs/results", { recursive: true });
  fs.writeFileSync(
    "docs/results/retrieval-postgres.json",
    JSON.stringify(output, null, 2),
  );
  console.log(JSON.stringify(output, null, 2));
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

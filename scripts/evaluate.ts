import fs from "node:fs";
import { localSearch } from "../src/lib/knowledge";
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
const results = cases.map(([query, expected]) => {
  const retrieved = localSearch(query).map((d) => d.id);
  return { query, expected, retrieved, passed: retrieved.includes(expected) };
});
fs.mkdirSync("docs/results", { recursive: true });
const output = {
  generated_at: new Date().toISOString(),
  method:
    "Offline local lexical retrieval; production Postgres FTS must be evaluated separately",
  sample_size: cases.length,
  recall_at_3: results.filter((r) => r.passed).length / cases.length,
  results,
};
fs.writeFileSync(
  "docs/results/retrieval-local.json",
  JSON.stringify(output, null, 2),
);
console.log(JSON.stringify(output, null, 2));

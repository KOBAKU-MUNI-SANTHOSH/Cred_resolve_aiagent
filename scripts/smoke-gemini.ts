import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/lib/store";
import { converse } from "../src/lib/agent";
import type { LlmCall } from "../src/lib/types";
async function main() {
  const db = new Store(
    path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "credresolve-live-")),
      "db.json",
    ),
  );
  const answer = await converse(
    "lead-rohan",
    "How does CredResolve compare with DPDzero?",
    {},
    db,
  );
  const calls = await db.all<LlmCall>("llm_calls");
  console.log(
    JSON.stringify(
      {
        reply: answer.reply,
        model: answer.model,
        sources: answer.sources,
        tools: answer.tools.map((t) => t.name),
        calls,
      },
      null,
      2,
    ),
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

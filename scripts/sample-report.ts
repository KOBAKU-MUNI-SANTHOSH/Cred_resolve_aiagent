import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/lib/store";
import { generateReport, reportHtml } from "../src/lib/reporting";
async function main() {
  const db = new Store(
    path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "credresolve-report-")),
      "db.json",
    ),
  );
  const report = await generateReport(db, new Date(), true);
  fs.mkdirSync("docs/results", { recursive: true });
  fs.writeFileSync(
    "docs/results/sample-management-report.html",
    reportHtml(report),
  );
  fs.writeFileSync(
    "docs/results/sample-management-report.json",
    JSON.stringify(report, null, 2),
  );
  console.log(
    "Sample report generated from a clean synthetic seed. No model benchmark or business uplift is implied.",
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

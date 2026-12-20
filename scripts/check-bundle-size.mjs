import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static";
const budgetBytes = 3_300_000;
const htmlBudgetBytes = 380_000;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else files.push({ path, size: statSync(path).size });
  }
  return files;
}

try {
  const files = walk(root);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  console.log(`Static chunk total: ${total} bytes (budget ${budgetBytes} bytes)`);
  console.log("Largest chunks:");
  for (const file of files.sort((a, b) => b.size - a.size).slice(0, 10)) {
    console.log(`  ${String(file.size).padStart(8)}  ${file.path}`);
  }
  if (total > budgetBytes) {
    console.error(`Bundle budget exceeded by ${total - budgetBytes} bytes`);
    process.exitCode = 1;
  }
} catch (error) {
  if (error?.code !== "ENOENT") {
    console.error("Bundle check failed:", error);
    process.exitCode = 1;
  } else {
    console.log("No .next/static build output found; run next build first.");
    process.exitCode = 1;
  }
}

try {
  const appRoot = ".next/server/app";
  const htmlFiles = walk(appRoot).filter((file) => file.path.endsWith(".html") && file.size > 0);
  if (htmlFiles.length > 0) {
    const largest = [...htmlFiles].sort((a, b) => b.size - a.size).slice(0, 10);
    console.log(`HTML documents: ${htmlFiles.length}`);
    for (const file of largest) console.log(`  ${String(file.size).padStart(8)}  ${file.path}`);
    const oversized = htmlFiles.filter((file) => file.size > htmlBudgetBytes);
    if (oversized.length > 0) {
      console.error(
        `HTML budget exceeded (${oversized[0].size} > ${htmlBudgetBytes}) in ${oversized[0].path}`,
      );
      process.exitCode = 1;
    }
  }
} catch (error) {
  if (error?.code !== "ENOENT") {
    console.error("HTML size check failed:", error);
    process.exitCode = 1;
  }
}

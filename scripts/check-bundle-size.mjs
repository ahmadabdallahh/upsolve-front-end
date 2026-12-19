import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static";
const budgetBytes = 3_300_000;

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
    process.exit(1);
  }
} catch {
  console.log("No .next/static build output found; run next build first.");
}

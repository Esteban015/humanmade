// Construye el JSON canonico (ARCHITECTURE 2.1) y su SHA-256. Claves ordenadas, sin espacios, UTF-8.
// Uso: node make-terms.mjs <contractId> <workId> <contentHashHex> <owner> <version> <priceStroops> <sacId> <aiAllowed> <outFile>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const [contractId, workId, contentHash, owner, version, price, sac, ai, outFile] = process.argv.slice(2);
const tpl = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "hm-license-template-demo.md"));
const obj = {
  ai_training_allowed: ai === "true", content_hash: contentHash, contract_id: contractId, owner,
  payment_asset: sac, price_stroops: String(price), schema: "humanmade.terms/1",
  template_sha256: createHash("sha256").update(tpl).digest("hex"), version: Number(version), work_id: String(workId),
};
const sorted = Object.fromEntries(Object.keys(obj).sort().map((k) => [k, obj[k]]));
const json = JSON.stringify(sorted);
writeFileSync(outFile, json);
console.log(createHash("sha256").update(Buffer.from(json, "utf8")).digest("hex"));

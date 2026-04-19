import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "json-schema-to-typescript";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const schemaPath = join(root, "daily_record.schema.json");
const outTs = join(root, "generated", "daily_record.d.ts");

const schema = JSON.parse(readFileSync(schemaPath, "utf8"));

mkdirSync(dirname(outTs), { recursive: true });

const ts = await compile(schema, "DailyRecord", {
  bannerComment: "/* eslint-disable */\n/* Auto-generated from daily_record.schema.json — do not edit */",
  style: { singleQuote: true, semi: true },
  unknownAny: false,
});

writeFileSync(outTs, ts);
console.log("Wrote", outTs);

import { mkdir, readFile, writeFile } from "node:fs/promises";

const rules = JSON.parse(await readFile(new URL("rules.json", import.meta.url), "utf8"));
const ts = `/** Generated from packages/recommendation-contract/rules.json. */\nexport const recommendationRules = ${JSON.stringify(rules, null, 2)} as const;\n`;

const destination = new URL("generated.ts", import.meta.url);
await mkdir(new URL(".", destination), { recursive: true });
await writeFile(destination, ts);

import { mkdir, readFile, writeFile } from "node:fs/promises";

const contract = JSON.parse(await readFile(new URL("contracts.json", import.meta.url), "utf8"));
const ts = `/** Generated from packages/client-contract/contracts.json. */\nexport const platformContract = ${JSON.stringify(contract, null, 2)} as const;\n`;

const destination = new URL("generated.ts", import.meta.url);
await mkdir(new URL(".", destination), { recursive: true });
await writeFile(destination, ts);

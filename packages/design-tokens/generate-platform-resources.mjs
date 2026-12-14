import { mkdir, readFile, writeFile } from "node:fs/promises";

const source = JSON.parse(await readFile(new URL("tokens.json", import.meta.url), "utf8"));
const groups = ["color", "space", "radius", "typography"];
const cssName = (value) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const css = `/* Generated from packages/design-tokens/tokens.json. Do not edit. */
:root {
${groups
  .flatMap((group) =>
    Object.entries(source[group]).map(([name, token]) => {
      const prefix = group === "color" ? "" : group === "typography" ? "type-" : `${group}-`;
      return `  --veylumi-${prefix}${cssName(name)}: ${token.$value}${token.$type === "dimension" ? "px" : ""};`;
    }),
  )
  .join("\n")}
}
`;

const destination = new URL("../../apps/web/app/generated-tokens.css", import.meta.url);
await mkdir(new URL(".", destination), { recursive: true });
await writeFile(destination, css);

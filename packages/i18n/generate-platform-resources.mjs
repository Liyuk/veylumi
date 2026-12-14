import { readFile } from "node:fs/promises";

const locales = ["zh-CN", "en-US"];
const resources = await Promise.all(
  locales.map(async (locale) => [
    locale,
    JSON.parse(await readFile(new URL(`locales/${locale}.json`, import.meta.url), "utf8")),
  ]),
);

const [defaultLocale, defaultMessages] = resources[0];
const expectedKeys = Object.keys(defaultMessages).sort();

for (const [locale, messages] of resources) {
  const keys = Object.keys(messages).sort();
  if (keys.join("\n") !== expectedKeys.join("\n")) {
    throw new Error(`${locale} does not match ${defaultLocale} translation keys`);
  }
  for (const key of expectedKeys) {
    if (typeof messages[key] !== "string" || messages[key].trim() === "") {
      throw new Error(`${locale} translation is empty for key: ${key}`);
    }
  }
}

console.log(`[i18n] verified ${expectedKeys.length} semantic keys across ${locales.join(", ")}`);

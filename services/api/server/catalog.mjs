import catalog from "../../../packages/catalog/catalog.json" with { type: "json" };
import healthReport from "../../../packages/catalog/health-report.json" with { type: "json" };

/** Shared V2 catalog backing Web and Server API. */
export const { schemaVersion, updatedAt, exchangeRateReference, brands, spus, products, tutorials } = catalog;
export { catalog, healthReport };

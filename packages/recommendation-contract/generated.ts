/** Generated from packages/recommendation-contract/rules.json. */
export const recommendationRules = {
  "version": 2,
  "eligibility": [
    "catalog product must be active",
    "brand origin filter must match when not all",
    "product domain and category must match when requested",
    "never filter product.region using CN or US consumer market strings"
  ],
  "weights": {
    "base": 48,
    "undertone": 20,
    "skin": 15,
    "region": 10,
    "category": 7,
    "marketLocal": 8,
    "shadeDistance": 12,
    "budgetMatch": 5,
    "feedbackPenalty": -12,
    "max": 99
  },
  "invariants": [
    "A matching reason and reasonCodes must accompany every score",
    "US and CN consumer markets rank all catalog items and boost local-official availability",
    "Negative feedback and vanity mismatches penalize matching attributes silently"
  ],
  "platformPreferences": {
    "web": [
      "score",
      "marketLocal",
      "latest"
    ]
  }
} as const;

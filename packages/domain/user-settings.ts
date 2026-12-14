export type UserLanguage = "zh-CN" | "en-US";
export type MarketPreference = "CN" | "US";

export type SharedUserSettings = {
  language: UserLanguage;
  market: MarketPreference;
  savePhotosByDefault: boolean;
  personalizedTutorials: boolean;
};

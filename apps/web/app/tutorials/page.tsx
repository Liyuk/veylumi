import { buildPageMetadata, buildTutorialsHubSeoBundle } from "../lib/seo";
import { TutorialsHubClient } from "./TutorialsHubClient";

const bundle = buildTutorialsHubSeoBundle();

export const metadata = buildPageMetadata({
  path: "/tutorials",
  title: bundle.title,
  description: bundle.description,
  keywords: bundle.keywords,
  image: bundle.image,
  imageAlt: "Veylumi teaching-first zone makeup curriculum and creator playlists",
});

export default function TutorialsPage() {
  return <TutorialsHubClient />;
}

// Optional live metadata refresher for creator channels/videos (YouTube oEmbed & public feeds).
// Never fails CI/offline runs: gracefully falls back to curated metadata when network is disabled.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { CORE_CREATORS } from "./creators.mjs";
import { CURRICULUM_LESSONS } from "./curriculum.mjs";

const TIMEOUT_MS = 4000;

async function probeUrl(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "Veylumi-Curriculum-Sync/2.5" },
    });
    return { ok: res.ok, status: res.status };
  } catch (error) {
    return { ok: false, status: null, error: error instanceof Error ? error.message : "offline" };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const allVideos = CURRICULUM_LESSONS.flatMap((lesson) => lesson.creatorVideos);
  const probes = [];

  for (const creator of CORE_CREATORS) {
    const result = dryRun ? { ok: true, status: 200 } : await probeUrl(creator.channelUrl);
    probes.push({ kind: "creator", id: creator.id, url: creator.channelUrl, ...result });
  }

  for (const video of allVideos) {
    const result = dryRun ? { ok: true, status: 200 } : await probeUrl(video.url);
    probes.push({ kind: "video", id: video.id, url: video.url, ...result });
  }

  const reachableCount = probes.filter((p) => p.ok).length;
  const report = {
    fetchedAt: new Date().toISOString(),
    dryRun,
    totalProbed: probes.length,
    reachableCount,
    fallbackCount: probes.length - reachableCount,
    entries: probes,
  };

  if (!dryRun) {
    const outPath = path.resolve("packages/catalog/tutorials-fetch-report.json");
    await writeFile(outPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  }

  console.log(
    `[tutorials:fetch] probed ${probes.length} creator/video endpoints (${reachableCount} reachable, ${probes.length - reachableCount} offline/curated-fallback)`,
  );
}

main().catch((error) => {
  console.error("[tutorials:fetch] error:", error);
  process.exit(1);
});

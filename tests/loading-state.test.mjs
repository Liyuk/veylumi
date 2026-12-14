import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Look Studio enters processing state before awaiting photo analysis requests", async () => {
  const source = await readFile(
    new URL("../apps/web/app/features/studio/LookStudioView.tsx", import.meta.url),
    "utf8",
  );
  const startFn = source.indexOf("const handleGenerate = async () =>");
  assert.notEqual(startFn, -1, "handleGenerate handler should exist");
  const slice = source.slice(startFn, startFn + 2200);
  const stageIdx = slice.indexOf("setJobStage(");
  const callIdx = slice.indexOf("await onRunPhotoLook(");
  assert.notEqual(stageIdx, -1, "setJobStage should be called before awaiting analysis");
  assert.notEqual(callIdx, -1, "onRunPhotoLook call should exist");
  assert.ok(stageIdx < callIdx, "processing job stage must be set before awaiting analysis");
});

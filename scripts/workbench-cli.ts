import { existsSync, readFileSync } from "node:fs";
import { WORKBENCH_ROOT, ensureWorkbenchDirs, resolveConfinedPath } from "../server/src/config.ts";
import {
  importOpenMotionBrandkit,
  importOpenMotionLiveAssetById,
  importOpenMotionLocalAsset,
  listAllBrandkits,
  listLocalAssets,
  scanLocalAssetsDirectory,
} from "../server/src/services/asset-store.ts";
import {
  checkOpenMotionLiveStatus,
  getOpenMotionCheckoutSummary,
  listOpenMotionLocalAssets,
  listOpenMotionReferences,
} from "../server/src/services/openmotion-bridge.ts";
import {
  listRegisteredTemplatesAndCompositions,
  probeWorkspaceMedia,
  renderStill,
  renderVideo,
  runDoctor,
} from "../server/src/services/render-engine.ts";

function parseArgs(argv: string[]) {
  const [command = "help", ...rest] = argv;
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i += 1) {
    const tok = rest[i];
    if (tok.startsWith("--")) {
      const eq = tok.indexOf("=");
      if (eq > 0) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else {
        const next = rest[i + 1];
        if (next && !next.startsWith("--")) {
          flags[tok.slice(2)] = next;
          i += 1;
        } else {
          flags[tok.slice(2)] = true;
        }
      }
    } else {
      positional.push(tok);
    }
  }
  return { command, flags, positional };
}

function loadPropsFlag(flags: Record<string, string | boolean>): Record<string, unknown> {
  if (typeof flags["props-file"] === "string") {
    const confined = resolveConfinedPath(WORKBENCH_ROOT, flags["props-file"]);
    if (!existsSync(confined)) throw new Error(`Props file not found: ${flags["props-file"]}`);
    return JSON.parse(readFileSync(confined, "utf8")) as Record<string, unknown>;
  }
  if (typeof flags.props === "string") {
    return JSON.parse(flags.props) as Record<string, unknown>;
  }
  return {};
}

function printJson(payload: unknown): void {
  process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
}

async function main() {
  ensureWorkbenchDirs();
  const { command, flags, positional } = parseArgs(process.argv.slice(2));

  switch (command) {
    case "doctor": {
      printJson(await runDoctor());
      return;
    }
    case "list": {
      printJson(listRegisteredTemplatesAndCompositions());
      return;
    }
    case "openmotion-status": {
      printJson({
        local: getOpenMotionCheckoutSummary(),
        live: await checkOpenMotionLiveStatus(),
      });
      return;
    }
    case "assets": {
      const source = String(flags.source || "all");
      const category = typeof flags.category === "string" ? flags.category : "all";
      const q = typeof flags.q === "string" ? flags.q : "";
      const limit = Number(flags.limit || 20);
      if (source === "local") {
        printJson({ source, items: listLocalAssets({ category, q }).slice(0, limit) });
      } else if (source === "openmotion") {
        printJson({ source, ...listOpenMotionLocalAssets({ category, q, limit }) });
      } else if (source === "references") {
        printJson({ source, ...listOpenMotionReferences({ q, limit }) });
      } else {
        printJson({
          local: listLocalAssets({ category, q }).slice(0, limit),
          openmotion: listOpenMotionLocalAssets({ category, q, limit }),
        });
      }
      return;
    }
    case "scan-assets": {
      printJson(await scanLocalAssetsDirectory());
      return;
    }
    case "import-openmotion": {
      const assetId = String(flags.id || positional[0] || "");
      if (!assetId) throw new Error("Missing OpenMotion asset ID (--id <om-local-... or live assetId>)");
      const mode = flags.mode === "live" ? "live" : "local";
      const imported =
        mode === "live"
          ? await importOpenMotionLiveAssetById(assetId, typeof flags.title === "string" ? flags.title : undefined)
          : await importOpenMotionLocalAsset(assetId);
      printJson({ ok: true, asset: imported });
      return;
    }
    case "brandkits": {
      const origin = typeof flags.origin === "string" ? flags.origin : "all";
      const q = typeof flags.q === "string" ? flags.q : "";
      const limit = Number(flags.limit || 25);
      const items = listAllBrandkits({ origin, q });
      printJson({ total: items.length, items: items.slice(0, limit) });
      return;
    }
    case "import-brandkit": {
      const id = String(flags.id || positional[0] || "");
      if (!id) throw new Error("Missing OpenMotion brandkit ID (--id <brandkit-id>)");
      printJson({ ok: true, brandkit: importOpenMotionBrandkit(id) });
      return;
    }
    case "render-still": {
      const compositionId = String(flags.composition || flags.id || "");
      if (!compositionId) throw new Error("Missing --composition <CompositionId>");
      const props = loadPropsFlag(flags);
      const framesRaw = typeof flags.frames === "string" ? flags.frames : String(flags.frame ?? "30");
      const frames = framesRaw.split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
      const format = flags.format === "jpeg" ? "jpeg" : "png";
      const scale = Number(flags.scale || 1);
      const outName = typeof flags.out === "string" ? flags.out : undefined;
      const stills = [];
      for (const frame of frames.slice(0, 6)) {
        stills.push(
          await renderStill({
            compositionId,
            frame,
            props,
            format,
            scale,
            outName: frames.length === 1 ? outName : outName ? `${outName}-f${frame}` : undefined,
          })
        );
      }
      printJson({ ok: true, stills });
      return;
    }
    case "render-video": {
      const compositionId = String(flags.composition || flags.id || "");
      if (!compositionId) throw new Error("Missing --composition <CompositionId>");
      const props = loadPropsFlag(flags);
      const codec = (typeof flags.codec === "string" ? flags.codec : "h264") as "h264" | "h265" | "vp8" | "vp9";
      const crf = flags.crf ? Number(flags.crf) : 18;
      const scale = flags.scale ? Number(flags.scale) : 1;
      const outName = typeof flags.out === "string" ? flags.out : undefined;
      const stillIds = typeof flags["still-ids"] === "string" ? flags["still-ids"].split(",").map((s) => s.trim()).filter(Boolean) : [];
      const job = await renderVideo({ compositionId, props, codec, crf, scale, outName, stillReviewIds: stillIds });
      printJson({ ok: true, job });
      return;
    }
    case "probe": {
      const filePath = String(flags.file || positional[0] || "");
      if (!filePath) throw new Error("Missing file path (--file <relative-path>)");
      printJson({ ok: true, probe: await probeWorkspaceMedia(filePath) });
      return;
    }
    default: {
      printJson({
        usage: "pnpm workbench <command> [flags]",
        commands: [
          "doctor                              Check Node, Chrome, ffmpeg/ffprobe, Remotion, OpenMotion status",
          "list                                List Vibe Motion templates, Zod fields, slots, and compositions",
          "openmotion-status                   Inspect OpenMotion local library index and live API/MCP status",
          "assets [--source local|openmotion|references] [--category image|video|audio] [--q text]",
          "import-openmotion --id <assetId> [--mode local|live]",
          "brandkits [--origin local|openmotion] [--q text]",
          "render-still --composition <id> --frames 20,95,165 [--props-file path.json] [--scale 0.75]",
          "render-video --composition <id> [--props-file path.json] [--out demo.mp4] [--still-ids id1,id2]",
          "probe --file storage/renders/videos/demo.mp4",
        ],
      });
    }
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});

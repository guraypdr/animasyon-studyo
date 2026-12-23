import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { projectSchema, type Project } from "../src/schemas/project";

type RenderJob = {
  id: string;
  project: Project;
  options: ExportOptions;
  status: "queued" | "rendering" | "done" | "error";
  progress: number;
  outputPath?: string;
  tempDirectory?: string;
  error?: string;
};

type ExportOptions = {
  resolution: "720p" | "1080p" | "4k";
  fps: 24 | 30 | 60;
};

const jobs = new Map<string, RenderJob>();

function projectFileName(project: Project) {
  const name = project.name
    .normalize("NFKD")
    .replace(/[^\w -]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${name || "animasyon-projesi"}.mp4`;
}

async function readJsonBody(request: AsyncIterable<Uint8Array>, maxBytes = 20 * 1024 * 1024) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error("Proje dosyası 20 MB sınırını aşıyor.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

function sendJson(response: import("node:http").ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

export function remotionExportPlugin(): Plugin {
  let projectRoot = process.cwd();
  let bundlePromise: Promise<string> | null = null;
  let browserPromise: Promise<string> | null = null;

  const getServeUrl = () => {
    if (!bundlePromise) {
      bundlePromise = bundle({
        entryPoint: resolve(projectRoot, "src/renderer/renderEntry.tsx"),
        publicDir: null,
      }).catch(error => {
        bundlePromise = null;
        throw error;
      });
    }
    return bundlePromise;
  };

  const ensureRenderBrowser = () => {
    if (!browserPromise) {
      browserPromise = (async () => {
        const candidates = process.platform === "win32"
          ? [
            join(process.env.ProgramFiles ?? "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
            join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
            join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
            join(process.env.LOCALAPPDATA ?? "", "Microsoft", "Edge", "Application", "msedge.exe"),
          ]
          : process.platform === "darwin"
            ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"]
            : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge"];
        for (const candidate of candidates) {
          try {
            await access(candidate);
            return candidate;
          } catch {
            // Continue checking common browser install locations.
          }
        }
        const status = await ensureBrowser({ logLevel: "error" });
        if (status.type === "no-browser") throw new Error("Chrome veya Edge bulunamadı; Remotion için Chromium kurulumu gerekli.");
        if (status.type === "version-mismatch") throw new Error("Remotion Chromium sürümüyle uyumlu bir tarayıcı bulunamadı.");
        return status.path;
      })().catch(error => {
        browserPromise = null;
        throw error;
      });
    }
    return browserPromise;
  };

  const render = async (job: RenderJob) => {
    try {
      job.status = "rendering";
      job.progress = 0.02;
      const serveUrl = await getServeUrl();
      job.progress = 0.08;
      const browserExecutable = await ensureRenderBrowser();
      const project = { ...job.project, fps: job.options.fps };
      const inputProps = { project };
      const scale = job.options.resolution === "720p"
        ? 1 / 3
        : job.options.resolution === "1080p"
          ? 1 / 2
          : 1;
      const composition = await selectComposition({
        serveUrl,
        id: "AnimatedProject",
        inputProps,
        browserExecutable,
        logLevel: "error",
      });
      job.tempDirectory = await mkdtemp(join(tmpdir(), "animasyon-studyo-render-"));
      job.outputPath = join(job.tempDirectory, projectFileName(job.project));
      await renderMedia({
        composition,
        inputProps,
        serveUrl,
        browserExecutable,
        codec: "h264",
        crf: 10,
        pixelFormat: "yuv420p",
        imageFormat: "png",
        jpegQuality: 100,
        x264Preset: "slow",
        scale,
        outputLocation: job.outputPath,
        logLevel: "error",
        onProgress: progress => {
          job.progress = Math.min(0.99, 0.08 + progress.progress * 0.91);
        },
      });
      job.progress = 1;
      job.status = "done";
    } catch (error) {
      job.status = "error";
      job.error = error instanceof Error ? error.message : "MP4 oluşturulurken bilinmeyen bir hata oluştu.";
      if (job.tempDirectory) await rm(job.tempDirectory, { recursive: true, force: true }).catch(() => undefined);
      job.tempDirectory = undefined;
      job.outputPath = undefined;
    }
  };

  return {
    name: "animasyon-studyo-remotion-export",
    configResolved(config) {
      projectRoot = config.root;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = request.url ?? "";
        if (!url.startsWith("/api/render")) {
          next();
          return;
        }

        void (async () => {
          if (request.method === "POST" && url === "/api/render-still") {
            let body: unknown;
            try {
              body = await readJsonBody(request);
            } catch (error) {
              sendJson(response, 400, { error: error instanceof Error ? error.message : "Kare verileri okunamadı." });
              return;
            }
            const payload = body && typeof body === "object"
              ? body as { project?: unknown; frame?: unknown }
              : null;
            const parsed = projectSchema.safeParse(payload?.project);
            const frame = typeof payload?.frame === "number" && Number.isFinite(payload.frame)
              ? Math.max(0, Math.floor(payload.frame))
              : null;
            if (!parsed.success || frame === null) {
              sendJson(response, 400, { error: "Kare dışa aktarma verileri geçersiz." });
              return;
            }
            const tempDirectory = await mkdtemp(join(tmpdir(), "animasyon-studyo-still-"));
            try {
              const serveUrl = await getServeUrl();
              const browserExecutable = await ensureRenderBrowser();
              const inputProps = { project: parsed.data };
              const composition = await selectComposition({
                serveUrl,
                id: "AnimatedProject",
                inputProps,
                browserExecutable,
                logLevel: "error",
              });
              const outputPath = join(tempDirectory, "sahne-kare.png");
              await renderStill({
                composition,
                inputProps,
                serveUrl,
                browserExecutable,
                output: outputPath,
                frame,
                scale: 1,
                imageFormat: "png",
                logLevel: "error",
              });
              const fileInfo = await stat(outputPath);
              response.statusCode = 200;
              response.setHeader("Content-Type", "image/png");
              response.setHeader("Content-Length", fileInfo.size);
              response.setHeader("Content-Disposition", 'attachment; filename="sahne-kare-4k.png"');
              const stream = createReadStream(outputPath);
              stream.on("close", () => {
                void rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
              });
              stream.on("error", () => {
                if (!response.headersSent) response.statusCode = 500;
                response.end();
              });
              stream.pipe(response);
            } catch (error) {
              await rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
              throw error;
            }
            return;
          }

          if (request.method === "POST" && url === "/api/render") {
            let body: unknown;
            try {
              body = await readJsonBody(request);
            } catch (error) {
              sendJson(response, 400, { error: error instanceof Error ? error.message : "Proje okunamadı." });
              return;
            }
            const payload = body && typeof body === "object"
              ? body as { project?: unknown; options?: Partial<ExportOptions> }
              : null;
            const parsed = projectSchema.safeParse(payload?.project);
            const resolution = payload?.options?.resolution;
            const fps = payload?.options?.fps;
            if (!parsed.success || !resolution || !fps || !["720p", "1080p", "4k"].includes(resolution) || ![24, 30, 60].includes(fps)) {
              sendJson(response, 400, { error: "Proje verileri geçersiz; dışa aktarma başlatılamadı." });
              return;
            }
            const job: RenderJob = {
              id: randomUUID(),
              project: parsed.data,
              options: { resolution, fps },
              status: "queued",
              progress: 0,
            };
            jobs.set(job.id, job);
            sendJson(response, 202, { jobId: job.id });
            void render(job);
            return;
          }

          const match = url.match(/^\/api\/render\/([0-9a-f-]+)(\/file)?$/i);
          if (request.method !== "GET" || !match) {
            sendJson(response, 404, { error: "Dışa aktarma uç noktası bulunamadı." });
            return;
          }
          const job = jobs.get(match[1]!);
          if (!job) {
            sendJson(response, 404, { error: "Dışa aktarma işi bulunamadı veya süresi doldu." });
            return;
          }
          if (!match[2]) {
            sendJson(response, 200, { status: job.status, progress: job.progress, error: job.error, fileName: projectFileName(job.project) });
            return;
          }
          if (job.status !== "done" || !job.outputPath || !job.tempDirectory) {
            sendJson(response, 409, { error: "Video henüz hazır değil." });
            return;
          }

          const filePath = job.outputPath;
          const tempDirectory = job.tempDirectory;
          const filename = basename(filePath);
          const fileInfo = await stat(filePath);
          response.statusCode = 200;
          response.setHeader("Content-Type", "video/mp4");
          response.setHeader("Content-Length", fileInfo.size);
          response.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
          const stream = createReadStream(filePath);
          stream.on("error", () => {
            if (!response.headersSent) response.statusCode = 500;
            response.end();
          });
          stream.on("close", () => {
            jobs.delete(job.id);
            void rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
          });
          stream.pipe(response);
        })().catch(error => {
          if (!response.headersSent) sendJson(response, 500, { error: error instanceof Error ? error.message : "Dışa aktarma sunucusunda hata oluştu." });
          else response.end();
        });
      });
    },
  };
}

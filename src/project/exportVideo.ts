import type { Project } from "../schemas/project";

type ExportStatus = "queued" | "rendering" | "done" | "error";
type RenderJobStatus = {
  status: ExportStatus;
  progress: number;
  error?: string;
  fileName: string;
};

export type ExportOptions = {
  resolution: "720p" | "1080p" | "4k";
  fps: 24 | 30 | 60;
};

const pause = (milliseconds: number) => new Promise(resolve => window.setTimeout(resolve, milliseconds));

async function responseError(response: Response) {
  const body = await response.json().catch(() => null) as { error?: string } | null;
  return body?.error ?? `Dışa aktarma isteği başarısız oldu (${response.status}).`;
}

export async function exportProjectVideo(project: Project, onProgress: (progress: number, status: ExportStatus) => void, options: ExportOptions = { resolution: "4k", fps: 30 }) {
  const createResponse = await fetch("/api/render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project, options }),
  });
  if (!createResponse.ok) throw new Error(await responseError(createResponse));
  const { jobId } = await createResponse.json() as { jobId: string };
  if (!jobId) throw new Error("Render sunucusu iş kimliği döndürmedi.");

  while (true) {
    await pause(700);
    const statusResponse = await fetch(`/api/render/${jobId}`);
    if (!statusResponse.ok) throw new Error(await responseError(statusResponse));
    const status = await statusResponse.json() as RenderJobStatus;
    onProgress(status.progress, status.status);
    if (status.status === "error") throw new Error(status.error ?? "MP4 oluşturulamadı.");
    if (status.status !== "done") continue;

    const fileResponse = await fetch(`/api/render/${jobId}/file`);
    if (!fileResponse.ok) throw new Error(await responseError(fileResponse));
    return {
      blob: await fileResponse.blob(),
      fileName: status.fileName || "animasyon-projesi.mp4",
    };
  }
}

export async function exportStillFrame(project: Project, frame: number) {
  const response = await fetch("/api/render-still", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project, frame }),
  });
  if (!response.ok) throw new Error(await responseError(response));
  return {
    blob: await response.blob(),
    fileName: "sahne-kare-4k.png",
  };
}

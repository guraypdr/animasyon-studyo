import { projectSchema, type Project } from "../schemas/project";

const STORAGE_KEY = "animasyon-studyo:project";

export function loadLocalProject(): Project | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const result = projectSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function saveLocalProject(project: Project) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Keep editing available when browser storage is disabled or full.
  }
}

export function readProjectFile(file: File): Promise<Project> {
  return file.text().then(text => {
    try {
      const result = projectSchema.safeParse(JSON.parse(text));
      if (!result.success) throw new Error();
      return result.data;
    } catch {
      throw new Error("Bu dosya geçerli bir animasyon stüdyosu projesi değil.");
    }
  });
}

export function downloadProject(project: Project) {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${project.name.toLocaleLowerCase("tr").replace(/[^a-z0-9]+/g, "-") || "proje"}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

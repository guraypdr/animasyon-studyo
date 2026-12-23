import { create } from "zustand";
import { DEFAULT_SCENE_BACKGROUND, DEFAULT_SCENE_TRANSITION, DEFAULT_TEXT_BOX, sceneObjectSchema, sceneSchema, type ChartObject, type Project, type Scene, type SceneObject } from "../schemas/project";
import { loadLocalProject, saveLocalProject } from "../project/projectRepository";

type EditorState = {
  project: Project;
  past: Project[];
  future: Project[];
  transactionBase: Project | null;
  clipboard: SceneObject | null;
  activeSceneId: string;
  selectedId: string | null;
  selectedIds: string[];
  error: string | null;
  addObject: (type: SceneObject["type"]) => void;
  addImage: (src: string, name: string) => void;
  addAudio: (src: string, name: string) => void;
  updateObject: (id: string, patch: Record<string, unknown>) => void;
  removeObject: (id: string) => void;
  copyObject: (id: string) => void;
  pasteObject: () => void;
  duplicateObject: (id: string) => void;
  moveObjectLayer: (id: string, direction: "up" | "down" | "front" | "back") => void;
  toggleObjectSelection: (id: string) => void;
  moveSelectedObjects: (deltaX: number, deltaY: number) => void;
  alignSelectedObjects: (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  nudgeSelectedClips: (deltaSeconds: number) => void;
  selectObject: (id: string | null) => void;
  setActiveScene: (id: string) => void;
  addScene: () => void;
  renameScene: (id: string, name: string) => void;
  duplicateScene: (id: string) => void;
  removeScene: (id: string) => void;
  moveSceneTo: (id: string, targetIndex: number) => void;
  updateScene: (id: string, patch: Record<string, unknown>) => void;
  beginTransaction: () => void;
  endTransaction: () => void;
  undo: () => void;
  redo: () => void;
  loadProject: (project: Project) => void;
  clearError: () => void;
};

const HISTORY_LIMIT = 50;

function commitProject(state: EditorState, project: Project): Partial<EditorState> {
  if (project === state.project) return {};
  if (state.transactionBase) return { project };
  return {
    project,
    past: [...state.past, state.project].slice(-HISTORY_LIMIT),
    future: [],
  };
}

function selectionForProject(project: Project, sceneId: string, selectedId: string | null) {
  const activeSceneId = project.scenes.some(scene => scene.id === sceneId) ? sceneId : project.scenes[0]!.id;
  const activeScene = project.scenes.find(scene => scene.id === activeSceneId)!;
  const nextSelectedId = selectedId && activeScene.objects.some(object => object.id === selectedId) ? selectedId : null;
  return {
    activeSceneId,
    selectedId: nextSelectedId,
    selectedIds: nextSelectedId ? [nextSelectedId] : [],
  };
}

const initialProject: Project = {
  id: "project-demo",
  name: "YKS tanıtım videosu",
  fps: 30,
  scenes: [{
    id: "scene-1",
    name: "Sahne 1",
    width: 1280,
    height: 720,
    backgroundType: DEFAULT_SCENE_BACKGROUND.type,
    backgroundColor: DEFAULT_SCENE_BACKGROUND.color,
    backgroundEndColor: DEFAULT_SCENE_BACKGROUND.endColor,
    backgroundAngle: DEFAULT_SCENE_BACKGROUND.angle,
    transition: { ...DEFAULT_SCENE_TRANSITION },
    objects: [{
      id: "text-title",
      type: "text",
      content: "Fikirlerini\nhareketlendir.",
      x: 110,
      y: 242,
      width: 800,
      height: 230,
      animationId: "text-slide-left",
      duration: 1.8,
      delay: 0,
      holdDuration: 2,
      preAnimationVisibility: "hidden",
      endBehavior: "hold",
      easingType: "ease-in-out",
      exitAnimationId: "fade",
      exitDuration: 0.8,
      exitDelay: 0,
      fontFamily: "Inter, Arial, sans-serif",
      fontSize: 74,
      color: "#17233d",
      fontWeight: 750,
      align: "left",
    }],
  }],
};

const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const loadedProject = loadLocalProject() ?? initialProject;

const duplicateObject = (object: SceneObject): SceneObject => {
  const id = uid(object.type);
  if (object.type === "table") return { ...object, id, rows: object.rows.map(row => ({ ...row, id: uid("row") })) };
  if (object.type === "chart") return { ...object, id, data: object.data.map(item => ({ ...item, id: uid("data") })) };
  return { ...object, id };
};

const cloneObjectAtOffset = (object: SceneObject, offset = 24): SceneObject => {
  const cloned = duplicateObject(object);
  return {
    ...cloned,
    x: Math.min(1280 - cloned.width, cloned.x + offset),
    y: Math.min(720 - cloned.height, cloned.y + offset),
  };
};

function createEmptyScene(id: string, name: string): Scene {
  return {
    id,
    name,
    width: 1280,
    height: 720,
    objects: [],
    backgroundType: DEFAULT_SCENE_BACKGROUND.type,
    backgroundColor: DEFAULT_SCENE_BACKGROUND.color,
    backgroundEndColor: DEFAULT_SCENE_BACKGROUND.endColor,
    backgroundAngle: DEFAULT_SCENE_BACKGROUND.angle,
    transition: { ...DEFAULT_SCENE_TRANSITION },
  };
}

export const useEditorStore = create<EditorState>((set, get) => ({
  project: loadedProject,
  past: [],
  future: [],
  transactionBase: null,
  clipboard: null,
  activeSceneId: loadedProject.scenes[0]!.id,
  selectedId: loadedProject.scenes[0]!.objects[0]?.id ?? null,
  selectedIds: loadedProject.scenes[0]!.objects[0] ? [loadedProject.scenes[0]!.objects[0]!.id] : [],
  error: null,
  addObject: type => {
    const id = uid(type);
    const base = { id, type, x: 220, y: 260, width: 840, height: 180, duration: 2, delay: 0, holdDuration: 2, preAnimationVisibility: "hidden" as const, endBehavior: "hold" as const, exitAnimationId: "fade" as const, exitDuration: 0.8, exitDelay: 0, easingType: "ease-in-out" as const };
    let object: SceneObject;
    if (type === "text") {
      object = { ...base, type, animationId: "text-scale", content: "Yeni metin", fontFamily: "Inter, Arial, sans-serif", fontSize: 64, color: "#17233d", fontWeight: 700, align: "center" };
    } else if (type === "number") {
      object = { ...base, type, animationId: "number-count-up", from: 0, to: 1250, decimals: 0, thousandsSeparator: true, suffix: "", color: "#315efb", fontFamily: "Inter, Arial, sans-serif", fontSize: 100 };
    } else if (type === "chart") {
      object = {
        ...base, type, animationId: "chart-rise-sequence", x: 250, y: 135, width: 780, height: 450,
        chartType: "column",
        title: "Dönemlere göre başarı", minValue: 0, maxValue: 100, autoScale: true, color: "#5578f6",
        titleAnimationId: "none",
        axisAnimationId: "none",
        captionAnimationId: "none",
        data: [
          { id: uid("data"), label: "2022", value: 42 },
          { id: uid("data"), label: "2023", value: 68 },
          { id: uid("data"), label: "2024", value: 84 },
        ],
      };
    } else if (type === "table") {
      object = {
        ...base, type, animationId: "table-rows", x: 180, y: 210, width: 920, height: 300,
        title: "Konu özeti",
        headers: ["Konu", "Açıklama", "Durum"],
        rows: [
          { id: uid("row"), cells: ["Hücre yapısı", "Organizmanın temel birimi", "Tamamlandı"] },
          { id: uid("row"), cells: ["Enerji", "Hücresel solunum ve ATP", "Tekrar"] },
          { id: uid("row"), cells: ["Kalıtım", "DNA ve gen aktarımı", "Yeni konu"] },
        ],
        color: "#25314a", headerColor: "#4c67f2", backgroundColor: "#ffffff", fontSize: 16,
        columnWidths: [], columnAlignments: [], striped: true,
        borderStyle: "solid",
        borderColor: "#e8ebf2",
        borderWidth: 1,
        cellBackgroundColor: "#ffffff",
        zebraBackgroundColor: "#f6f8fc",
        titleAnimationId: "none",
        headerAnimationId: "none",
      };
    } else if (type === "text-box") {
      object = {
        ...base, type, animationId: "shape-box-open",
        color: "#315efb",
        backgroundMode: "solid",
        gradientEndColor: "#e9efff",
        gradientAngle: 135,
        colorTransitionEnabled: false,
        colorTransitionEnd: "#9eaeff",
        colorTransitionDuration: 1.2,
        borderRadius: 26,
        ...DEFAULT_TEXT_BOX,
      };
    } else if (type === "image" || type === "audio") {
      return;
    } else {
      object = {
        ...base, type, animationId: "shape-fade-scale", x: 510, y: 260, width: 200, height: 200,
        shapeKind: "star", fillMode: "filled", color: "#5578f6", strokeWidth: 10,
      };
    }
    const parsed = sceneObjectSchema.safeParse(object);
    if (!parsed.success) {
      set({ error: "Bu içerik oluşturulamadı. Girdi değerlerini kontrol edin." });
      return;
    }
    const activeSceneId = get().activeSceneId;
    set(state => {
      const project = { ...state.project, scenes: state.project.scenes.map(scene => scene.id === activeSceneId ? { ...scene, objects: [...scene.objects, parsed.data] } : scene) };
      return {
      ...commitProject(state, project),
      selectedId: id,
      selectedIds: [id],
      error: null,
      };
    });
  },
  addImage: (src, name) => set(state => {
    const id = uid("image");
    const activeSceneId = state.activeSceneId;
    const object = {
      id,
      type: "image" as const,
      x: 320,
      y: 170,
      width: 640,
      height: 360,
      animationId: "image-fade",
      duration: 1.2,
      delay: 0,
      holdDuration: 2,
      preAnimationVisibility: "hidden" as const,
      endBehavior: "hold" as const,
      exitAnimationId: "fade" as const,
      exitDuration: 0.8,
      exitDelay: 0,
      easingType: "ease-in-out" as const,
      src,
      name,
      fit: "contain" as const,
      opacity: 1,
      borderRadius: 0,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
    };
    const parsed = sceneObjectSchema.safeParse(object);
    if (!parsed.success) {
      return { error: "Görsel sahneye eklenemedi. Dosya boyutunu veya biçimini kontrol edin." };
    }
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(scene => scene.id === activeSceneId
        ? { ...scene, objects: [...scene.objects, parsed.data] }
        : scene),
    };
    return {
      ...commitProject(state, project),
      selectedId: id,
      selectedIds: [id],
      error: null,
    };
  }),
  addAudio: (src, name) => set(state => {
    const id = uid("audio");
    const activeSceneId = state.activeSceneId;
    const object = {
      id,
      type: "audio" as const,
      x: 0,
      y: 0,
      width: 40,
      height: 32,
      animationId: "none",
      duration: 0.2,
      delay: 0,
      holdDuration: 0,
      preAnimationVisibility: "hidden" as const,
      endBehavior: "hold" as const,
      exitAnimationId: "none" as const,
      exitDuration: 0.2,
      exitDelay: 0,
      easingType: "linear" as const,
      src,
      name,
      volume: 0.8,
      loop: false,
    };
    const parsed = sceneObjectSchema.safeParse(object);
    if (!parsed.success) {
      return { error: "Ses sahneye eklenemedi. Dosya biçimini veya boyutunu kontrol edin." };
    }
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(scene => scene.id === activeSceneId
        ? { ...scene, objects: [...scene.objects, parsed.data] }
        : scene),
    };
    return {
      ...commitProject(state, project),
      selectedId: id,
      selectedIds: [id],
      error: null,
    };
  }),
  updateObject: (id, patch) => {
    const state = get();
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return;
    const current = scene.objects.find(object => object.id === id);
    if (!current) return;
    const result = sceneObjectSchema.safeParse({ ...current, ...patch });
    if (!result.success) {
      const issue = result.error.issues[0];
      const path = issue?.path.join(".");
      const friendlyMessages: Record<string, string> = {
        content: "Metin en fazla 500 karakter olabilir.",
        fontSize: "Yazı boyutunu izin verilen aralıkta seçin.",
        duration: "Animasyon süresi 0,2–30 saniye arasında olmalı.",
        delay: "Başlangıç gecikmesi 0–30 saniye arasında olmalı.",
        "width": "Nesne genişliği sahne sınırlarını aşamaz.",
        "height": "Nesne yüksekliği sahne sınırlarını aşamaz.",
        data: "Grafikte en az 2, en fazla 12 kategori bulunabilir.",
        headers: "Tablo 2–8 sütun içerebilir.",
        rows: "Tablo satırları, sütun sayısıyla eşleşmeli; 1–12 satır aralığında olmalı.",
        columnWidths: "Sütun genişlikleri %10–90 arasında olmalı ve toplamı %100 etmeli.",
        columnAlignments: "Her sütun için bir hizalama seçilmeli.",
        shapeKind: "Geçersiz şekil türü seçildi.",
        strokeWidth: "Çizgi kalınlığı 2–32 arasında olmalı.",
        text: "Metin kutusu içeriği en fazla 300 karakter olabilir.",
        textFontSize: "Metin boyutunu izin verilen aralıkta seçin.",
        textDuration: "Metin animasyonu süresi 0,2–30 saniye arasında olmalı.",
        textAlign: "Geçersiz metin hizalaması seçildi.",
      };
      const friendlyKey = Object.keys(friendlyMessages).find(key => path === key || path?.startsWith(`${key}.`));
      const friendlyMessage = issue?.code === "custom"
        ? issue.message
        : friendlyKey ? friendlyMessages[friendlyKey] : issue?.message;
      set({ error: friendlyMessage ?? "Girilen değer geçersiz." });
      return;
    }
    if (result.data.type === "chart") {
      const chart = result.data as ChartObject;
      if (chart.chartType !== "pie" && !chart.autoScale && chart.maxValue <= chart.minValue) {
        set({ error: "Maksimum eksen değeri minimumdan büyük olmalı." });
        return;
      }
      if (chart.chartType !== "pie" && !chart.autoScale && chart.data.some(item => item.value > chart.maxValue || item.value < chart.minValue)) {
        set({ error: "Veri değerleri belirlediğiniz eksen sınırlarının dışında." });
        return;
      }
    }
    set(current => {
      const project = { ...current.project, scenes: current.project.scenes.map(item => item.id === current.activeSceneId ? { ...item, objects: item.objects.map(object => object.id === id ? result.data : object) } : item) };
      return { ...commitProject(current, project), error: null };
    });
  },
  removeObject: id => set(state => {
    const activeScene = state.project.scenes.find(scene => scene.id === state.activeSceneId);
    if (!activeScene?.objects.some(object => object.id === id)) return state;
    const project = { ...state.project, scenes: state.project.scenes.map(scene => scene.id === state.activeSceneId ? { ...scene, objects: scene.objects.filter(object => object.id !== id) } : scene) };
    return {
      ...commitProject(state, project),
      selectedId: state.selectedId === id ? null : state.selectedId,
      selectedIds: state.selectedIds.filter(item => item !== id),
      error: null,
    };
  }),
  copyObject: id => set(state => {
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    const object = scene?.objects.find(item => item.id === id);
    return object ? { clipboard: duplicateObject(object), error: null } : state;
  }),
  pasteObject: () => set(state => {
    if (!state.clipboard) return state;
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return state;
    const pasted = cloneObjectAtOffset(state.clipboard);
    const parsed = sceneObjectSchema.safeParse(pasted);
    if (!parsed.success) {
      return { error: "Nesne panodan sahne sınırlarına taşınamadı." };
    }
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId
        ? { ...item, objects: [...item.objects, parsed.data] }
        : item),
    };
    return {
      ...commitProject(state, project),
      clipboard: parsed.data,
      selectedId: parsed.data.id,
      selectedIds: [parsed.data.id],
      error: null,
    };
  }),
  duplicateObject: id => set(state => {
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    const object = scene?.objects.find(item => item.id === id);
    if (!object) return state;
    const pasted = cloneObjectAtOffset(object);
    const parsed = sceneObjectSchema.safeParse(pasted);
    if (!parsed.success) return { error: "Nesne sahne sınırlarının dışında kopyalanamadı." };
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId
        ? { ...item, objects: [...item.objects, parsed.data] }
        : item),
    };
    return {
      ...commitProject(state, project),
      clipboard: parsed.data,
      selectedId: parsed.data.id,
      selectedIds: [parsed.data.id],
      error: null,
    };
  }),
  moveObjectLayer: (id, direction) => set(state => {
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return state;
    const index = scene.objects.findIndex(object => object.id === id);
    if (index === -1) return state;
    const objects = [...scene.objects];
    const [object] = objects.splice(index, 1);
    if (!object) return state;

    if (direction === "front") objects.push(object);
    else if (direction === "back") objects.unshift(object);
    else {
      const targetIndex = direction === "up"
        ? Math.min(objects.length, index + 1)
        : Math.max(0, index - 1);
      objects.splice(targetIndex, 0, object);
    }

    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId
        ? { ...item, objects }
        : item),
    };
    return { ...commitProject(state, project), selectedId: id, error: null };
  }),
  toggleObjectSelection: id => set(state => {
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene?.objects.some(object => object.id === id)) return state;
    const exists = state.selectedIds.includes(id);
    const selectedIds = exists ? state.selectedIds.filter(item => item !== id) : [...state.selectedIds, id];
    return {
      selectedIds,
      selectedId: selectedIds.length > 0 ? (exists && state.selectedId === id ? selectedIds[0]! : (state.selectedId && selectedIds.includes(state.selectedId) ? state.selectedId : id)) : null,
      error: null,
    };
  }),
  moveSelectedObjects: (deltaX, deltaY) => set(state => {
    if (state.selectedIds.length === 0) return state;
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return state;
    const moved = scene.objects.map(object => {
      if (!state.selectedIds.includes(object.id)) return object;
      const next = {
        ...object,
        x: Math.max(0, Math.min(1280 - object.width, object.x + deltaX)),
        y: Math.max(0, Math.min(720 - object.height, object.y + deltaY)),
      };
      return sceneObjectSchema.parse(next);
    });
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId ? { ...item, objects: moved } : item),
    };
    return { ...commitProject(state, project), error: null };
  }),
  alignSelectedObjects: alignment => set(state => {
    if (state.selectedIds.length < 2) return state;
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return state;
    const selected = scene.objects.filter(object => state.selectedIds.includes(object.id));
    if (selected.length < 2) return state;
    let targetX: number | null = null;
    let targetY: number | null = null;
    if (alignment === "left") targetX = Math.min(...selected.map(object => object.x));
    if (alignment === "center") targetX = 1280 / 2;
    if (alignment === "right") targetX = Math.max(...selected.map(object => object.x + object.width));
    if (alignment === "top") targetY = Math.min(...selected.map(object => object.y));
    if (alignment === "middle") targetY = 720 / 2;
    if (alignment === "bottom") targetY = Math.max(...selected.map(object => object.y + object.height));
    const objects = scene.objects.map(object => {
      if (!state.selectedIds.includes(object.id)) return object;
      let x = object.x;
      let y = object.y;
      if (alignment === "left") x = targetX!;
      if (alignment === "center") x = targetX! - object.width / 2;
      if (alignment === "right") x = targetX! - object.width;
      if (alignment === "top") y = targetY!;
      if (alignment === "middle") y = targetY! - object.height / 2;
      if (alignment === "bottom") y = targetY! - object.height;
      return sceneObjectSchema.parse({ ...object, x: Math.max(0, Math.min(1280 - object.width, x)), y: Math.max(0, Math.min(720 - object.height, y)) });
    });
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId ? { ...item, objects } : item),
    };
    return { ...commitProject(state, project), error: null };
  }),
  nudgeSelectedClips: deltaSeconds => set(state => {
    if (state.selectedIds.length === 0) return state;
    const scene = state.project.scenes.find(item => item.id === state.activeSceneId);
    if (!scene) return state;
    const deltaFrames = Math.round(deltaSeconds * state.project.fps) / state.project.fps;
    const objects = scene.objects.map(object => {
      if (!state.selectedIds.includes(object.id)) return object;
      return sceneObjectSchema.parse({
        ...object,
        delay: Math.max(0, Math.min(30, object.delay + deltaFrames)),
      });
    });
    const project = {
      ...state.project,
      scenes: state.project.scenes.map(item => item.id === state.activeSceneId ? { ...item, objects } : item),
    };
    return { ...commitProject(state, project), error: null };
  }),
  selectObject: id => set(state => ({ selectedId: id, selectedIds: id ? [id] : [], error: state.selectedId === id ? state.error : null })),
  setActiveScene: id => set(state => state.project.scenes.some(scene => scene.id === id) ? { activeSceneId: id, selectedId: null, selectedIds: [], error: null } : state),
  addScene: () => set(state => {
    const id = uid("scene");
    const usedNames = new Set(state.project.scenes.map(scene => scene.name));
    let sceneNumber = state.project.scenes.length + 1;
    while (usedNames.has(`Sahne ${sceneNumber}`)) sceneNumber += 1;
    const project: Project = { ...state.project, scenes: [...state.project.scenes, createEmptyScene(id, `Sahne ${sceneNumber}`)] };
    return {
      ...commitProject(state, project),
      activeSceneId: id,
      selectedId: null,
      selectedIds: [],
      error: null,
    };
  }),
  renameScene: (id, name) => set(state => {
    const scene = state.project.scenes.find(item => item.id === id);
    if (!scene) return state;
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 40) {
      return { error: "Sahne adı 1–40 karakter arasında olmalı." };
    }
    if (trimmed === scene.name) return { error: null };
    const project: Project = { ...state.project, scenes: state.project.scenes.map(item => item.id === id ? { ...item, name: trimmed } : item) };
    return { ...commitProject(state, project), error: null };
  }),
  duplicateScene: id => set(state => {
    const index = state.project.scenes.findIndex(scene => scene.id === id);
    if (index === -1) return state;
    const source = state.project.scenes[index]!;
    const duplicated = {
      ...source,
      id: uid("scene"),
      name: `${source.name} kopyası`.slice(0, 40).trim(),
      objects: source.objects.map(duplicateObject),
    };
    const project: Project = {
      ...state.project,
      scenes: [...state.project.scenes.slice(0, index + 1), duplicated, ...state.project.scenes.slice(index + 1)],
    };
    return {
      ...commitProject(state, project),
      activeSceneId: duplicated.id,
      selectedId: null,
      selectedIds: [],
      error: null,
    };
  }),
  removeScene: id => set(state => {
    const index = state.project.scenes.findIndex(scene => scene.id === id);
    if (index === -1) return state;
    if (state.project.scenes.length <= 1) {
      return { error: "Projede en az bir sahne kalmalıdır." };
    }
    const scenes = state.project.scenes.filter(scene => scene.id !== id);
    const project: Project = { ...state.project, scenes };
    const removingActive = state.activeSceneId === id;
    const nextActiveId = removingActive ? scenes[Math.min(index, scenes.length - 1)]!.id : state.activeSceneId;
    return {
      ...commitProject(state, project),
      activeSceneId: nextActiveId,
      selectedId: removingActive ? null : state.selectedId,
      selectedIds: removingActive ? [] : state.selectedIds.filter(id => scenes.find(scene => scene.objects.some(object => object.id === id))),
      error: null,
    };
  }),
  moveSceneTo: (id, targetIndex) => set(state => {
    const fromIndex = state.project.scenes.findIndex(scene => scene.id === id);
    if (fromIndex === -1 || targetIndex === fromIndex || targetIndex < 0 || targetIndex >= state.project.scenes.length) return state;
    const scenes = [...state.project.scenes];
    const [moved] = scenes.splice(fromIndex, 1);
    scenes.splice(targetIndex, 0, moved!);
    const project: Project = { ...state.project, scenes };
    return { ...commitProject(state, project), error: null };
  }),
  updateScene: (id, patch) => {
    const state = get();
    const scene = state.project.scenes.find(item => item.id === id);
    if (!scene) return;
    const result = sceneSchema.safeParse({ ...scene, ...patch });
    if (!result.success) {
      const path = result.error.issues[0]?.path.join(".");
      const messages: Record<string, string> = {
        name: "Sahne adı 1–40 karakter arasında olmalı.",
        backgroundType: "Geçersiz arka plan türü seçildi.",
        backgroundColor: "Arka plan rengi #RRGGBB biçiminde olmalı.",
        backgroundEndColor: "Gradyan bitiş rengi #RRGGBB biçiminde olmalı.",
        backgroundAngle: "Gradyan açısı 0–360 derece arasında olmalı.",
        "transition.type": "Geçersiz geçiş türü seçildi.",
        "transition.duration": "Geçiş süresi 0,2–2 saniye arasında olmalı.",
      };
      set({ error: messages[path ?? ""] ?? "Sahne ayarı geçersiz." });
      return;
    }
    set(current => {
      const project = { ...current.project, scenes: current.project.scenes.map(item => item.id === id ? result.data : item) };
      return { ...commitProject(current, project), error: null };
    });
  },
  beginTransaction: () => set(state => state.transactionBase ? state : { transactionBase: state.project }),
  endTransaction: () => set(state => {
    if (!state.transactionBase) return state;
    if (state.transactionBase === state.project) return { transactionBase: null };
    return {
      past: [...state.past, state.transactionBase].slice(-HISTORY_LIMIT),
      future: [],
      transactionBase: null,
    };
  }),
  undo: () => set(state => {
    if (state.transactionBase || state.past.length === 0) return state;
    const project = state.past[state.past.length - 1]!;
    return {
      project,
      past: state.past.slice(0, -1),
      future: [state.project, ...state.future].slice(0, HISTORY_LIMIT),
      ...selectionForProject(project, state.activeSceneId, state.selectedId),
      error: null,
    };
  }),
  redo: () => set(state => {
    if (state.transactionBase || state.future.length === 0) return state;
    const project = state.future[0]!;
    return {
      project,
      past: [...state.past, state.project].slice(-HISTORY_LIMIT),
      future: state.future.slice(1),
      ...selectionForProject(project, state.activeSceneId, state.selectedId),
      error: null,
    };
  }),
  loadProject: project => set({
    project,
    activeSceneId: project.scenes[0]!.id,
    selectedId: null,
    selectedIds: [],
    past: [],
    future: [],
    transactionBase: null,
    error: null,
  }),
  clearError: () => set({ error: null }),
}));

useEditorStore.subscribe((state, previous) => {
  if (state.project !== previous.project) saveLocalProject(state.project);
});

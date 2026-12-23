import { describe, expect, it } from "vitest";
import { DEFAULT_SCENE_BACKGROUND, projectSchema } from "../schemas/project";
import { useEditorStore } from "./editorStore";

describe("editor scene navigation", () => {
  it("nudges all selected clip delays by whole-frame amounts", () => {
    const before = useEditorStore.getState();
    before.addObject("text");
    const first = useEditorStore.getState().selectedId!;
    useEditorStore.getState().addObject("shape");
    const second = useEditorStore.getState().selectedId!;
    useEditorStore.getState().toggleObjectSelection(first);

    useEditorStore.getState().nudgeSelectedClips(1 / 30);
    const scene = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!;
    expect(scene.objects.find(object => object.id === first)?.delay).toBeCloseTo(1 / 30);
    expect(scene.objects.find(object => object.id === second)?.delay).toBeCloseTo(1 / 30);
    useEditorStore.setState(before);
  });

  it("toggles multiple object selection and aligns objects with undo support", () => {
    const before = useEditorStore.getState();
    before.addObject("text");
    const first = useEditorStore.getState().selectedId!;
    useEditorStore.getState().addObject("shape");
    const second = useEditorStore.getState().selectedId!;

    useEditorStore.getState().toggleObjectSelection(first);
    expect(useEditorStore.getState().selectedIds).toEqual([second, first]);
    useEditorStore.getState().alignSelectedObjects("left");
    let objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    const firstLeft = objects.find(object => object.id === first)!.x;
    const secondLeft = objects.find(object => object.id === second)!.x;
    expect(firstLeft).toBe(secondLeft);

    useEditorStore.getState().undo();
    objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    expect(objects.find(object => object.id === first)!.x).not.toBe(objects.find(object => object.id === second)!.x);
    useEditorStore.setState(before);
  });

  it("moves selected objects through scene layers and supports undo", () => {
    const before = useEditorStore.getState();
    before.addObject("text");
    const first = useEditorStore.getState().selectedId!;
    useEditorStore.getState().addObject("shape");
    const second = useEditorStore.getState().selectedId!;

    useEditorStore.getState().moveObjectLayer(first, "front");
    let objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    expect(objects.at(-1)?.id).toBe(first);

    useEditorStore.getState().moveObjectLayer(first, "back");
    objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    expect(objects[0]?.id).toBe(first);

    useEditorStore.getState().moveObjectLayer(first, "up");
    objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    expect(objects[1]?.id).toBe(first);

    useEditorStore.getState().undo();
    objects = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects;
    expect(objects[0]?.id).toBe(first);
    expect(second).not.toBe(first);
    useEditorStore.setState(before);
  });

  it("copies, pastes and duplicates selected scene objects with fresh ids", () => {
    const before = useEditorStore.getState();
    before.addObject("text");
    const scene = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!;
    const source = scene.objects.at(-1)!;

    useEditorStore.getState().copyObject(source.id);
    expect(useEditorStore.getState().clipboard?.id).not.toBe(source.id);
    useEditorStore.getState().pasteObject();
    const pasted = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects.at(-1)!;
    expect(pasted.id).not.toBe(source.id);
    expect(pasted.x).toBe(source.x + 24);
    expect(pasted.y).toBe(source.y + 24);
    expect(useEditorStore.getState().selectedId).toBe(pasted.id);

    useEditorStore.getState().duplicateObject(pasted.id);
    const duplicated = useEditorStore.getState().project.scenes.find(item => item.id === useEditorStore.getState().activeSceneId)!.objects.at(-1)!;
    expect(duplicated.id).not.toBe(pasted.id);
    expect(duplicated.x).toBe(pasted.x + 24);
    expect(duplicated.y).toBe(pasted.y + 24);

    useEditorStore.setState(before);
  });

  it("adds a new scene without replacing existing scenes or objects", () => {
    const before = useEditorStore.getState();
    const originalScene = before.project.scenes[0]!;
    const originalObjectIds = originalScene.objects.map(object => object.id);

    before.addScene();

    const after = useEditorStore.getState();
    expect(after.project.scenes).toHaveLength(before.project.scenes.length + 1);
    expect(after.project.scenes.find(scene => scene.id === originalScene.id)?.objects.map(object => object.id)).toEqual(originalObjectIds);
    expect(after.activeSceneId).toBe(after.project.scenes.at(-1)?.id);

    after.setActiveScene(originalScene.id);
    expect(useEditorStore.getState().project.scenes.find(scene => scene.id === originalScene.id)?.objects.map(object => object.id)).toEqual(originalObjectIds);

    useEditorStore.setState(before);
  });

  it("groups a drag transaction into one undo and redo step", () => {
    const before = useEditorStore.getState();
    const scene = before.project.scenes.find(item => item.id === before.activeSceneId)!;
    const object = scene.objects[0]!;
    const nextX = object.x + 10;
    const nextY = object.y + 20;

    before.beginTransaction();
    useEditorStore.getState().updateObject(object.id, { x: nextX });
    useEditorStore.getState().updateObject(object.id, { y: nextY });
    useEditorStore.getState().endTransaction();

    const edited = useEditorStore.getState();
    expect(edited.past).toHaveLength(before.past.length + 1);
    expect(edited.project.scenes.find(item => item.id === scene.id)?.objects[0]).toMatchObject({ x: nextX, y: nextY });

    edited.undo();
    const undone = useEditorStore.getState();
    expect(undone.project.scenes.find(item => item.id === scene.id)?.objects[0]).toMatchObject({ x: object.x, y: object.y });
    expect(undone.future).toHaveLength(before.future.length + 1);

    undone.redo();
    expect(useEditorStore.getState().project.scenes.find(item => item.id === scene.id)?.objects[0]).toMatchObject({ x: nextX, y: nextY });
    useEditorStore.setState(before);
  });

  it("renames scenes, trims whitespace, rejects empty names and can undo", () => {
    const before = useEditorStore.getState();
    const sceneId = before.project.scenes[0]!.id;
    const originalName = before.project.scenes[0]!.name;

    before.renameScene(sceneId, "  Giriş sahnesi  ");
    const renamed = useEditorStore.getState();
    expect(renamed.project.scenes[0]!.name).toBe("Giriş sahnesi");
    expect(renamed.error).toBeNull();
    expect(renamed.past).toHaveLength(before.past.length + 1);

    useEditorStore.getState().renameScene(sceneId, "   ");
    expect(useEditorStore.getState().error).toBe("Sahne adı 1–40 karakter arasında olmalı.");
    expect(useEditorStore.getState().project.scenes[0]!.name).toBe("Giriş sahnesi");

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().project.scenes[0]!.name).toBe(originalName);
    useEditorStore.setState(before);
  });

  it("duplicates a scene with fresh object, row and chart data ids", () => {
    const before = useEditorStore.getState();
    before.addScene();
    useEditorStore.getState().addObject("table");
    useEditorStore.getState().addObject("chart");
    const sourceId = useEditorStore.getState().activeSceneId;
    const source = useEditorStore.getState().project.scenes.find(scene => scene.id === sourceId)!;
    const sceneCount = useEditorStore.getState().project.scenes.length;

    useEditorStore.getState().duplicateScene(sourceId);
    const after = useEditorStore.getState();
    expect(after.project.scenes).toHaveLength(sceneCount + 1);
    const sourceIndex = after.project.scenes.findIndex(scene => scene.id === sourceId);
    const copy = after.project.scenes[sourceIndex + 1]!;
    expect(copy.id).not.toBe(sourceId);
    expect(copy.name).toBe(`${source.name} kopyası`);
    expect(copy.objects).toHaveLength(source.objects.length);
    expect(after.activeSceneId).toBe(copy.id);
    expect(projectSchema.safeParse(after.project).success).toBe(true);

    const originalObjectIds = new Set(source.objects.map(object => object.id));
    for (const cloned of copy.objects) {
      expect(originalObjectIds.has(cloned.id)).toBe(false);
      const original = source.objects.find(object => object.type === cloned.type)!;
      if (cloned.type === "table" && original.type === "table") {
        const originalRowIds = new Set(original.rows.map(row => row.id));
        expect(cloned.rows.every(row => !originalRowIds.has(row.id))).toBe(true);
      }
      if (cloned.type === "chart" && original.type === "chart") {
        const originalDataIds = new Set(original.data.map(item => item.id));
        expect(cloned.data.every(item => !originalDataIds.has(item.id))).toBe(true);
      }
    }
    useEditorStore.setState(before);
  });

  it("removes scenes with neighbor activation, undo support and protects the last scene", () => {
    const before = useEditorStore.getState();
    before.addScene();
    const sceneA = useEditorStore.getState().activeSceneId;
    useEditorStore.getState().addScene();
    const sceneB = useEditorStore.getState().activeSceneId;
    const countWithTwoAdded = useEditorStore.getState().project.scenes.length;

    useEditorStore.getState().removeScene(sceneB);
    let state = useEditorStore.getState();
    expect(state.project.scenes).toHaveLength(countWithTwoAdded - 1);
    expect(state.project.scenes.some(scene => scene.id === sceneB)).toBe(false);
    expect(state.activeSceneId).toBe(sceneA);

    state.undo();
    state = useEditorStore.getState();
    expect(state.project.scenes.map(scene => scene.id)).toContain(sceneB);

    const single = before.project.scenes[0]!;
    useEditorStore.setState({ ...before, project: { ...before.project, scenes: [single] }, activeSceneId: single.id, past: [], future: [] });
    const singleState = useEditorStore.getState();
    singleState.removeScene(single.id);
    const afterRefusal = useEditorStore.getState();
    expect(afterRefusal.project.scenes).toHaveLength(1);
    expect(afterRefusal.error).toBe("Projede en az bir sahne kalmalıdır.");
    expect(afterRefusal.project).toBe(singleState.project);
    useEditorStore.setState(before);
  });

  it("reorders scenes without losing their objects or active scene", () => {
    const before = useEditorStore.getState();
    before.addScene();
    useEditorStore.getState().addObject("chart");
    const sceneWithObject = useEditorStore.getState().activeSceneId;
    useEditorStore.getState().addScene();
    const ids = useEditorStore.getState().project.scenes.map(scene => scene.id);
    const activeId = useEditorStore.getState().activeSceneId;
    const movedObjectIds = useEditorStore.getState().project.scenes.find(scene => scene.id === sceneWithObject)!.objects.map(object => object.id);
    expect(movedObjectIds).toHaveLength(1);

    useEditorStore.getState().moveSceneTo(activeId, 0);
    let state = useEditorStore.getState();
    expect(state.project.scenes.map(scene => scene.id)).toEqual([activeId, ...ids.filter(id => id !== activeId)]);
    expect(state.activeSceneId).toBe(activeId);

    useEditorStore.getState().moveSceneTo(sceneWithObject, 1);
    state = useEditorStore.getState();
    expect(state.project.scenes[0]!.id).toBe(activeId);
    expect(state.project.scenes[1]!.id).toBe(sceneWithObject);
    expect(state.project.scenes[1]!.objects.map(object => object.id)).toEqual(movedObjectIds);
    expect(state.activeSceneId).toBe(activeId);

    const snapshot = useEditorStore.getState().project;
    useEditorStore.getState().moveSceneTo(sceneWithObject, 99);
    expect(useEditorStore.getState().project).toBe(snapshot);

    state.undo();
    expect(useEditorStore.getState().project.scenes.map(scene => scene.id)).toEqual([activeId, ...ids.filter(id => id !== activeId)]);
    useEditorStore.setState(before);
  });

  it("updates scene background and transition with validation and undo support", () => {
    const before = useEditorStore.getState();
    const sceneId = before.project.scenes[0]!.id;

    before.updateScene(sceneId, {
      backgroundType: "solid",
      backgroundColor: "#0f172a",
      transition: { type: "fade", duration: 0.8 },
    });
    const updated = useEditorStore.getState();
    expect(updated.project.scenes[0]).toMatchObject({
      backgroundType: "solid",
      backgroundColor: "#0f172a",
      transition: { type: "fade", duration: 0.8 },
    });
    expect(updated.error).toBeNull();
    expect(updated.past).toHaveLength(before.past.length + 1);

    updated.updateScene(sceneId, { backgroundColor: "mavi" });
    expect(useEditorStore.getState().error).toBe("Arka plan rengi #RRGGBB biçiminde olmalı.");
    expect(useEditorStore.getState().project.scenes[0]!.backgroundColor).toBe("#0f172a");

    useEditorStore.getState().updateScene(sceneId, { transition: { type: "slide-left", duration: 5 } });
    expect(useEditorStore.getState().error).toBe("Geçiş süresi 0,2–2 saniye arasında olmalı.");
    expect(useEditorStore.getState().project.scenes[0]!.transition.type).toBe("fade");

    useEditorStore.getState().undo();
    const restored = useEditorStore.getState();
    expect(restored.project.scenes[0]!.backgroundType).toBe(DEFAULT_SCENE_BACKGROUND.type);
    expect(restored.project.scenes[0]!.transition.type).toBe("none");
    expect(restored.error).toBeNull();
    useEditorStore.setState(before);
  });

  it("copies scene appearance when duplicating and applies defaults to new scenes", () => {
    const before = useEditorStore.getState();
    const sceneId = before.project.scenes[0]!.id;
    before.updateScene(sceneId, {
      backgroundType: "solid",
      backgroundColor: "#223344",
      transition: { type: "slide-up", duration: 1.2 },
    });

    useEditorStore.getState().duplicateScene(sceneId);
    const duplicated = useEditorStore.getState();
    const copy = duplicated.project.scenes.find(scene => scene.id === duplicated.activeSceneId)!;
    expect(copy.backgroundType).toBe("solid");
    expect(copy.backgroundColor).toBe("#223344");
    expect(copy.transition).toEqual({ type: "slide-up", duration: 1.2 });

    useEditorStore.getState().addScene();
    const added = useEditorStore.getState();
    const freshScene = added.project.scenes.find(scene => scene.id === added.activeSceneId)!;
    expect(freshScene.backgroundType).toBe(DEFAULT_SCENE_BACKGROUND.type);
    expect(freshScene.backgroundColor).toBe(DEFAULT_SCENE_BACKGROUND.color);
    expect(freshScene.backgroundEndColor).toBe(DEFAULT_SCENE_BACKGROUND.endColor);
    expect(freshScene.backgroundAngle).toBe(DEFAULT_SCENE_BACKGROUND.angle);
    expect(freshScene.transition).toEqual({ type: "none", duration: 0.6 });
    useEditorStore.setState(before);
  });

  it("adds and edits a text box as its own object type with validation and undo support", () => {
    const before = useEditorStore.getState();
    before.addObject("text-box");
    const added = useEditorStore.getState();
    const textBoxId = added.selectedId!;
    const findObject = () => {
      const state = useEditorStore.getState();
      return state.project.scenes.find(scene => scene.id === state.activeSceneId)!.objects.find(object => object.id === textBoxId);
    };
    expect(findObject()).toMatchObject({
      type: "text-box",
      animationId: "shape-box-open",
      text: "Metin kutusu",
      textAnimationId: "text-words-slide",
      textDuration: 1.2,
      x: 220,
      y: 260,
      width: 840,
      height: 180,
    });

    added.updateObject(textBoxId, {
      text: "Merhaba",
      textColor: "#101820",
      textFontSize: 44,
      textAlign: "left",
      textAnimationId: "text-words",
      textDuration: 1.5,
      width: 480,
      height: 150,
      backgroundMode: "gradient",
      color: "#315efb",
      gradientEndColor: "#d95cff",
      gradientAngle: 45,
      colorTransitionEnabled: true,
      colorTransitionEnd: "#ff8a55",
      colorTransitionDuration: 1.5,
      borderRadius: 26,
    });
    const updated = useEditorStore.getState();
    expect(findObject()).toMatchObject({
      type: "text-box",
      text: "Merhaba",
      textColor: "#101820",
      textFontSize: 44,
      textAlign: "left",
      textAnimationId: "text-words",
      textDuration: 1.5,
      backgroundMode: "gradient",
      color: "#315efb",
      gradientEndColor: "#d95cff",
      gradientAngle: 45,
      colorTransitionEnabled: true,
      colorTransitionEnd: "#ff8a55",
      colorTransitionDuration: 1.5,
    });
    expect(updated.error).toBeNull();

    updated.updateObject(textBoxId, { textDuration: 0.1 });
    expect(useEditorStore.getState().error).toBe("Metin animasyonu süresi 0,2–30 saniye arasında olmalı.");
    expect(findObject()).toMatchObject({ textDuration: 1.5 });

    useEditorStore.getState().updateObject(textBoxId, { text: "a".repeat(301) });
    expect(useEditorStore.getState().error).toBe("Metin kutusu içeriği en fazla 300 karakter olabilir.");
    expect(findObject()).toMatchObject({ text: "Merhaba" });

    useEditorStore.getState().updateObject(textBoxId, { textFontSize: 200 });
    expect(useEditorStore.getState().error).toBe("Metin boyutunu izin verilen aralıkta seçin.");
    expect(findObject()).toMatchObject({ textFontSize: 44 });

    useEditorStore.getState().undo();
    const restored = findObject();
    expect(restored).toMatchObject({ type: "text-box", text: "Metin kutusu", textDuration: 1.2, width: 840, height: 180 });
    expect(useEditorStore.getState().error).toBeNull();
    useEditorStore.setState(before);
  });

  it("adds shapes without text box fields", () => {
    const before = useEditorStore.getState();
    before.addObject("shape");
    const state = useEditorStore.getState();
    const shape = state.project.scenes.find(scene => scene.id === state.activeSceneId)!.objects.find(object => object.id === state.selectedId);
    expect(shape).toMatchObject({ type: "shape", shapeKind: "star", fillMode: "filled", animationId: "shape-fade-scale" });
    expect(shape && "text" in shape).toBe(false);
    useEditorStore.setState(before);
  });
});

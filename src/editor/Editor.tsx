import { Player, type PlayerRef } from "@remotion/player";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { listAnimations } from "../animations/registry";
import { getObjectAnimationDuration, getObjectClipDuration } from "../animations/timing";
import { DEFAULT_SCENE_BACKGROUND, type ChartObject, type Scene, type SceneObject, type SceneTransitionType, type ShapeObject, type TextObject, type NumberObject, type TableObject, type TextBoxObject, type ImageObject, type AudioObject } from "../schemas/project";
import { isWordCarouselAnimation } from "../content/text/reveal";
import { getTextBoxTextLayout } from "../content/textBox/layout";
import { useEditorStore } from "../store/editorStore";
import { SceneComposition } from "../renderer/SceneComposition";
import { TransitionPreviewComposition, getTransitionPreviewDuration } from "../renderer/TransitionPreviewComposition";
import { getSceneBackgroundStyle } from "../renderer/sceneBackground";
import { sceneTransitionLabels } from "../renderer/sceneTransition";
import { downloadProject, readProjectFile } from "../project/projectRepository";
import { fitSingleLineSize, fitTextSize } from "../utils/layout";
import { frameFromClientX, updateClipTiming, type ClipEdge } from "../timeline/clipMath";
import { moveObjectRect, resizeObjectRect, type ResizeHandle } from "./canvasGeometry";
import { exportProjectVideo, exportStillFrame } from "../project/exportVideo";
import { addColumnWidths, getColumnAlignments, getColumnWidths, removeColumnWidths, resizeColumnWidths, type ColumnAlignment } from "../content/table/layout";
import { getShapeLabel, isStrokeShape, shapeKindCatalog, type ShapeKind } from "../content/shape/catalog";

const iconMap = { text: "T", number: "01", chart: "▥", table: "▦", shape: "◇", "text-box": "▭", image: "▧", audio: "♪" };
const chartTypeLabels: Record<ChartObject["chartType"], string> = {
  column: "Sütun grafiği",
  line: "Çizgi grafiği",
  area: "Alan grafiği",
  "horizontal-bar": "Yatay çubuk grafiği",
  pie: "Pasta grafiği",
};
const chartColorLabels: Record<ChartObject["chartType"], string> = {
  column: "Sütun rengi",
  line: "Çizgi rengi",
  area: "Alan rengi",
  "horizontal-bar": "Çubuk rengi",
  pie: "Pasta rengi",
};
const chartDefaultAnimations: Record<ChartObject["chartType"], string> = {
  column: "chart-rise-sequence",
  line: "chart-line-draw",
  area: "chart-area-grow",
  "horizontal-bar": "chart-hbar-sequence",
  pie: "chart-pie-sweep",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function ColumnWidthInput({ value, max, label, onCommit }: { value: number; max: number; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    const parsed = Number(draft);
    if (draft.trim() !== "" && Number.isFinite(parsed)) onCommit(parsed);
    setDraft(String(value));
  };
  return <input
    aria-label={label}
    type="number"
    min="10"
    max={max}
    value={draft}
    onChange={event => setDraft(event.target.value)}
    onBlur={commit}
    onKeyDown={event => {
      if (event.key === "Enter") event.currentTarget.blur();
      if (event.key === "Escape") { setDraft(String(value)); event.currentTarget.blur(); }
    }}
  />;
}

function DraftNumberInput({ value, min, max, step, disabled, label, onCommit }: { value: number; min: number; max: number; step: number; disabled?: boolean; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const skipCommitRef = useRef(false);
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    if (skipCommitRef.current) {
      skipCommitRef.current = false;
      setDraft(String(value));
      return;
    }
    const parsed = Number(draft);
    if (draft.trim() !== "" && Number.isFinite(parsed)) onCommit(parsed);
    setDraft(String(value));
  };
  return <input
    aria-label={label}
    type="number"
    min={min}
    max={max}
    step={step}
    disabled={disabled}
    value={draft}
    onChange={event => setDraft(event.target.value)}
    onBlur={commit}
    onKeyDown={event => {
      if (event.key === "Enter") event.currentTarget.blur();
      if (event.key === "Escape") { skipCommitRef.current = true; event.currentTarget.blur(); }
    }}
  />;
}

function LiveNumberInput({ value, min, max, step = 1, label, onCommit }: { value: number; min: number; max: number; step?: number; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const skipCommitRef = useRef(false);
  useEffect(() => { setDraft(String(value)); }, [value]);
  return <input
    aria-label={label}
    type="number"
    min={min}
    max={max}
    step={step}
    value={draft}
    onChange={event => {
      const next = event.target.value;
      setDraft(next);
      const parsed = Number(next);
      if (next.trim() !== "" && Number.isFinite(parsed) && parsed >= min && parsed <= max) onCommit(parsed);
    }}
    onBlur={() => {
      if (skipCommitRef.current) {
        skipCommitRef.current = false;
        setDraft(String(value));
        return;
      }
      const parsed = Number(draft);
      if (draft.trim() === "" || !Number.isFinite(parsed)) {
        setDraft(String(value));
      } else if (parsed < min || parsed > max) {
        onCommit(parsed);
        setDraft(String(value));
      }
    }}
    onKeyDown={event => {
      if (event.key === "Enter") event.currentTarget.blur();
      if (event.key === "Escape") { skipCommitRef.current = true; event.currentTarget.blur(); }
    }}
  />;
}

function PropertiesPanel({ object }: { object: SceneObject }) {
  const update = useEditorStore(state => state.updateObject);
  const remove = useEditorStore(state => state.removeObject);
  const duplicate = useEditorStore(state => state.duplicateObject);
  const moveObjectLayer = useEditorStore(state => state.moveObjectLayer);
  const error = useEditorStore(state => state.error);
  const animations = object.type === "text-box"
    ? listAnimations("shape")
    : object.type === "audio"
      ? []
      : listAnimations(object.type, object.type === "chart" ? object.chartType : undefined);
  const textBox = object.type === "text-box" ? object : null;
  const common = <>
    <Field label={textBox ? "Kutu animasyonu" : "Animasyon"}>
      <select value={object.animationId} onChange={event => update(object.id, { animationId: event.target.value })}>
        {animations.map(animation => <option key={animation.id} value={animation.id}>{animation.name}</option>)}
      </select>
    </Field>
    {textBox && <>
      <Field label="Metin animasyonu">
        <select value={textBox.textAnimationId} onChange={event => update(object.id, { textAnimationId: event.target.value })}>
          {listAnimations("text").map(animation => <option key={animation.id} value={animation.id}>{animation.name}</option>)}
        </select>
      </Field>
      <Field label="Metin animasyonu süresi (sn)">
        <input type="number" min="0.2" max="30" step="0.1" value={textBox.textDuration} onChange={event => update(object.id, { textDuration: Number(event.target.value) })} />
      </Field>
      <div className="field-hint">Kutu önce kendi animasyonuyla boş hâliyle belirir. Kutu animasyonu bitince metin, seçilen animasyonla kutunun içinde gelir.</div>
    </>}
    <Field label="Animasyon başlamadan önce">
      <select value={object.preAnimationVisibility} onChange={event => update(object.id, { preAnimationVisibility: event.target.value })}>
        <option value="hidden">Gecikme süresince gizle</option>
        <option value="visible">Başlangıç karesini göster</option>
      </select>
    </Field>
    <Field label="Easing">
      <select value={object.easingType} onChange={event => update(object.id, { easingType: event.target.value })}>
        <option value="linear">Doğrusal</option>
        <option value="ease-in">Yavaş başlayıp hızlanma</option>
        <option value="ease-out">Hızlı başlayıp yavaşlama</option>
        <option value="ease-in-out">Yumuşak başlangıç ve bitiş</option>
      </select>
    </Field>
    <div className="field-row">
      <Field label={textBox ? "Kutu animasyonu süresi (sn)" : "Süre (sn)"}><input type="number" min="0.2" max="30" step="0.1" value={object.duration} onChange={event => update(object.id, { duration: Number(event.target.value) })} /></Field>
      <Field label="Gecikme (sn)"><input type="number" min="0" max="30" step="0.1" value={object.delay} onChange={event => update(object.id, { delay: Number(event.target.value) })} /></Field>
    </div>
    <Field label="Animasyon sonrası sahnede kalma (sn)">
      <input type="number" min="0" max="30" step="0.1" value={object.holdDuration} onChange={event => update(object.id, { holdDuration: Number(event.target.value) })} />
    </Field>
    <Field label="Animasyon bitince">
      <select value={object.endBehavior} onChange={event => update(object.id, { endBehavior: event.target.value })}>
        <option value="hold">Sahnede kalsın</option>
        <option value="hide">Sahneden kaybolsun</option>
        <option value="exit">Çıkış animasyonu oynasın</option>
      </select>
    </Field>
    {object.endBehavior === "exit" && <>
      <Field label="Çıkış animasyonu">
        <select value={object.exitAnimationId} onChange={event => update(object.id, { exitAnimationId: event.target.value })}>
          <option value="none">Çıkış yapma</option>
          <option value="fade">Yumuşak kaybolma</option>
          <option value="slow-fade-out">Slow Fade Out</option>
          <option value="slide-left">Sola kayarak çıkış</option>
          <option value="slide-right">Sağa kayarak çıkış</option>
          <option value="slide-up">Yukarı kayarak çıkış</option>
          <option value="slide-down">Aşağı kayarak çıkış</option>
          <option value="scale">Küçülerek çıkış</option>
        </select>
      </Field>
      <div className="field-row">
        <Field label="Çıkış gecikmesi (sn)">
          <input type="number" min="0" max="30" step="0.1" value={object.exitDelay} onChange={event => update(object.id, { exitDelay: Number(event.target.value) })} />
        </Field>
        <Field label="Çıkış süresi (sn)">
          <input type="number" min="0.2" max="30" step="0.1" value={object.exitDuration} onChange={event => update(object.id, { exitDuration: Number(event.target.value) })} />
        </Field>
      </div>
    </>}
    <Field label="Katman sırası">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
        <button type="button" className="icon-button" title="Bir katman öne" aria-label="Bir katman öne" onClick={() => moveObjectLayer(object.id, "up")}>↑</button>
        <button type="button" className="icon-button" title="Bir katman arkaya" aria-label="Bir katman arkaya" onClick={() => moveObjectLayer(object.id, "down")}>↓</button>
        <button type="button" className="icon-button" title="En öne getir" aria-label="En öne getir" onClick={() => moveObjectLayer(object.id, "front")}>⇈</button>
        <button type="button" className="icon-button" title="En arkaya gönder" aria-label="En arkaya gönder" onClick={() => moveObjectLayer(object.id, "back")}>⇊</button>
      </div>
    </Field>
  </>;

  return <>
    <div className="panel-heading"><div><div className="eyebrow">ÖZELLİKLER</div><h2>{object.type === "text" ? "Metin" : object.type === "number" ? "Sayı" : object.type === "chart" ? chartTypeLabels[object.chartType] : object.type === "shape" ? getShapeLabel(object.shapeKind) : object.type === "text-box" ? "Metin kutusu" : object.type === "image" ? "Görsel" : object.type === "audio" ? "Ses" : "Tablo"}</h2></div><div style={{ display: "flex", gap: 6 }}><button className="icon-button" title="Nesneyi kopyala (Ctrl+D)" aria-label="Nesneyi kopyala" onClick={() => duplicate(object.id)}>⧉</button><button className="icon-button danger" title="Nesneyi sil" aria-label="Nesneyi sil" onClick={() => remove(object.id)}>×</button></div></div>
    <div className="inspector-scroll">
      {object.type === "text" && <TextFields object={object} update={update} />}
      {object.type === "number" && <NumberFields object={object} update={update} />}
      {object.type === "chart" && <ChartFields object={object} update={update} />}
      {object.type === "table" && <TableFields object={object} update={update} />}
      {object.type === "shape" && <ShapeFields object={object} update={update} />}
      {object.type === "text-box" && <TextBoxFields object={object} update={update} />}
      {object.type === "image" && <ImageFields object={object} update={update} />}
      {object.type === "audio" && <AudioFields object={object} update={update} />}
      <div className="section-rule" />
      <div className="section-label">HAREKET VE ZAMANLAMA</div>
      {common}
      {error && <div className="inline-error">{error}</div>}
      <div className="section-rule" />
      <div className="section-label">KONUM</div>
      <div className="field-row">
        <Field label="X"><input type="number" value={Math.round(object.x)} onChange={event => update(object.id, { x: Number(event.target.value) })} /></Field>
        <Field label="Y"><input type="number" value={Math.round(object.y)} onChange={event => update(object.id, { y: Number(event.target.value) })} /></Field>
      </div>
      <div className="field-row">
        <Field label="Genişlik"><input type="number" min={object.type === "number" ? 100 : object.type === "chart" || object.type === "table" ? 260 : 40} max="1280" value={Math.round(object.width)} onChange={event => update(object.id, { width: Number(event.target.value) })} /></Field>
        <Field label="Yükseklik"><input type="number" min={object.type === "chart" ? 220 : object.type === "table" ? 140 : 32} max="720" value={Math.round(object.height)} onChange={event => update(object.id, { height: Number(event.target.value) })} /></Field>
      </div>
    </div>
  </>;
}

function ScenePanel({
  scene,
  sceneIndex,
  previousScene,
  onPreviewTransition,
}: {
  scene: Scene;
  sceneIndex: number;
  previousScene: Scene | null;
  onPreviewTransition: () => void;
}) {
  const updateScene = useEditorStore(state => state.updateScene);
  const error = useEditorStore(state => state.error);
  const transition = scene.transition;
  const isFirstScene = sceneIndex === 0;
  const canPreview = Boolean(previousScene) && transition.type !== "none";
  const transitionHint = transition.type === "fade"
    ? "Bu sahne önceki sahnenin son karesi üzerine yumuşakça belirir."
    : transition.type === "slide-left"
      ? "Bu sahne sağdan sola kayarak önceki sahnenin üzerine gelir."
      : "Bu sahne alttan yukarı kayarak önceki sahnenin üzerine gelir.";
  return <>
    <div className="panel-heading">
      <div>
        <div className="eyebrow">SAHNE AYARLARI</div>
        <h2>{scene.name}</h2>
      </div>
    </div>
    <div className="inspector-scroll">
      <div className="section-label">ARKA PLAN</div>
      <div className="scene-background-preview" style={getSceneBackgroundStyle(scene)} aria-hidden="true" />
      <Field label="Arka plan türü">
        <select value={scene.backgroundType} onChange={event => updateScene(scene.id, { backgroundType: event.target.value })}>
          <option value="solid">Düz renk</option>
          <option value="gradient">Gradyan</option>
        </select>
      </Field>
      <div className="field-row">
        <Field label={scene.backgroundType === "gradient" ? "Başlangıç rengi" : "Arka plan rengi"}>
          <input type="color" value={scene.backgroundColor} onChange={event => updateScene(scene.id, { backgroundColor: event.target.value })} />
        </Field>
        {scene.backgroundType === "gradient" && <Field label="Bitiş rengi">
          <input type="color" value={scene.backgroundEndColor} onChange={event => updateScene(scene.id, { backgroundEndColor: event.target.value })} />
        </Field>}
      </div>
      {scene.backgroundType === "gradient" && <>
        <Field label="Gradyan açısı (0–360°)">
          <DraftNumberInput label="Gradyan açısı" value={scene.backgroundAngle} min={0} max={360} step={5} onCommit={value => updateScene(scene.id, { backgroundAngle: value })} />
        </Field>
        <div className="field-hint">0° yukarı, 90° sağa, 180° aşağı yönünde renk geçişi oluşturur.</div>
      </>}
      <div className="scene-panel-actions">
        <button type="button" className="text-button" onClick={() => updateScene(scene.id, {
          backgroundType: DEFAULT_SCENE_BACKGROUND.type,
          backgroundColor: DEFAULT_SCENE_BACKGROUND.color,
          backgroundEndColor: DEFAULT_SCENE_BACKGROUND.endColor,
          backgroundAngle: DEFAULT_SCENE_BACKGROUND.angle,
        })}>Arka planı varsayılana dön</button>
      </div>
      <div className="section-rule" />
      <div className="section-label">SAHNE GEÇİŞİ</div>
      <Field label="Giriş geçişi">
        <select value={transition.type} onChange={event => updateScene(scene.id, { transition: { ...transition, type: event.target.value as SceneTransitionType } })}>
          {(Object.keys(sceneTransitionLabels) as SceneTransitionType[]).map(type => <option key={type} value={type}>{sceneTransitionLabels[type]}</option>)}
        </select>
      </Field>
      <Field label="Geçiş süresi (sn)">
        <DraftNumberInput label="Geçiş süresi" value={transition.duration} min={0.2} max={2} step={0.1} disabled={transition.type === "none"} onCommit={value => updateScene(scene.id, { transition: { ...transition, duration: value } })} />
      </Field>
      {isFirstScene
        ? <div className="field-hint">Bu sahne ilk sırada olduğu için giriş geçişi uygulanmaz. Başka bir sahnenin arkasına taşındığında seçili geçiş kullanılır.</div>
        : transition.type === "none"
          ? <div className="field-hint">Geçiş yok seçiliyken bu sahne önceki sahnenin bitiminden hemen sonra kesme ile başlar.</div>
          : <div className="field-hint">{transitionHint} Geçiş bu sahnenin ilk {transition.duration.toLocaleString("tr-TR")} saniyesinde oynar; önceki sahne bu süre boyunca sabit kalır. MP4 çıktısı da aynıdır.</div>}
      <button type="button" className="preview-transition-button" disabled={!canPreview} title={!previousScene ? "Bu sahnenin öncesinde başka bir sahne yok" : transition.type === "none" ? "Önizleme için bir geçiş türü seçin" : "Geçişi istediğiniz zaman oynatın"} onClick={onPreviewTransition}>▶ Geçişi önizle</button>
      {error && <div className="inline-error scene-inline-error">{error}</div>}
    </div>
  </>;
}

function TextFields({ object, update }: { object: TextObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const fittedSize = fitTextSize(object.content, object.fontSize, object.width, object.height);
  return <>
    <Field label="İçerik"><textarea rows={3} value={object.content} onChange={event => update(object.id, { content: event.target.value })} /></Field>
    <div className="field-row">
      <Field label="Yazı boyutu"><input type="number" min="12" max="160" value={object.fontSize} onChange={event => update(object.id, { fontSize: Number(event.target.value) })} /></Field>
      <Field label="Kalınlık"><select value={object.fontWeight} onChange={event => update(object.id, { fontWeight: Number(event.target.value) })}><option value="400">Normal</option><option value="600">Yarı kalın</option><option value="700">Kalın</option><option value="800">Ekstra kalın</option></select></Field>
    </div>
    <div className="field-row">
      <Field label="Renk"><input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} /></Field>
      <Field label="Hizalama"><select value={object.align} onChange={event => update(object.id, { align: event.target.value })}><option value="left">Sola</option><option value="center">Ortala</option><option value="right">Sağa</option></select></Field>
    </div>
    <Field label="Yazı tipi"><select value={object.fontFamily} onChange={event => update(object.id, { fontFamily: event.target.value })}><option value="Inter, Arial, sans-serif">Inter</option><option value="Georgia, serif">Georgia</option><option value="monospace">Monospace</option></select></Field>
    {fittedSize < object.fontSize && <div className="fit-warning">Metnin sahne alanına sığması için yazı boyutu yaklaşık {fittedSize} px’e küçültülecek.</div>}
  </>;
}

function NumberFields({ object, update }: { object: NumberObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const longestValue = Math.max(
    new Intl.NumberFormat("tr-TR", { maximumFractionDigits: object.decimals, useGrouping: object.thousandsSeparator }).format(object.from).length,
    new Intl.NumberFormat("tr-TR", { maximumFractionDigits: object.decimals, useGrouping: object.thousandsSeparator }).format(object.to).length,
  ) + object.suffix.length;
  const fittedSize = fitSingleLineSize(object.fontSize, object.width, longestValue);
  return <>
    <div className="field-row">
      <Field label="Başlangıç"><input type="number" value={object.from} onChange={event => update(object.id, { from: Number(event.target.value) })} /></Field>
      <Field label="Hedef"><input type="number" value={object.to} onChange={event => update(object.id, { to: Number(event.target.value) })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Ondalık"><input type="number" min="0" max="6" value={object.decimals} onChange={event => update(object.id, { decimals: Number(event.target.value) })} /></Field>
      <Field label="Sonek"><input value={object.suffix} placeholder="% / ₺" onChange={event => update(object.id, { suffix: event.target.value })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Yazı boyutu"><input type="number" min="14" max="180" value={object.fontSize} onChange={event => update(object.id, { fontSize: Number(event.target.value) })} /></Field>
      <Field label="Renk"><input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} /></Field>
    </div>
    <Field label="Yazı tipi"><select value={object.fontFamily} onChange={event => update(object.id, { fontFamily: event.target.value })}><option value="Inter, Arial, sans-serif">Inter</option><option value="Georgia, serif">Georgia</option><option value="monospace">Monospace</option></select></Field>
    <label className="check-field"><input type="checkbox" checked={object.thousandsSeparator} onChange={event => update(object.id, { thousandsSeparator: event.target.checked })} /> Binlik ayırıcı kullan</label>
    {fittedSize < object.fontSize && <div className="fit-warning">Sayı alanına sığması için yazı boyutu yaklaşık {Math.max(14, fittedSize)} px’e küçültülecek.</div>}
  </>;
}

function ChartFields({ object, update }: { object: ChartObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const changeData = (index: number, patch: Partial<ChartObject["data"][number]>) => {
    update(object.id, { data: object.data.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item) });
  };
  const isPie = object.chartType === "pie";
  return <>
    <Field label="Grafik türü">
      <select value={object.chartType} onChange={event => {
        const chartType = event.target.value as ChartObject["chartType"];
        update(object.id, { chartType, animationId: chartDefaultAnimations[chartType] });
      }}>
        <option value="column">Sütun</option>
        <option value="line">Çizgi</option>
        <option value="area">Alan</option>
        <option value="horizontal-bar">Yatay çubuk</option>
        <option value="pie">Pasta</option>
      </select>
    </Field>
    <Field label="Grafik başlığı"><input value={object.title} onChange={event => update(object.id, { title: event.target.value })} /></Field>
    <div className="field-row">
      <Field label="Başlık animasyonu">
        <select value={object.titleAnimationId} onChange={event => update(object.id, { titleAnimationId: event.target.value })}>
          <option value="none">Animasyon yok</option>
          <option value="fade">Yumuşak belirme</option>
          <option value="slide-left">Soldan gelsin</option>
          <option value="slide-right">Sağdan gelsin</option>
          <option value="slide-up">Yukarıdan gelsin</option>
          <option value="slide-down">Aşağıdan gelsin</option>
          <option value="scale">Büyüyerek belirsin</option>
        </select>
      </Field>
      <Field label="Yan ölçek animasyonu">
        <select value={object.axisAnimationId} onChange={event => update(object.id, { axisAnimationId: event.target.value })}>
          <option value="none">Animasyon yok</option>
          <option value="fade">Yumuşak belirme</option>
          <option value="sequence">Değerler sırayla</option>
          <option value="slide-up">Yukarıdan gelsin</option>
          <option value="slide-down">Aşağıdan gelsin</option>
          <option value="draw">Çizilerek gelsin</option>
        </select>
      </Field>
    </div>
    <Field label="Alt kategori/etiket animasyonu">
      <select value={object.captionAnimationId} onChange={event => update(object.id, { captionAnimationId: event.target.value })}>
        <option value="none">Animasyon yok</option>
        <option value="fade">Yumuşak belirme</option>
        <option value="sequence">Etiketler sırayla</option>
        <option value="slide-left">Soldan gelsin</option>
        <option value="slide-right">Sağdan gelsin</option>
        <option value="scale">Büyüyerek belirsin</option>
      </select>
    </Field>
    <Field label={chartColorLabels[object.chartType]}><input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} /></Field>
    {isPie
      ? <div className="field-hint">Pasta grafiği her değeri dilim büyüklüğü olarak kullanır; tüm değerler sıfırdan büyük olmalıdır. Eksen ayarları bu türde kullanılmaz.</div>
      : <>
        <label className="check-field"><input type="checkbox" checked={object.autoScale} onChange={event => update(object.id, { autoScale: event.target.checked })} /> Otomatik ölçekle</label>
        {!object.autoScale && <div className="field-row">
          <Field label="Minimum"><input type="number" value={object.minValue} onChange={event => update(object.id, { minValue: Number(event.target.value) })} /></Field>
          <Field label="Maksimum"><input type="number" value={object.maxValue} onChange={event => update(object.id, { maxValue: Number(event.target.value) })} /></Field>
        </div>}
      </>}
    <div className="data-heading"><span>VERİLER ({object.data.length}/12)</span><button className="text-button" disabled={object.data.length >= 12} onClick={() => update(object.id, { data: [...object.data, { id: crypto.randomUUID(), label: `Veri ${object.data.length + 1}`, value: 40 }] })}>+ Ekle</button></div>
    <div className="chart-data-list">{object.data.map((item, index) => <div className="chart-data-row" key={item.id}>
      <input aria-label="Kategori adı" value={item.label} onChange={event => changeData(index, { label: event.target.value })} />
      <input aria-label="Değer" type="number" value={item.value} onChange={event => changeData(index, { value: Number(event.target.value) })} />
      <button className="remove-data" aria-label={`${item.label} verisini sil`} disabled={object.data.length <= 2} onClick={() => update(object.id, { data: object.data.filter(data => data.id !== item.id) })}>×</button>
    </div>)}</div>
  </>;
}

function TableFields({ object, update }: { object: TableObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const changeHeader = (index: number, value: string) => {
    update(object.id, { headers: object.headers.map((header, itemIndex) => itemIndex === index ? value : header) });
  };
  const changeCell = (rowIndex: number, cellIndex: number, value: string) => {
    update(object.id, {
      rows: object.rows.map((row, index) => index === rowIndex
        ? { ...row, cells: row.cells.map((cell, currentCell) => currentCell === cellIndex ? value : cell) }
        : row),
    });
  };
  const columnCount = object.headers.length;
  const widths = getColumnWidths(object.columnWidths, columnCount);
  const alignments = getColumnAlignments(object.columnAlignments, columnCount);
  const maxColumnWidth = 100 - 10 * (columnCount - 1);
  const changeAlignment = (index: number, value: ColumnAlignment) => {
    const next = [...alignments];
    next[index] = value;
    update(object.id, { columnAlignments: next });
  };
  const changeWidth = (index: number, value: number) => {
    if (!Number.isFinite(value)) return;
    update(object.id, { columnWidths: resizeColumnWidths(object.columnWidths, columnCount, index, value) });
  };
  const addColumn = () => update(object.id, {
    headers: [...object.headers, `Sütun ${columnCount + 1}`],
    rows: object.rows.map(row => ({ ...row, cells: [...row.cells, ""] })),
    columnWidths: addColumnWidths(object.columnWidths, columnCount),
    columnAlignments: [...alignments, "left"],
  });
  const removeColumn = (columnIndex: number) => update(object.id, {
    headers: object.headers.filter((_, index) => index !== columnIndex),
    rows: object.rows.map(row => ({ ...row, cells: row.cells.filter((_, index) => index !== columnIndex) })),
    columnWidths: removeColumnWidths(object.columnWidths, columnCount, columnIndex),
    columnAlignments: alignments.filter((_, index) => index !== columnIndex),
  });
  const addRow = () => update(object.id, {
    rows: [...object.rows, { id: crypto.randomUUID(), cells: object.headers.map(() => "") }],
  });

  return <>
    <Field label="Tablo başlığı"><input value={object.title} onChange={event => update(object.id, { title: event.target.value })} /></Field>
    <div className="field-row">
      <Field label="Tablo başlığı animasyonu">
        <select value={object.titleAnimationId} onChange={event => update(object.id, { titleAnimationId: event.target.value })}>
          <option value="none">Animasyon yok</option>
          <option value="fade">Yumuşak belirme</option>
          <option value="slide-left">Soldan gelsin</option>
          <option value="slide-right">Sağdan gelsin</option>
          <option value="slide-up">Yukarıdan gelsin</option>
          <option value="slide-down">Aşağıdan gelsin</option>
          <option value="scale">Büyüyerek belirsin</option>
        </select>
      </Field>
      <Field label="Sütun başlıkları animasyonu">
        <select value={object.headerAnimationId} onChange={event => update(object.id, { headerAnimationId: event.target.value })}>
          <option value="none">Animasyon yok</option>
          <option value="fade">Yumuşak belirme</option>
          <option value="sequence">Sütunlar sırayla</option>
          <option value="slide-left">Soldan gelsin</option>
          <option value="slide-right">Sağdan gelsin</option>
          <option value="slide-up">Yukarıdan gelsin</option>
          <option value="slide-down">Aşağıdan gelsin</option>
          <option value="scale">Büyüyerek belirsin</option>
        </select>
      </Field>
    </div>
    <div className="field-row">
      <Field label="Başlık rengi"><input type="color" value={object.headerColor} onChange={event => update(object.id, { headerColor: event.target.value })} /></Field>
      <Field label="Metin rengi"><input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Arka plan"><input type="color" value={object.backgroundColor} onChange={event => update(object.id, { backgroundColor: event.target.value })} /></Field>
      <Field label="Yazı boyutu"><input type="number" min="10" max="48" value={object.fontSize} onChange={event => update(object.id, { fontSize: Number(event.target.value) })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Hücre rengi"><input type="color" value={object.cellBackgroundColor} onChange={event => update(object.id, { cellBackgroundColor: event.target.value })} /></Field>
      <Field label="Zebra satır rengi"><input type="color" value={object.zebraBackgroundColor} onChange={event => update(object.id, { zebraBackgroundColor: event.target.value })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Kenarlık tipi">
        <select value={object.borderStyle} onChange={event => update(object.id, { borderStyle: event.target.value })}>
          <option value="none">Yok</option>
          <option value="solid">Düz</option>
          <option value="dashed">Kesikli</option>
          <option value="dotted">Noktalı</option>
          <option value="double">Çift</option>
        </select>
      </Field>
      <Field label="Kenarlık kalınlığı">
        <LiveNumberInput label="Tablo kenarlık kalınlığı" value={object.borderWidth} min={0} max={8} onCommit={value => update(object.id, { borderWidth: value })} />
      </Field>
    </div>
    {object.borderStyle !== "none" && <Field label="Kenarlık rengi"><input type="color" value={object.borderColor} onChange={event => update(object.id, { borderColor: event.target.value })} /></Field>}
    <label className="check-field"><input type="checkbox" checked={object.striped} onChange={event => update(object.id, { striped: event.target.checked })} /> Satırlarda zebra deseni kullan</label>
    <div className="data-heading"><span>SÜTUNLAR ({object.headers.length}/8)</span><button className="text-button" disabled={object.headers.length >= 8} onClick={addColumn}>+ Sütun</button></div>
    <div className="table-row-editors">{object.headers.map((header, index) => <div className="table-row-editor" key={`column-${index}`}>
      <div className="table-row-heading"><b>Sütun {index + 1}</b><button className="remove-data" aria-label={`${header || `Sütun ${index + 1}`} sütununu sil`} disabled={object.headers.length <= 2} onClick={() => removeColumn(index)}>×</button></div>
      <Field label="Başlık"><input aria-label={`Sütun ${index + 1} başlığı`} value={header} onChange={event => changeHeader(index, event.target.value)} /></Field>
      <div className="field-row">
        <Field label="Hizalama"><select aria-label={`Sütun ${index + 1} hizalaması`} value={alignments[index]} onChange={event => changeAlignment(index, event.target.value as ColumnAlignment)}><option value="left">Sola</option><option value="center">Ortala</option><option value="right">Sağa</option></select></Field>
        <Field label="Genişlik (%)"><ColumnWidthInput label={`Sütun ${index + 1} genişliği`} value={Math.round(widths[index]!)} max={maxColumnWidth} onCommit={value => changeWidth(index, value)} /></Field>
      </div>
    </div>)}</div>
    <div className="data-heading"><span>SATIRLAR ({object.rows.length}/12)</span><button className="text-button" disabled={object.rows.length >= 12} onClick={addRow}>+ Satır</button></div>
    <div className="table-row-editors">{object.rows.map((row, rowIndex) => <div className="table-row-editor" key={row.id}>
      <div className="table-row-heading"><b>Satır {rowIndex + 1}</b><button className="remove-data" aria-label={`Satır ${rowIndex + 1} sil`} disabled={object.rows.length <= 1} onClick={() => update(object.id, { rows: object.rows.filter(item => item.id !== row.id) })}>×</button></div>
      {row.cells.map((cell, cellIndex) => <Field label={object.headers[cellIndex] ?? `Hücre ${cellIndex + 1}`} key={`${row.id}-${cellIndex}`}><input value={cell} onChange={event => changeCell(rowIndex, cellIndex, event.target.value)} /></Field>)}
    </div>)}</div>
  </>;
}

function AudioFields({ object, update }: { object: AudioObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  return <>
    <Field label="Dosya adı"><input value={object.name} onChange={event => update(object.id, { name: event.target.value })} /></Field>
    {object.src && <audio src={object.src} controls style={{ width: "100%", marginBottom: 13 }} />}
    <Field label="Ses seviyesi (%)"><LiveNumberInput label="Ses seviyesi" value={Math.round(object.volume * 100)} min={0} max={100} onCommit={value => update(object.id, { volume: value / 100 })} /></Field>
    <label className="check-field"><input type="checkbox" checked={object.loop} onChange={event => update(object.id, { loop: event.target.checked })} /> Ses dosyasını döngüye al</label>
  </>;
}

function ImageFields({ object, update }: { object: ImageObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  return <>
    <Field label="Dosya adı"><input value={object.name} onChange={event => update(object.id, { name: event.target.value })} /></Field>
    {object.src && <div style={{ height: 140, borderRadius: 8, border: "1px solid #e6e9ef", overflow: "hidden", marginBottom: 13, background: "#f6f7fa" }}>
      <img src={object.src} alt={object.name} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
    </div>}
    <Field label="Görsel yerleşimi">
      <select value={object.fit} onChange={event => update(object.id, { fit: event.target.value })}>
        <option value="contain">Sığdır</option>
        <option value="cover">Doldur</option>
        <option value="fill">Esnet</option>
      </select>
    </Field>
    <div className="field-row">
      <Field label="Opaklık (%)"><LiveNumberInput label="Görsel opaklığı" value={Math.round(object.opacity * 100)} min={0} max={100} onCommit={value => update(object.id, { opacity: value / 100 })} /></Field>
      <Field label="Köşe yarıçapı"><LiveNumberInput label="Görsel köşe yarıçapı" value={object.borderRadius} min={0} max={200} onCommit={value => update(object.id, { borderRadius: value })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Parlaklık (%)"><LiveNumberInput label="Görsel parlaklığı" value={object.brightness} min={0} max={200} onCommit={value => update(object.id, { brightness: value })} /></Field>
      <Field label="Kontrast (%)"><LiveNumberInput label="Görsel kontrastı" value={object.contrast} min={0} max={200} onCommit={value => update(object.id, { contrast: value })} /></Field>
    </div>
    <div className="field-row">
      <Field label="Doygunluk (%)"><LiveNumberInput label="Görsel doygunluğu" value={object.saturation} min={0} max={200} onCommit={value => update(object.id, { saturation: value })} /></Field>
      <Field label="Bulanıklık (px)"><LiveNumberInput label="Görsel bulanıklığı" value={object.blur} min={0} max={30} onCommit={value => update(object.id, { blur: value })} /></Field>
    </div>
  </>;
}

function ShapeFields({ object, update }: { object: ShapeObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const strokeBased = isStrokeShape(object.shapeKind);
  return <>
    <Field label="Şekil veya ikon">
      <select value={object.shapeKind} onChange={event => update(object.id, { shapeKind: event.target.value as ShapeKind })}>
        <optgroup label="Dolgulu şekiller">
          {shapeKindCatalog.filter(item => item.group === "solid").map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </optgroup>
        <optgroup label="Çizgiler ve ikonlar">
          {shapeKindCatalog.filter(item => item.group === "stroke").map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </optgroup>
      </select>
    </Field>
    <Field label="Renk"><input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} /></Field>
    {!strokeBased && <Field label="Şekil görünümü">
      <select value={object.fillMode} onChange={event => update(object.id, { fillMode: event.target.value as "filled" | "outline" })}>
        <option value="filled">Dolgulu</option>
        <option value="outline">Boş / yalnızca kenarlık</option>
      </select>
    </Field>}
    {strokeBased
      ? <Field label="Çizgi kalınlığı"><input type="number" min="2" max="32" value={object.strokeWidth} onChange={event => update(object.id, { strokeWidth: Number(event.target.value) })} /></Field>
      : object.fillMode === "outline"
        ? <Field label="Kenar kalınlığı"><input type="number" min="2" max="32" value={object.strokeWidth} onChange={event => update(object.id, { strokeWidth: Number(event.target.value) })} /></Field>
      : <div className="field-hint">Bu şekil dolgulu çizilir. Çizgi kalınlığı yalnızca çizgi ve ikon türlerinde kullanılır.</div>}
  </>;
}

function TextBoxFields({ object, update }: { object: TextBoxObject; update: (id: string, patch: Record<string, unknown>) => void }) {
  const perWord = isWordCarouselAnimation(object.textAnimationId);
  const { fittedSize } = getTextBoxTextLayout(object.text, object.textAnimationId, object.textFontSize, object.width, object.height);
  return <>
    <Field label="Kutu arka planı">
      <select value={object.backgroundMode} onChange={event => update(object.id, { backgroundMode: event.target.value })}>
        <option value="solid">Düz renk</option>
        <option value="gradient">Gradyan</option>
      </select>
    </Field>
    <div className="field-row">
      <Field label={object.backgroundMode === "gradient" ? "Başlangıç rengi" : "Kutu rengi"}>
        <input type="color" value={object.color} onChange={event => update(object.id, { color: event.target.value })} />
      </Field>
      {object.backgroundMode === "gradient" && <Field label="Bitiş rengi">
        <input type="color" value={object.gradientEndColor} onChange={event => update(object.id, { gradientEndColor: event.target.value })} />
      </Field>}
    </div>
    {object.backgroundMode === "gradient" && <Field label="Gradyan açısı">
      <LiveNumberInput label="Gradyan açısı" value={object.gradientAngle} min={0} max={360} onCommit={value => update(object.id, { gradientAngle: value })} />
    </Field>}
    <Field label="Köşe yuvarlaklığı (px)">
      <LiveNumberInput label="Metin kutusu köşe yarıçapı" value={object.borderRadius} min={0} max={200} onCommit={value => update(object.id, { borderRadius: value })} />
    </Field>
    <label className="check-field">
      <input type="checkbox" checked={object.colorTransitionEnabled} onChange={event => update(object.id, { colorTransitionEnabled: event.target.checked })} />
      Arka plan rengini animasyonla değiştir
    </label>
    {object.colorTransitionEnabled && <>
      <div className="field-row">
        <Field label="Geçişin bitiş rengi">
          <input type="color" value={object.colorTransitionEnd} onChange={event => update(object.id, { colorTransitionEnd: event.target.value })} />
        </Field>
        <Field label="Geçiş süresi (sn)">
          <LiveNumberInput label="Renk geçiş süresi" value={object.colorTransitionDuration} min={0.2} max={30} step={0.1} onCommit={value => update(object.id, { colorTransitionDuration: value })} />
        </Field>
      </div>
    </>}
    <Field label="Metin"><textarea rows={2} value={object.text} onChange={event => update(object.id, { text: event.target.value })} /></Field>
    <div className="field-row">
      <Field label="Metin rengi"><input type="color" value={object.textColor} onChange={event => update(object.id, { textColor: event.target.value })} /></Field>
      <Field label="Metin boyutu"><LiveNumberInput label="Metin boyutu" value={object.textFontSize} min={12} max={120} onCommit={value => update(object.id, { textFontSize: value })} /></Field>
    </div>
    {fittedSize < object.textFontSize && <div className="fit-warning">{perWord ? "En uzun kelimenin kutuya sığması" : "Metnin kutuya sığması"} için yazı boyutu yaklaşık {fittedSize} px’e küçültülecek.</div>}
    <Field label="Metin hizalaması">
      <select value={object.textAlign} onChange={event => update(object.id, { textAlign: event.target.value })}>
        <option value="left">Sola</option>
        <option value="center">Ortala</option>
        <option value="right">Sağa</option>
      </select>
    </Field>
    <div className="field-hint">Kutu, “Hareket ve zamanlama” bölümündeki kutu animasyonuyla boş olarak belirir; ardından metin, ayrıca seçilen metin animasyonuyla içeride gelir.</div>
  </>;
}

function LeftPanel() {
  const add = useEditorStore(state => state.addObject);
  const addImage = useEditorStore(state => state.addImage);
  const addAudio = useEditorStore(state => state.addAudio);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const onImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 12 * 1024 * 1024) {
      useEditorStore.setState({ error: "Görsel dosyası 12 MB sınırını aşamaz." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") addImage(reader.result, file.name);
    };
    reader.readAsDataURL(file);
  };
  const onAudioFile = (file: File) => {
    if (!file.type.startsWith("audio/")) return;
    if (file.size > 12 * 1024 * 1024) {
      useEditorStore.setState({ error: "Ses dosyası 12 MB sınırını aşamaz." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") addAudio(reader.result, file.name);
    };
    reader.readAsDataURL(file);
  };
  return <aside className="left-panel">
    <div className="brand"><div className="brand-mark">a</div><span>anima<span className="brand-light">yon</span></span></div>
    <div className="eyebrow left-eyebrow">ÇALIŞMA ALANI</div>
    <div className="nav-item active"><span className="nav-icon">▣</span> Editör</div>
    <div className="eyebrow left-eyebrow content-eyebrow">İÇERİK EKLE</div>
    <button className="add-item" onClick={() => add("text")}><span className="add-icon">T</span><span><b>Metin</b><small>Başlık ve açıklama</small></span><i>+</i></button>
    <button className="add-item" onClick={() => add("number")}><span className="add-icon blue">01</span><span><b>Sayı</b><small>Hareketli sayaç</small></span><i>+</i></button>
    <button className="add-item" onClick={() => add("chart")}><span className="add-icon green">▥</span><span><b>Grafik</b><small>Sütun, çizgi, alan, pasta…</small></span><i>+</i></button>
    <button className="add-item" onClick={() => add("table")}><span className="add-icon purple">▦</span><span><b>Tablo</b><small>Satır ve sütun tablosu</small></span><i>+</i></button>
    <button className="add-item" onClick={() => add("shape")}><span className="add-icon rose">◇</span><span><b>İkon ve şekil</b><small>Dolgulu şekil ve ikonlar</small></span><i>+</i></button>
    <button className="add-item" onClick={() => add("text-box")}><span className="add-icon teal">▭</span><span><b>Metin kutusu</b><small>Kutu açılır, metin gelir</small></span><i>+</i></button>
    <input ref={imageInputRef} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={event => { const file = event.target.files?.[0]; if (file) onImageFile(file); event.target.value = ""; }} />
    <button className="add-item" onClick={() => imageInputRef.current?.click()}><span className="add-icon muted">▧</span><span><b>Görsel</b><small>PNG, JPG veya WebP yükle</small></span><i>+</i></button>
    <input ref={audioInputRef} className="visually-hidden" type="file" accept="audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg" onChange={event => { const file = event.target.files?.[0]; if (file) onAudioFile(file); event.target.value = ""; }} />
    <button className="add-item" onClick={() => audioInputRef.current?.click()}><span className="add-icon green">♪</span><span><b>Ses</b><small>MP3, WAV veya M4A yükle</small></span><i>+</i></button>
    <div className="left-bottom"><div className="avatar">AS</div><div><b>Animasyon kütüphanesi</b><small>40 hazır animasyon</small></div><span className="online-dot" /></div>
  </aside>;
}

function Timeline({
  objects,
  sceneName,
  fps,
  totalFrames,
  currentFrame,
  seekToFrame,
}: {
  objects: SceneObject[];
  sceneName: string;
  fps: number;
  totalFrames: number;
  currentFrame: number;
  seekToFrame: (frame: number) => void;
}) {
  const selectedIds = useEditorStore(state => state.selectedIds);
  const select = useEditorStore(state => state.selectObject);
  const toggleObjectSelection = useEditorStore(state => state.toggleObjectSelection);
  const nudgeSelectedClips = useEditorStore(state => state.nudgeSelectedClips);
  const update = useEditorStore(state => state.updateObject);
  const beginTransaction = useEditorStore(state => state.beginTransaction);
  const endTransaction = useEditorStore(state => state.endTransaction);
  const tracksRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef(false);
  const [isDraggingClip, setIsDraggingClip] = useState(false);
  const dragRef = useRef<{
    id: string;
    ids: string[];
    snapshots: SceneObject[];
    edge: ClipEdge;
    startX: number;
    trackWidth: number;
    timelineSeconds: number;
    delay: number;
    duration: number;
    holdDuration: number;
  } | null>(null);
  const timelineSeconds = isDraggingClip && dragRef.current ? dragRef.current.timelineSeconds : totalFrames / fps;
  const seekFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const frame = frameFromClientX(event.clientX, bounds.left, bounds.width, timelineSeconds, fps);
    seekToFrame(Math.min(totalFrames - 1, frame));
  };
  const onScrubStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest(".clip")) return;
    scrubRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event);
  };
  const onScrubMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (scrubRef.current) seekFromPointer(event);
  };
  const onScrubEnd = () => { scrubRef.current = false; };
  const onRulerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? fps : 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      seekToFrame(Math.max(0, currentFrame - step));
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      seekToFrame(Math.min(totalFrames - 1, currentFrame + step));
    } else if (event.key === "Home") {
      event.preventDefault();
      seekToFrame(0);
    } else if (event.key === "End") {
      event.preventDefault();
      seekToFrame(totalFrames - 1);
    }
  };
  const onClipStart = (event: ReactPointerEvent<HTMLDivElement>, object: SceneObject) => {
    event.preventDefault();
    event.stopPropagation();
    const edgeElement = (event.target as HTMLElement).closest<HTMLElement>("[data-edge]");
    const edge = (edgeElement?.dataset.edge as ClipEdge | undefined) ?? "move";
    if (edgeElement && selectedIds.length > 1) {
      // Edge handles affect only the clicked clip to avoid changing clip lengths as a group.
    } else if (event.shiftKey) {
      toggleObjectSelection(object.id);
      return;
    } else if (!selectedIds.includes(object.id)) {
      select(object.id);
    }
    const trackWidth = tracksRef.current?.getBoundingClientRect().width ?? 1;
    const selectedSnapshots = event.shiftKey
      ? [object]
      : objects.filter(item => edge === "move" ? selectedIds.includes(item.id) || item.id === object.id : item.id === object.id);
    dragRef.current = {
      id: object.id,
      ids: edge === "move" ? selectedSnapshots.map(item => item.id) : [object.id],
      snapshots: selectedSnapshots,
      edge,
      startX: event.clientX,
      trackWidth,
      timelineSeconds,
      delay: object.delay,
      duration: object.duration,
      holdDuration: object.holdDuration,
    };
    beginTransaction();
    select(object.id);
    setIsDraggingClip(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onClipMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = (event.clientX - drag.startX) / Math.max(1, drag.trackWidth) * drag.timelineSeconds;
    drag.snapshots.forEach(snapshot => {
      update(snapshot.id, updateClipTiming(snapshot, drag.edge, delta, fps));
    });
  };
  const onClipEnd = () => {
    dragRef.current = null;
    setIsDraggingClip(false);
    endTransaction();
  };
  const onClipEdgeKeyDown = (event: ReactKeyboardEvent<HTMLSpanElement>, object: SceneObject, edge: "start" | "end") => {
    if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1;
    update(object.id, updateClipTiming(object, edge, direction / fps, fps));
  };
  const tickInterval = Math.max(1, Math.ceil(timelineSeconds / 12));
  const ticks = Array.from({ length: Math.floor(timelineSeconds / tickInterval) + 1 }, (_, index) => index * tickInterval);
  const playheadPosition = `${Math.min(100, currentFrame / totalFrames * 100)}%`;
  return <div className="timeline">
    <div className="timeline-head">
      <div className="timeline-title">Zaman çizelgesi <span>·</span> <small>{sceneName} · 00:00 – 00:{String(Math.ceil(timelineSeconds)).padStart(2, "0")}</small></div>
      {selectedIds.length > 0 && <div style={{ display: "flex", gap: 4 }}>
        <button type="button" className="text-button" onClick={() => nudgeSelectedClips(-1 / fps)}>← 1 kare</button>
        <button type="button" className="text-button" onClick={() => nudgeSelectedClips(1 / fps)}>1 kare →</button>
      </div>}
    </div>
    <div className="timeline-body">
      <div className="track-labels">
        <div className="ruler-spacer" />
        {objects.map(object => <button key={object.id} className={`track-label ${selectedIds.includes(object.id) ? "selected" : ""}`} onClick={event => event.shiftKey ? toggleObjectSelection(object.id) : select(object.id)}><span>{iconMap[object.type]}</span>{object.type === "text" ? object.content.replace(/\n/g, " ").slice(0, 14) : object.type === "chart" || object.type === "table" ? object.title.slice(0, 14) : object.type === "shape" ? getShapeLabel(object.shapeKind) : object.type === "text-box" ? (object.text.replace(/\n/g, " ").slice(0, 14) || "Metin kutusu") : object.type === "image" || object.type === "audio" ? (object.name.slice(0, 14) || (object.type === "audio" ? "Ses" : "Görsel")) : "Sayı"}</button>)}
      </div>
      <div className="tracks-area">
        <div
          className="time-ruler"
          role="slider"
          aria-label="Zaman çizelgesi oynatma konumu"
          aria-valuemin={0}
          aria-valuemax={totalFrames - 1}
          aria-valuenow={currentFrame}
          aria-valuetext={`00:${String(Math.floor(currentFrame / fps)).padStart(2, "0")}`}
          tabIndex={0}
          onKeyDown={onRulerKeyDown}
          onPointerDown={onScrubStart}
          onPointerMove={onScrubMove}
          onPointerUp={onScrubEnd}
          onPointerCancel={onScrubEnd}
        >
          {ticks.map(tick => <span className="ruler-tick" key={tick} style={{ left: `${tick / timelineSeconds * 100}%` }}>{`00:${String(tick).padStart(2, "0")}`}</span>)}
        </div>
        <div className="timeline-playhead" style={{ left: playheadPosition }}><span /></div>
        <div className="tracks" ref={tracksRef} onPointerDown={onScrubStart} onPointerMove={onScrubMove} onPointerUp={onScrubEnd} onPointerCancel={onScrubEnd}>
          {objects.map(object => {
            const clipDuration = getObjectClipDuration(object);
            return <div className="track" key={object.id}>
              <div
                className={`clip ${object.type} ${selectedIds.includes(object.id) ? "clip-selected" : ""}`}
                style={{ left: `${object.delay / timelineSeconds * 100}%`, width: `${Math.min(100 - object.delay / timelineSeconds * 100, clipDuration / timelineSeconds * 100)}%` }}
                onPointerDown={event => onClipStart(event, object)}
                onPointerMove={onClipMove}
                onPointerUp={onClipEnd}
                onPointerCancel={onClipEnd}
              >
                <span className="clip-edge clip-edge-left" data-edge="start" role="slider" aria-label="Animasyon başlangıç karesi" aria-valuemin={0} aria-valuemax={Math.round(30 * fps)} aria-valuenow={Math.round(object.delay * fps)} tabIndex={0} onKeyDown={event => onClipEdgeKeyDown(event, object, "start")} />
                <span className="clip-title">{object.type === "text" ? "Aa" : object.type === "number" ? "123" : iconMap[object.type]} {object.type === "shape" ? getShapeLabel(object.shapeKind) : object.type === "text-box" ? "Metin kutusu" : object.type === "image" ? "Görsel" : object.type === "audio" ? "Ses" : object.type}{object.endBehavior === "exit" ? " · Çıkış" : ""}</span>
                <span className="clip-edge clip-edge-right" data-edge="end" role="slider" aria-label="Animasyon bitiş karesi" aria-valuemin={Math.ceil((object.delay + 0.2) * fps)} aria-valuemax={Math.ceil((object.delay + 30) * fps)} aria-valuenow={Math.round((object.delay + getObjectAnimationDuration(object)) * fps)} tabIndex={0} onKeyDown={event => onClipEdgeKeyDown(event, object, "end")} />
              </div>
            </div>;
          })}
        </div>
      </div>
    </div>
  </div>;
}

export function Editor() {
  const project = useEditorStore(state => state.project);
  const activeSceneId = useEditorStore(state => state.activeSceneId);
  const selectedId = useEditorStore(state => state.selectedId);
  const selectedIds = useEditorStore(state => state.selectedIds);
  const addScene = useEditorStore(state => state.addScene);
  const setActiveScene = useEditorStore(state => state.setActiveScene);
  const renameScene = useEditorStore(state => state.renameScene);
  const duplicateScene = useEditorStore(state => state.duplicateScene);
  const removeScene = useEditorStore(state => state.removeScene);
  const moveSceneTo = useEditorStore(state => state.moveSceneTo);
  const clearError = useEditorStore(state => state.clearError);
  const scene = project.scenes.find(item => item.id === activeSceneId) ?? project.scenes[0]!;
  const selected = scene.objects.find(object => object.id === selectedId);
  const activeSceneIndex = project.scenes.findIndex(item => item.id === scene.id);
  const previousScene = activeSceneIndex > 0 ? project.scenes[activeSceneIndex - 1]! : null;
  const tabsRef = useRef<HTMLDivElement>(null);
  const skipRenameCommitRef = useRef(false);
  const [renamingSceneId, setRenamingSceneId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [sceneMessage, setSceneMessage] = useState<string | null>(null);
  const [draggedSceneId, setDraggedSceneId] = useState<string | null>(null);
  const [dragOverSceneId, setDragOverSceneId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"object" | "scene">(selectedId ? "object" : "scene");
  const [transitionPreviewOpen, setTransitionPreviewOpen] = useState(false);
  const startRename = (sceneId: string, name: string) => {
    skipRenameCommitRef.current = false;
    setPendingDeleteId(null);
    setSceneMessage(null);
    setActiveScene(sceneId);
    setRenamingSceneId(sceneId);
    setRenameDraft(name);
  };
  const finishRename = (sceneId: string) => {
    if (skipRenameCommitRef.current) {
      skipRenameCommitRef.current = false;
      return;
    }
    const target = project.scenes.find(item => item.id === sceneId);
    if (target) {
      const trimmed = renameDraft.trim();
      if (!trimmed) {
        setSceneMessage("Sahne adı boş olamaz.");
      } else if (trimmed.length > 40) {
        setSceneMessage("Sahne adı en fazla 40 karakter olabilir.");
      } else if (trimmed !== target.name) {
        renameScene(sceneId, trimmed);
      }
    }
    setRenamingSceneId(null);
  };
  const cancelRename = () => {
    skipRenameCommitRef.current = true;
    setRenamingSceneId(null);
  };
  const deleteScene = (sceneId: string) => {
    if (project.scenes.length <= 1) {
      setSceneMessage("Projede en az bir sahne kalmalıdır.");
    } else {
      removeScene(sceneId);
      if (renamingSceneId === sceneId) setRenamingSceneId(null);
    }
    setPendingDeleteId(null);
  };
  const playerRef = useRef<PlayerRef>(null);
  const interactionLayerRef = useRef<HTMLDivElement>(null);
  const canvasGestureRef = useRef<{
    object: SceneObject;
    objects: SceneObject[];
    mode: "move" | ResizeHandle;
    startX: number;
    startY: number;
  } | null>(null);
  const updateObject = useEditorStore(state => state.updateObject);
  const selectObject = useEditorStore(state => state.selectObject);
  const toggleObjectSelection = useEditorStore(state => state.toggleObjectSelection);
  const alignSelectedObjects = useEditorStore(state => state.alignSelectedObjects);
  const beginTransaction = useEditorStore(state => state.beginTransaction);
  const endTransaction = useEditorStore(state => state.endTransaction);
  const undo = useEditorStore(state => state.undo);
  const redo = useEditorStore(state => state.redo);
  const copyObject = useEditorStore(state => state.copyObject);
  const pasteObject = useEditorStore(state => state.pasteObject);
  const duplicateObject = useEditorStore(state => state.duplicateObject);
  const clipboard = useEditorStore(state => state.clipboard);
  const canUndo = useEditorStore(state => state.past.length > 0);
  const canRedo = useEditorStore(state => state.future.length > 0);
  const [playing, setPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResolution, setExportResolution] = useState<"720p" | "1080p" | "4k">("4k");
  const [exportFps, setExportFps] = useState<24 | 30 | 60>(30);
  const totalFrames = useMemo(() => Math.max(180, ...scene.objects.map(object => Math.ceil((object.delay + getObjectAnimationDuration(object) + object.holdDuration + 1) * project.fps))), [scene.objects, project.fps]);
  const [projectError, setProjectError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceProject = (file: File) => {
    void readProjectFile(file).then(loaded => {
      useEditorStore.getState().loadProject(loaded);
      setProjectError("");
    }).catch(error => setProjectError(error instanceof Error ? error.message : "Proje açılamadı."));
  };
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onTimeUpdate = (event: { detail: { frame: number } }) => setCurrentFrame(event.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    player.addEventListener("timeupdate", onTimeUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    return () => {
      player.removeEventListener("timeupdate", onTimeUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, []);
  useEffect(() => {
    playerRef.current?.pause();
    playerRef.current?.seekTo(0);
    setCurrentFrame(0);
    setPendingDeleteId(null);
    setTransitionPreviewOpen(false);
  }, [activeSceneId]);
  useEffect(() => {
    setInspectorTab(selectedId ? "object" : "scene");
  }, [selectedId]);
  useEffect(() => {
    if (!pendingDeleteId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingDeleteId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDeleteId]);
  useEffect(() => {
    if (!transitionPreviewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTransitionPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [transitionPreviewOpen]);
  useEffect(() => {
    if (renamingSceneId && !project.scenes.some(item => item.id === renamingSceneId)) setRenamingSceneId(null);
    if (pendingDeleteId && !project.scenes.some(item => item.id === pendingDeleteId)) setPendingDeleteId(null);
  }, [project.scenes, renamingSceneId, pendingDeleteId]);
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [activeSceneId, project.scenes.length]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditingText = target instanceof HTMLElement && (
        target.isContentEditable || Boolean(target.closest("input, textarea, select"))
      );
      if (isEditingText || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === "y") {
        event.preventDefault();
        redo();
      } else if (key === "c" && selectedId) {
        event.preventDefault();
        copyObject(selectedId);
      } else if (key === "v") {
        event.preventDefault();
        pasteObject();
      } else if (key === "d" && selectedId) {
        event.preventDefault();
        duplicateObject(selectedId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo, copyObject, pasteObject, duplicateObject, selectedId]);
  const currentSeconds = Math.floor(currentFrame / project.fps);
  const showScenePanel = !selected || inspectorTab === "scene";
  const seekToFrame = (frame: number) => {
    playerRef.current?.seekTo(frame);
    setCurrentFrame(frame);
  };
  const getCanvasPoint = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = interactionLayerRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 0, y: 0 };
    return {
      x: (event.clientX - bounds.left) / bounds.width * 1280,
      y: (event.clientY - bounds.top) / bounds.height * 720,
    };
  };
  const onCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const point = getCanvasPoint(event);
    const handle = (event.target as HTMLElement).closest<HTMLElement>("[data-resize-handle]")?.dataset.resizeHandle as ResizeHandle | undefined;
    const target = handle && selected
      ? selected
      : [...scene.objects].reverse().find(object => point.x >= object.x && point.x <= object.x + object.width && point.y >= object.y && point.y <= object.y + object.height);
    if (!target) {
      canvasGestureRef.current = null;
      selectObject(null);
      return;
    }
    playerRef.current?.pause();
    if (event.shiftKey) {
      toggleObjectSelection(target.id);
      return;
    }
    if (!selectedIds.includes(target.id)) selectObject(target.id);
    const gestureObjects = selectedIds.includes(target.id)
      ? scene.objects.filter(object => selectedIds.includes(object.id))
      : [target];
    setInspectorTab("object");
    canvasGestureRef.current = {
      object: target,
      objects: gestureObjects,
      mode: handle && target.id === selected?.id ? handle : "move",
      startX: point.x,
      startY: point.y,
    };
    beginTransaction();
    interactionLayerRef.current?.setPointerCapture(event.pointerId);
  };
  const onCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = canvasGestureRef.current;
    if (!gesture) return;
    const point = getCanvasPoint(event);
    const deltaX = point.x - gesture.startX;
    const deltaY = point.y - gesture.startY;
    if (gesture.mode === "move") {
      gesture.objects.forEach(initial => {
        const next = moveObjectRect(initial, deltaX, deltaY);
        updateObject(initial.id, next);
      });
    } else {
      updateObject(gesture.object.id, resizeObjectRect(gesture.object, gesture.mode, deltaX, deltaY));
    }
  };
  const onCanvasPointerEnd = () => {
    if (canvasGestureRef.current) endTransaction();
    canvasGestureRef.current = null;
  };
  const onExportStill = async () => {
    setProjectError("");
    try {
      const { blob, fileName } = await exportStillFrame(project, currentFrame);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "Kare dışa aktarma başarısız oldu.");
    }
  };
  const onExport = async () => {
    setExporting(true);
    setExportProgress(0);
    setProjectError("");
    try {
      const { blob, fileName } = await exportProjectVideo(
        project,
        (progress) => setExportProgress(progress),
        { resolution: exportResolution, fps: exportFps },
      );
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "MP4 dışa aktarma başarısız oldu.");
    } finally {
      setExporting(false);
    }
  };
  return <div className="app-shell">
    <LeftPanel />
    <main className="workspace">
      <header className="topbar">
        <div className="project-title"><span>Projelerim</span><b> / </b>{project.name}<span className="saved-badge"><i /> Kaydedildi</span></div>
        <div className="top-actions">
          <input ref={fileInput} className="visually-hidden" type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) replaceProject(file); event.target.value = ""; }} />
          <button className="history-button" title="Geri al (Ctrl+Z)" aria-label="Geri al" disabled={!canUndo} onClick={undo}>↶</button>
          <button className="history-button" title="Yinele (Ctrl+Shift+Z)" aria-label="Yinele" disabled={!canRedo} onClick={redo}>↷</button>
          <button className="history-button" title="Seçili nesneyi kopyala (Ctrl+C)" aria-label="Nesneyi kopyala" disabled={!selectedId} onClick={() => selectedId && copyObject(selectedId)}>⧉</button>
          <button className="history-button" title="Nesneyi yapıştır (Ctrl+V)" aria-label="Nesneyi yapıştır" disabled={!clipboard} onClick={pasteObject}>▣</button>
          <select className="secondary-button" aria-label="Video çözünürlüğü" value={exportResolution} onChange={event => setExportResolution(event.target.value as "720p" | "1080p" | "4k")} disabled={exporting}>
            <option value="720p">720p</option>
            <option value="1080p">1080p</option>
            <option value="4k">4K</option>
          </select>
          <select className="secondary-button" aria-label="Video kare hızı" value={exportFps} onChange={event => setExportFps(Number(event.target.value) as 24 | 30 | 60)} disabled={exporting}>
            <option value={24}>24 FPS</option>
            <option value={30}>30 FPS</option>
            <option value={60}>60 FPS</option>
          </select>
          <button className="secondary-button" onClick={() => fileInput.current?.click()}>Projeyi aç</button>
          <button className="secondary-button" onClick={() => downloadProject(project)}>JSON indir</button>
          <button className="secondary-button" onClick={() => void onExportStill()} title="Oynatıcıdaki seçili kareyi 4K PNG olarak indir">Kare indir</button>
          <button className="primary-button" disabled={exporting} onClick={() => void onExport()} title="Projedeki tüm sahneleri MP4 olarak dışa aktar">
            {exporting ? `Hazırlanıyor %${Math.round(exportProgress * 100)}` : "MP4 indir"} <span>{exporting ? "…" : "↗"}</span>
          </button>
          <div className="user-avatar">A</div>
        </div>
      </header>
      {projectError && <div className="project-error">{projectError}<button onClick={() => setProjectError("")}>×</button></div>}
      <section className="editor-area">
        <div className="canvas-toolbar">
          <div className="canvas-heading">
            <div className="scene-tabs" role="tablist" aria-label="Proje sahneleri" ref={tabsRef}>
              {project.scenes.map((item, index) => {
                const isActive = activeSceneId === item.id;
                const isRenaming = renamingSceneId === item.id;
                const draggedIndex = draggedSceneId ? project.scenes.findIndex(sceneItem => sceneItem.id === draggedSceneId) : -1;
                const dropClass = dragOverSceneId === item.id && draggedSceneId && draggedSceneId !== item.id
                  ? draggedIndex < index ? "drop-after" : "drop-before"
                  : "";
                return <div
                  key={item.id}
                  role="presentation"
                  className={`scene-tab-item ${draggedSceneId === item.id ? "dragging" : ""} ${dropClass}`}
                  draggable={!isRenaming}
                  onDragStart={event => {
                    if (isRenaming) {
                      event.preventDefault();
                      return;
                    }
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", item.id);
                    setDraggedSceneId(item.id);
                    setPendingDeleteId(null);
                  }}
                  onDragOver={event => {
                    if (!draggedSceneId || draggedSceneId === item.id) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    if (dragOverSceneId !== item.id) setDragOverSceneId(item.id);
                  }}
                  onDrop={event => {
                    event.preventDefault();
                    const sourceId = draggedSceneId ?? event.dataTransfer.getData("text/plain");
                    setDraggedSceneId(null);
                    setDragOverSceneId(null);
                    if (!sourceId || sourceId === item.id || !project.scenes.some(sceneItem => sceneItem.id === sourceId)) return;
                    moveSceneTo(sourceId, index);
                  }}
                  onDragEnd={() => {
                    setDraggedSceneId(null);
                    setDragOverSceneId(null);
                  }}
                >
                  {isRenaming
                    ? <input
                        className="scene-rename-input"
                        autoFocus
                        value={renameDraft}
                        maxLength={40}
                        aria-label="Sahne adı"
                        onFocus={event => event.currentTarget.select()}
                        onChange={event => setRenameDraft(event.target.value)}
                        onBlur={() => finishRename(item.id)}
                        onKeyDown={event => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            event.currentTarget.blur();
                          } else if (event.key === "Escape") {
                            event.preventDefault();
                            cancelRename();
                          }
                        }}
                      />
                    : <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`scene-tab ${isActive ? "active" : ""}`}
                        title="Yeniden adlandırmak için çift tıklayın; sıralamak için sürükleyin"
                        onClick={() => setActiveScene(item.id)}
                        onDoubleClick={() => startRename(item.id, item.name)}
                      >
                        <span className="scene-tab-index">{String(index + 1).padStart(2, "0")}</span><span className="scene-tab-name">{item.name}</span>
                      </button>}
                </div>;
              })}
            </div>
            <span className="canvas-resolution">1280 × 720 · 16:9</span>
          </div>
          {selectedIds.length >= 2 && <div className="scene-actions" aria-label="Çoklu nesne hizalama">
            <button type="button" className="scene-action" title="Sola hizala" aria-label="Sola hizala" onClick={() => alignSelectedObjects("left")}>|←</button>
            <button type="button" className="scene-action" title="Yatay ortala" aria-label="Yatay ortala" onClick={() => alignSelectedObjects("center")}>↔</button>
            <button type="button" className="scene-action" title="Sağa hizala" aria-label="Sağa hizala" onClick={() => alignSelectedObjects("right")}>→|</button>
            <button type="button" className="scene-action" title="Üste hizala" aria-label="Üste hizala" onClick={() => alignSelectedObjects("top")}>↑</button>
            <button type="button" className="scene-action" title="Dikey ortala" aria-label="Dikey ortala" onClick={() => alignSelectedObjects("middle")}>↕</button>
            <button type="button" className="scene-action" title="Alta hizala" aria-label="Alta hizala" onClick={() => alignSelectedObjects("bottom")}>↓</button>
          </div>}
          <div className="scene-actions">
            <button type="button" className="scene-action" title="Sahneyi sola taşı" aria-label="Sahneyi sola taşı" disabled={activeSceneIndex <= 0} onClick={() => moveSceneTo(scene.id, activeSceneIndex - 1)}>←</button>
            <button type="button" className="scene-action" title="Sahneyi sağa taşı" aria-label="Sahneyi sağa taşı" disabled={activeSceneIndex >= project.scenes.length - 1} onClick={() => moveSceneTo(scene.id, activeSceneIndex + 1)}>→</button>
            <button type="button" className="scene-action" title="Sahneyi kopyala" aria-label="Sahneyi kopyala" onClick={() => { setPendingDeleteId(null); duplicateScene(scene.id); }}>⧉</button>
            <button type="button" className="scene-action" title="Sahne adını değiştir" aria-label="Sahne adını değiştir" onClick={() => startRename(scene.id, scene.name)}>✎</button>
            <button type="button" className="scene-action danger" title={project.scenes.length <= 1 ? "Projede en az bir sahne kalmalıdır" : "Sahneyi sil"} aria-label="Sahneyi sil" disabled={project.scenes.length <= 1} onClick={() => { setSceneMessage(null); setPendingDeleteId(scene.id); }}>Sil</button>
            <button type="button" className="add-scene-button" onClick={() => { setPendingDeleteId(null); setSceneMessage(null); addScene(); }}>＋ Sahne ekle</button>
          </div>
          {pendingDeleteId && (() => {
            const target = project.scenes.find(item => item.id === pendingDeleteId);
            if (!target) return null;
            return <div className="scene-popover" role="alertdialog" aria-label="Sahne silme onayı">
              <span>“{target.name}” silinsin mi?</span>
              <button type="button" className="scene-popover-danger" onClick={() => deleteScene(target.id)}>Sil</button>
              <button type="button" onClick={() => setPendingDeleteId(null)}>Vazgeç</button>
            </div>;
          })()}
          {sceneMessage && <div className="scene-popover" role="alert">
            <span>{sceneMessage}</span>
            <button type="button" aria-label="Uyarıyı kapat" onClick={() => setSceneMessage(null)}>×</button>
          </div>}
        </div>
        <div className="stage-wrap">
          <div className="stage-frame">
            <Player ref={playerRef} component={SceneComposition} inputProps={{ scene }} durationInFrames={totalFrames} compositionWidth={1280} compositionHeight={720} fps={project.fps} style={{ width: "100%", height: "100%" }} controls={false} loop />
            <div
              ref={interactionLayerRef}
              className="scene-interaction-layer"
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerEnd}
              onPointerCancel={onCanvasPointerEnd}
            >
              {scene.objects.filter(object => selectedIds.includes(object.id)).map(object => <div key={object.id} className="selection-outline" style={{ left: `${object.x / 1280 * 100}%`, top: `${object.y / 720 * 100}%`, width: `${object.width / 1280 * 100}%`, height: `${object.height / 720 * 100}%` }}>
                {object.id === selectedId && (["nw", "ne", "sw", "se"] as const).map(handle => <button key={handle} type="button" className={`resize-handle resize-${handle}`} data-resize-handle={handle} aria-label={`Öğeyi ${handle} köşesinden boyutlandır`} />)}
              </div>)}
            </div>
          </div>
        </div>
        <div className="transport">
          <span className="timecode">00:{String(currentSeconds).padStart(2, "0")}<small> / 00:{String(Math.ceil(totalFrames / project.fps)).padStart(2, "0")}</small></span>
          <div className="transport-buttons"><button title="Başa dön" onClick={() => { playerRef.current?.pause(); playerRef.current?.seekTo(0); setCurrentFrame(0); }}>↶</button><button className="play-button" title={playing ? "Duraklat" : "Oynat"} onClick={() => { if (playing) playerRef.current?.pause(); else playerRef.current?.play(); }}>{playing ? "Ⅱ" : "▶"}</button><button title="Başa dön" onClick={() => { playerRef.current?.seekTo(0); setCurrentFrame(0); }}>↻</button></div>
          <span className="fps-label">{project.fps} FPS</span>
        </div>
      </section>
      <Timeline objects={scene.objects} sceneName={scene.name} fps={project.fps} totalFrames={totalFrames} currentFrame={currentFrame} seekToFrame={seekToFrame} />
    </main>
    <aside className="inspector">
      <div className="inspector-tabs" role="tablist" aria-label="Özellik paneli">
        <button
          type="button"
          role="tab"
          aria-selected={!showScenePanel}
          disabled={!selected}
          title={selected ? "Seçili nesnenin özellikleri" : "Önce sahneden bir nesne seçin"}
          className={`inspector-tab ${!showScenePanel ? "active" : ""}`}
          onClick={() => { clearError(); setInspectorTab("object"); }}
        >Nesne</button>
        <button
          type="button"
          role="tab"
          aria-selected={showScenePanel}
          className={`inspector-tab ${showScenePanel ? "active" : ""}`}
          onClick={() => { clearError(); selectObject(null); setInspectorTab("scene"); }}
        >Sahne</button>
      </div>
      {showScenePanel
        ? <ScenePanel
            scene={scene}
            sceneIndex={activeSceneIndex}
            previousScene={previousScene}
            onPreviewTransition={() => { playerRef.current?.pause(); setTransitionPreviewOpen(true); }}
          />
        : <PropertiesPanel object={selected!} />}
    </aside>
    {transitionPreviewOpen && previousScene && scene.transition.type !== "none" && (
      <div
        className="transition-preview-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Geçiş önizlemesi"
        onClick={event => { if (event.target === event.currentTarget) setTransitionPreviewOpen(false); }}
      >
        <div className="transition-preview-card">
          <div className="transition-preview-head">
            <div>
              <b>Geçiş önizlemesi</b>
              <small>{previousScene.name} → {scene.name} · {sceneTransitionLabels[scene.transition.type]}</small>
            </div>
            <button type="button" className="icon-button" aria-label="Geçiş önizlemesini kapat" onClick={() => setTransitionPreviewOpen(false)}>×</button>
          </div>
          <div className="transition-preview-screen">
            <Player
              key={`${previousScene.id}-${scene.id}-${scene.transition.type}-${scene.transition.duration}`}
              component={TransitionPreviewComposition}
              inputProps={{ previousScene, scene, fps: project.fps }}
              durationInFrames={getTransitionPreviewDuration(previousScene, scene, project.fps)}
              compositionWidth={1280}
              compositionHeight={720}
              fps={project.fps}
              style={{ width: "100%", height: "100%" }}
              autoPlay
              loop
              controls={false}
            />
          </div>
          <div className="transition-preview-note">Önceki sahnenin son karesi sabit tutulur; yeni sahne {scene.transition.duration.toLocaleString("tr-TR")} saniyelik geçişle görünür. Bu önizleme MP4 çıktısındaki geçişin aynısını kullanır.</div>
        </div>
      </div>
    )}
  </div>;
}

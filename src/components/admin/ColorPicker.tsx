import { useEffect, useRef, useState } from "react";
import { Pipette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { colorShades, hexToHsv, hsvToHex } from "@/lib/shade";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

type PanelProps = {
  value: string;
  onChange: (hex: string) => void;
  onCommit?: (hex: string) => void;
  showRgb?: boolean;
  showShades?: boolean;
};

/** Full visual color editor: SV square, hue slider, hex/RGB and shades. */
export function ColorPanel({
  value, onChange, onCommit, showRgb = true, showShades = true,
}: PanelProps) {
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const hsvRef = useRef(hsv);
  const [hexDraft, setHexDraft] = useState(value);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<"sv" | "hue" | null>(null);
  const latest = useRef(value);

  const updateHsv = (next: [number, number, number]) => {
    hsvRef.current = next;
    setHsv(next);
  };

  useEffect(() => {
    if (dragging.current) return;
    latest.current = value;
    updateHsv(hexToHsv(value));
    setHexDraft(value);
  }, [value]);

  const emit = (next: string, commit = false) => {
    latest.current = next;
    setHexDraft(next);
    onChange(next);
    if (commit) onCommit?.(next);
  };

  const fromSv = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const s = clamp(((clientX - r.left) / r.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - r.top) / r.height) * 100, 0, 100);
    const next: [number, number, number] = [hsvRef.current[0], s, v];
    updateHsv(next);
    emit(hsvToHex(...next));
  };

  const fromHue = (clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const h = clamp(((clientX - r.left) / r.width) * 360, 0, 360);
    const next: [number, number, number] = [h, hsvRef.current[1], hsvRef.current[2]];
    updateHsv(next);
    emit(hsvToHex(...next));
  };

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (dragging.current === "sv") fromSv(e.clientX, e.clientY);
      else if (dragging.current === "hue") fromHue(e.clientX);
    };
    const up = () => {
      if (!dragging.current) return;
      dragging.current = null;
      onCommit?.(latest.current);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  });

  const [h, s, v] = hsv;
  const rgbHex = /^#[0-9a-f]{6}$/i.test(value) ? value : hsvToHex(h, s, v);
  const rgb = [1, 3, 5].map((i) => parseInt(rgbHex.slice(i, i + 2), 16));
  const setChannel = (index: number, raw: number) => {
    const next = [...rgb];
    next[index] = clamp(raw, 0, 255);
    emit(`#${next.map((n) => n.toString(16).padStart(2, "0")).join("")}`, true);
  };
  const shades = showShades ? colorShades(rgbHex) : [];

  return (
    <div className="color-panel">
      <div
        ref={svRef}
        className="color-sv"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${h}, 100%, 50%)`,
        }}
        onPointerDown={(e) => { dragging.current = "sv"; fromSv(e.clientX, e.clientY); }}
      >
        <span className="color-sv-marker" style={{ left: `${s}%`, top: `${100 - v}%`, background: rgbHex }} />
      </div>

      <div
        ref={hueRef}
        className="color-hue"
        onPointerDown={(e) => { dragging.current = "hue"; fromHue(e.clientX); }}
      >
        <span className="color-hue-marker" style={{ left: `${(h / 360) * 100}%` }} />
      </div>

      <div className="color-hex-row">
        <label className="color-native" title="Open system color picker">
          <Pipette className="h-3.5 w-3.5" />
          <input type="color" value={rgbHex} onChange={(e) => emit(e.target.value, true)} />
        </label>
        <span className="color-hex-preview" style={{ background: rgbHex }} />
        <input
          className="color-hex-input"
          value={hexDraft}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value;
            setHexDraft(next);
            if (/^#[0-9a-f]{6}$/i.test(next)) emit(next.toLowerCase());
          }}
          onBlur={() => {
            if (/^#[0-9a-f]{6}$/i.test(hexDraft)) emit(hexDraft.toLowerCase(), true);
            else setHexDraft(latest.current);
          }}
        />
        <span className="color-hex-tag">HEX</span>
      </div>

      {showRgb && (
        <div className="color-rgb">
          {["R", "G", "B"].map((label, i) => (
            <label key={label} className="color-rgb-row">
              <span className={`color-rgb-label rgb-${label.toLowerCase()}`}>{label}</span>
              <input
                type="range" min={0} max={255} value={rgb[i]}
                onChange={(e) => setChannel(i, Number(e.target.value))}
                onPointerUp={() => onCommit?.(latest.current)}
                className={`rgb-range rgb-${label.toLowerCase()}`}
              />
              <span className="color-rgb-value">{rgb[i]}</span>
            </label>
          ))}
        </div>
      )}

      {showShades && (
        <div className="color-shades">
          <p className="color-shades-label">Shades</p>
          <div className="color-shades-grid">
            {shades.map((shade, i) => (
              <button
                key={`${i}-${shade}`}
                type="button"
                title={shade}
                className={"color-shade" + (shade.toLowerCase() === rgbHex.toLowerCase() ? " active" : "")}
                style={{ background: shade }}
                onClick={() => emit(shade, true)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Popover wrapper used by the compact field controls. */
export function ColorPopover({
  trigger, children, align = "start",
}: {
  trigger: React.ReactNode; children: React.ReactNode; align?: "start" | "end" | "center";
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align={align} className="color-panel-pop">{children}</PopoverContent>
    </Popover>
  );
}

/** Compact swatch + hex control used across admin fields. */
export function ColorPicker({
  value, onChange, onCommit, label,
}: PanelProps & { label?: string }) {
  return (
    <ColorPopover trigger={
      <button type="button" className="color-trigger" title={label ? `Pick ${label}` : "Pick color"}>
        <span className="color-trigger-swatch" style={{ background: value }} />
        <span className="color-trigger-hex">{value}</span>
      </button>
    }>
      <ColorPanel value={value} onChange={onChange} onCommit={onCommit} />
    </ColorPopover>
  );
}

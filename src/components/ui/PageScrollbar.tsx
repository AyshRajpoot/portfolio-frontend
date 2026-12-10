import { useEffect, useRef, useState } from "react";

/**
 * Custom page scrollbar with a soft animated glow.
 * Native scrollbar thumbs cannot be animated reliably in Chrome, so this
 * overlays a styled rail driven by the real window scroll position.
 */
export function PageScrollbar() {
  const [track, setTrack] = useState({ visible: false, top: 0, height: 0 });
  const [active, setActive] = useState(false);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    const measure = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight;
      const view = window.innerHeight;
      const max = Math.max(0, total - view);
      const height = Math.max(46, Math.min(view, (view / Math.max(total, 1)) * view));
      const top = max > 0 ? (window.scrollY / max) * (view - height) : 0;
      setTrack({ visible: max > 4, top, height });
    };

    const onScroll = () => {
      measure();
      setActive(true);
      if (idle.current) clearTimeout(idle.current);
      idle.current = setTimeout(() => setActive(false), 700);
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const doc = document.documentElement;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      const fraction = Math.max(0, Math.min(1, e.clientY / window.innerHeight));
      window.scrollTo(0, fraction * max);
    };
    const onUp = () => { dragging.current = false; };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      observer.disconnect();
      if (idle.current) clearTimeout(idle.current);
    };
  }, []);

  if (!track.visible) return null;

  return (
    <div className={"page-scrollbar" + (active ? " active" : "")} aria-hidden="true">
      <div
        className="page-scrollbar-thumb"
        style={{ top: track.top, height: track.height }}
        onPointerDown={() => { dragging.current = true; }}
      />
    </div>
  );
}

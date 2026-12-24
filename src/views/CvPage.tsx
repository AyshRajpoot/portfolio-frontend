import { useEffect, useState } from "react";
import type { CvData } from "@/lib/types";
import CvView from "@/components/cv/CvView";
import { CvSkeleton } from "@/components/ui/skeletons";

// ─── CV page — public /cv route (Express API se data) ───

export default function CvPage() {
  const [cv, setCv] = useState<CvData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = "Ayesha — CV";
    let disposed = false;
    let controller: AbortController | undefined;
    let timer: number;
    async function load(retry: boolean) {
      controller = new AbortController();
      timer = window.setTimeout(() => controller?.abort(), 10000);
      try {
        const response = await fetch("/api/cv", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("CV request failed");
        const data = await response.json();
        if (!data?.cv?.contact) throw new Error("Missing CV data");
        if (!disposed) setCv(data.cv);
      } catch {
        if (disposed) return;
        window.clearTimeout(timer);
        if (retry) timer = window.setTimeout(() => void load(false), 1000);
        else setFailed(true);
        return;
      }
      window.clearTimeout(timer);
    }
    void load(true);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [attempt]);

  if (failed) return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-5 text-center text-slate-900">
      <div role="alert">
        <h1 className="text-xl font-semibold">Couldn’t load the CV</h1>
        <p className="mt-2 text-sm text-slate-600">Check your connection and try again.</p>
        <button className="mt-5 rounded-lg bg-[#102a43] px-5 py-3 text-white"
          onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>
          Try again
        </button>
      </div>
    </main>
  );

  if (!cv) {
    return <CvSkeleton />;
  }

  return <CvView cv={cv} />;
}

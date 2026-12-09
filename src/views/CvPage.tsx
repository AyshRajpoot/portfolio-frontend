import { useEffect, useState } from "react";
import type { CvData } from "@/lib/types";
import CvView from "@/components/cv/CvView";
import { CvSkeleton } from "@/components/ui/skeletons";

// ─── CV page — public /cv route (Express API se data) ───

export default function CvPage() {
  const [cv, setCv] = useState<CvData | null>(null);

  useEffect(() => {
    document.title = "Ayesha — CV";
    (async () => {
      try {
        const res = await fetch("/api/cv", { cache: "no-store" });
        const j = await res.json();
        if (res.ok) setCv(j.cv);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  if (!cv) {
    return <CvSkeleton />;
  }

  return <CvView cv={cv} />;
}

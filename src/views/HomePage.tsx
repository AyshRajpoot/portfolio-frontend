import { useSite } from "@/context/SiteContext";
import Portfolio from "@/components/portfolio/Portfolio";
import { PortfolioSkeleton } from "@/components/ui/skeletons";

// ─── Home — public portfolio (live data, 15s polling SiteContext me hai) ───

export default function HomePage() {
  const { payload, error, reload } = useSite();

  if (!payload) {
    if (error) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#07111f] p-6 text-center text-white">
          <div className="max-w-md">
            <h1 className="text-2xl font-semibold">Portfolio unavailable</h1>
            <p className="mt-2 text-sm text-slate-300">The frontend cannot reach the backend API. Check the deployed backend URL and CORS settings.</p>
            <button type="button" onClick={reload} className="mt-5 rounded-xl border border-blue-400 px-5 py-2 text-sm font-semibold text-blue-300">Try again</button>
          </div>
        </main>
      );
    }
    return <PortfolioSkeleton />;
  }

  return <Portfolio payload={payload} />;
}

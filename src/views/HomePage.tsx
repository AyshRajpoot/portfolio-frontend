import { useSite } from "@/context/SiteContext";
import Portfolio from "@/components/portfolio/Portfolio";
import { PortfolioSkeleton } from "@/components/ui/skeletons";

// ─── Home — public portfolio (live data, 15s polling SiteContext me hai) ───

export default function HomePage() {
  const { payload } = useSite();

  if (!payload) {
    return <PortfolioSkeleton />;
  }

  return <Portfolio payload={payload} />;
}

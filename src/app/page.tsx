import { Suspense } from "react";
import HomeContent from "./home-feed";

export default function Home({ searchParams }: { searchParams: Promise<{ category?: string; sort?: string; page?: string }> }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading feed...</div>}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}




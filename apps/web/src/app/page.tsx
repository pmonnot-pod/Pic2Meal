"use client";

import { useLatestPlan } from "../lib/hooks";
import { PlanDisplay } from "../components/PlanDisplay";

export default function HomePage() {
  const { data, isLoading, isError, error } = useLatestPlan();

  if (isLoading) {
    return (
      <main className="bg-slate-50 min-h-screen">
        <div className="max-w-2xl mx-auto px-4 py-16">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-10 bg-slate-200 rounded" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="bg-slate-50 min-h-screen">
        <div className="max-w-2xl mx-auto px-4 py-16">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <p className="text-red-800">Failed to load latest plan: {error instanceof Error ? error.message : String(error)}</p>
          </div>
        </div>
      </main>
    );
  }

  const project = (data as any)?.project;
  const meals = (data as any)?.meals ?? [];

  return (
    <PlanDisplay
      title={project?.title || "Latest Plan"}
      subtitle={project?.rationale || "Your most recent meal plan"}
      icon="📋"
      project={project}
      meals={meals}
      showActionButtons
      projectId={project?.id}
    />
  );
}



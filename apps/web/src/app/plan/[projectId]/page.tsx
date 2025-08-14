"use client";
// Plan Overview page for a specific project; uses shared PlanDisplay component
import { useProject } from "../../../lib/hooks";
import { PlanDisplay } from "../../../components/PlanDisplay";

export default function ProjectOverviewPage({ params }: { params: { projectId: string }}) {
  const { data, isLoading } = useProject(params.projectId);
  const meals = data?.meals ?? [];
  const projectId = data?.project?.id ?? params.projectId;
  const p = data?.project ?? {} as any;
  
  if (isLoading) return <div className="p-6">Loading…</div>;
  
  const createdFmt = p.created_at ? new Date(p.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: '2-digit' }) : '';
  
  return (
    <PlanDisplay
      title={p.title ?? 'Plan Overview'}
      subtitle={`${p.meals_count ?? meals.length} meals • Created ${createdFmt}`}
      icon="📋"
      project={p}
      meals={meals}
      showCreateButton={false}
      showActionButtons={true}
      projectId={projectId}
    />
  );
}



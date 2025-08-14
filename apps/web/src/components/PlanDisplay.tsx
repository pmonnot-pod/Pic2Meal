"use client";

import { MealCard } from "./MealCard";
import { StickyHeader } from "./StickyHeader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRenameProject, useDuplicateProject, useArchiveProject, useDeleteProject } from "../lib/hooks";
import { useState, useEffect, useRef } from "react";
import { Edit, Trash2, Copy, Archive, Clipboard } from "lucide-react";

interface PlanDisplayProps {
  title: string;
  subtitle: string;
  icon: string;
  project: any;
  meals: any[];
  showCreateButton?: boolean;
  showActionButtons?: boolean;
  projectId?: string;
}

export function PlanDisplay({ 
  title, 
  subtitle, 
  icon, 
  project, 
  meals, 
  showCreateButton = false,
  showActionButtons = false,
  projectId
}: PlanDisplayProps) {
  const router = useRouter();
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);
  const rename = useRenameProject();
  const duplicate = useDuplicateProject();
  const archive = useArchiveProject();
  const del = useDeleteProject();

  // Close overflow menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (overflowRef.current && !overflowRef.current.contains(event.target as Node)) {
        setShowOverflowMenu(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleRename = () => {
    const t = prompt('New title', project?.title);
    if (t && projectId) {
      rename.mutate({ id: projectId, title: t });
    }
    setShowOverflowMenu(false);
  };

  const handleDuplicate = () => {
    if (projectId) {
      duplicate.mutate(projectId, {
        onSuccess: (res: any) => {
          const id = res?.project?.id;
          if (id) router.push(`/plan/${id}`);
        }
      });
    }
    setShowOverflowMenu(false);
  };

  const handleArchive = () => {
    if (projectId) {
      archive.mutate({ id: projectId, archived: true });
    }
    setShowOverflowMenu(false);
  };

  const handleDelete = () => {
    if (projectId && confirm('Delete this plan?')) {
      del.mutate(projectId);
    }
    setShowOverflowMenu(false);
  };

  return (
    <main className="bg-slate-50 min-h-screen">
      <StickyHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
      >
        {showCreateButton && (
          <Link 
            href="/capture" 
            className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            title="Create New Meal Plan"
          >
            <span className="text-lg font-semibold">+</span>
          </Link>
        )}
        
        {showActionButtons && (
          <div className="relative" ref={overflowRef}>
            {/* Overflow Button */}
            <button
              onClick={() => setShowOverflowMenu(!showOverflowMenu)}
              className="inline-flex items-center justify-center w-10 h-10 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-700 rounded-lg border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-200 focus:outline-none"
              title="More Options"
            >
              <span className="text-lg font-medium">⋯</span>
            </button>

            {/* Overflow Menu */}
            {showOverflowMenu && (
              <div className="absolute right-0 top-12 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                <button
                  onClick={handleRename}
                  className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3"
                >
                  <Edit className="w-4 h-4" />
                  Rename Plan
                </button>
                <button
                  onClick={handleDuplicate}
                  className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3"
                >
                  <Copy className="w-4 h-4" />
                  Duplicate Plan
                </button>
                <button
                  onClick={handleArchive}
                  className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3"
                >
                  <Archive className="w-4 h-4" />
                  Archive Plan
                </button>
                <div className="border-t border-slate-200">
                  <button
                    onClick={handleDelete}
                    className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-3"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Plan
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </StickyHeader>

      {/* Plan Overview */}
      {project && (
        <div className="bg-white border-b border-slate-200 px-4 py-6">
          <div className="max-w-2xl mx-auto">
            {/* Badges Section */}
            <div className="flex flex-wrap gap-3 mb-4">
              {/* Meal Count Badge */}
              <span className="px-3 py-1.5 rounded-full bg-indigo-100 text-indigo-700 text-sm font-medium border border-indigo-200">
                {meals.length} {meals.length === 1 ? 'meal' : 'meals'}
              </span>
              
              {/* Completed Meals Badge */}
              {meals.some(m => m.completed) && (
                <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium border border-emerald-200">
                  {meals.filter(m => m.completed).length} completed
                </span>
              )}
              
              {/* Cook Time Badge */}
              {project.constraints?.cook_time_cap_min && (
                <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 text-sm font-medium border border-amber-200">
                  ≤{project.constraints.cook_time_cap_min}m cook time
                </span>
              )}
              
              {/* Servings Badge */}
              {project.constraints?.servings && (
                <span className="px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-sm font-medium border border-blue-200">
                  {project.constraints.servings} {project.constraints.servings === 1 ? 'serving' : 'servings'}
                </span>
              )}
              
              {/* Diet Preferences Badges */}
              {(project.constraints?.diet?.length ? project.constraints.diet : []).map((d: string, i: number) => (
                <span key={`diet-${i}`} className="px-3 py-1.5 rounded-full bg-purple-100 text-purple-700 text-sm font-medium border border-purple-200">
                  {d.replace(/_/g, ' ')}
                </span>
              ))}
              
              {/* Allergen Avoidance Badges */}
              {(project.constraints?.allergens_blocked?.length ? project.constraints.allergens_blocked : []).map((a: string, i: number) => (
                <span key={`alg-${i}`} className="px-3 py-1.5 rounded-full bg-red-100 text-red-700 text-sm font-medium border border-red-200">
                  no {a}
                </span>
              ))}
            </div>
            
            {/* Rationale Section */}
            {project.rationale && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-5 h-5 bg-slate-400 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-white text-xs">💡</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-slate-900 mb-1">Why this plan?</h3>
                    <p className="text-sm text-slate-700 leading-relaxed">{project.rationale}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Meal Cards */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="space-y-3">
          {meals.map((meal: any) => (
            <MealCard 
              key={meal.id} 
              title={meal.title} 
              minutes={meal.total_minutes} 
              servings={meal.servings} 
              kcal={meal.kcal} 
              protein={meal.protein_g} 
              href={`/plan/${projectId || project?.id || 'latest'}/meal/${meal.id}`} 
              completed={meal.completed}
              projectId={projectId || project?.id}
              mealId={meal.id}
            />
          ))}
          {meals.length === 0 && (
            <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-slate-200">
              <div className="text-6xl mb-4">📋</div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">No Meals Found</h2>
              <p className="text-slate-600">This plan doesn't have any meals yet.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

"use client";
// Meal Detail: fetches full meal payload, renders quick facts and tabbed content
import { useMealDetail, useMarkMealCompleted } from "../../../../../lib/hooks";
import Link from "next/link";
import { Tabs } from "./tabs";
import { VoiceOverButton } from "../../../../../components/VoiceOverButton";
import { Clock, Flame, Users, Timer, Check, Circle } from "lucide-react";

export default function MealDetailPage({ params }: { params: { projectId: string; mealId: string }}) {
  const { data, isLoading } = useMealDetail(params.projectId, params.mealId);
  const markCompleted = useMarkMealCompleted();
  
  if (isLoading) return (
    <main className="bg-slate-50 min-h-screen">
      <div className="max-w-2xl mx-auto p-6">
        <div className="flex items-center justify-center py-20">
          <div className="text-lg text-slate-600">Loading meal details...</div>
        </div>
      </div>
    </main>
  );
  
  const m = data?.meal;
  if (!m) return (
    <main className="bg-slate-50 min-h-screen">
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <p className="text-red-800">Meal not found</p>
        </div>
      </div>
    </main>
  );

  const handleCompletionToggle = () => {
    markCompleted.mutate({ 
      projectId: params.projectId, 
      mealId: params.mealId, 
      completed: !m.completed 
    });
  };

  return (
    <main className="bg-slate-50 min-h-screen">
      {/* Sticky Header with Back Navigation */}
      <div className="sticky top-0 z-[60] bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link 
              href="/" 
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <div className="w-8 h-8 bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center">
                <span className="text-slate-600">←</span>
              </div>
              <span className="text-sm font-medium">Back to Plan</span>
            </Link>
            
            {/* Completion Toggle Button */}
            <button
              onClick={handleCompletionToggle}
              className={`flex-shrink-0 w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-all duration-200 ${
                m.completed 
                  ? 'bg-emerald-500 border-emerald-600 text-white shadow-lg hover:shadow-xl' 
                  : 'bg-white border-slate-300 hover:border-emerald-400 hover:shadow-md hover:bg-emerald-50'
              }`}
              title={m.completed ? "Mark as incomplete" : "Mark as completed"}
            >
              {m.completed ? <Check className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Hero Section */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className={`text-3xl font-bold text-slate-900 leading-tight ${m.completed ? 'line-through text-slate-500' : ''}`}>
                {m.title}
              </h1>
              {m.completed && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-5 h-5 bg-emerald-100 rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-emerald-600" />
                  </div>
                  <span className="text-sm font-medium text-emerald-700">Completed</span>
                </div>
              )}
            </div>
            
            {/* Voice-Over Button - Right of Title */}
            <div className="ml-4">
              <VoiceOverButton meal={m} ingredients={data?.ingredients} />
            </div>
          </div>
          
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Clock className="w-6 h-6 text-indigo-600" />
              <div>
                <div className="text-sm text-slate-600">Prep Time</div>
                <div className="font-semibold text-slate-900">{m.prep_minutes}m</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Flame className="w-6 h-6 text-orange-600" />
              <div>
                <div className="text-sm text-slate-600">Cook Time</div>
                <div className="font-semibold text-slate-900">{m.cook_minutes}m</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Users className="w-6 h-6 text-emerald-600" />
              <div>
                <div className="text-sm text-slate-600">Servings</div>
                <div className="font-semibold text-slate-900">{m.servings}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Timer className="w-6 h-6 text-purple-600" />
              <div>
                <div className="text-sm text-slate-600">Total Time</div>
                <div className="text-slate-900">{m.total_minutes}m</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Section */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <Tabs meal={m} ingredients={data?.ingredients} />
        </div>
      </div>
      
      {/* Completion Status - Floating and Sticky at Bottom */}
      {m.completed && (
        <div className="fixed bottom-20 left-4 right-4 z-50 bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-emerald-800">
                Meal completed successfully!
              </p>
              <p className="text-xs text-emerald-600 mt-1">
                This meal has been marked as completed in your plan.
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}



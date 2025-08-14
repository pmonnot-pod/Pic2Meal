// Mobile-optimized compact meal summary card with quick badges; links to Meal Detail
import Link from "next/link";
import { useMarkMealCompleted } from "../lib/hooks";
import { Clock, Users, Flame, Dumbbell, Check } from "lucide-react";

interface MealCardProps {
  title: string;
  minutes: number;
  servings: number;
  kcal: number;
  protein: number;
  href: string;
  completed?: boolean;
  projectId?: string;
  mealId?: string;
}

export function MealCard({ 
  title, 
  minutes, 
  servings, 
  kcal, 
  protein, 
  href, 
  completed = false,
  projectId,
  mealId
}: MealCardProps) {
  const markCompleted = useMarkMealCompleted();

  const handleCompletionToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (projectId && mealId) {
      markCompleted.mutate({ projectId, mealId, completed: !completed });
    }
  };

  const cardClasses = completed 
    ? "block w-full text-left bg-emerald-50 border border-emerald-200 rounded-xl p-6 hover:bg-emerald-100 transition-all duration-200 shadow-sm hover:shadow-md hover:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
    : "block w-full text-left bg-white border border-slate-200 rounded-xl p-6 hover:bg-slate-50 transition-all duration-200 shadow-sm hover:shadow-md hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2";

  const titleClasses = completed 
    ? "font-semibold text-lg text-emerald-900 mb-4 leading-tight line-through"
    : "font-semibold text-lg text-slate-900 mb-4 leading-tight";

  return (
    <Link 
      href={href ?? "#"} 
      className={cardClasses}
    >
      <div className="flex items-start justify-between">
        <div className={titleClasses}>{title}</div>
        {projectId && mealId && (
          <button
            onClick={handleCompletionToggle}
            className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
              completed 
                ? 'bg-emerald-500 border-emerald-600 text-white' 
                : 'bg-white border-slate-300 hover:border-emerald-400'
            }`}
            title={completed ? "Mark as incomplete" : "Mark as completed"}
          >
            {completed && <Check className="w-4 h-4" />}
          </button>
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center space-x-2">
                      <Clock className={`w-5 h-5 ${completed ? 'text-emerald-600' : 'text-indigo-600'}`} />
          <span className={`text-sm font-medium ${completed ? 'text-emerald-700' : 'text-slate-700'}`}>≤{minutes}m</span>
        </div>
        <div className="flex items-center space-x-2">
                      <Users className={`w-5 h-5 ${completed ? 'text-emerald-600' : 'text-emerald-600'}`} />
          <span className={`text-sm font-medium ${completed ? 'text-emerald-700' : 'text-slate-700'}`}>{servings} servings</span>
        </div>
        <div className="flex items-center space-x-2">
                      <Flame className={`w-5 h-5 ${completed ? 'text-emerald-600' : 'text-orange-600'}`} />
          <span className={`text-sm font-medium ${completed ? 'text-emerald-700' : 'text-slate-700'}`}>{kcal} kcal</span>
        </div>
        <div className="flex items-center space-x-2">
                      <Dumbbell className={`w-5 h-5 ${completed ? 'text-emerald-600' : 'text-purple-600'}`} />
          <span className={`text-sm font-medium ${completed ? 'text-emerald-700' : 'text-slate-700'}`}>{protein}g protein</span>
        </div>
      </div>
    </Link>
  );
}




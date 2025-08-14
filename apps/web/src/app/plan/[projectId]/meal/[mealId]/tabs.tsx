"use client";
// Client-only tabs for Meal Detail: Recipe / Ingredients / Macros
import { useState } from "react";
import { Flame, Dumbbell, Wheat, CircleDot } from "lucide-react";

export function Tabs({ meal, ingredients }: any) {
  const [tab, setTab] = useState<"recipe"|"ingredients"|"macros">("recipe");
  
  return (
    <div>
      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200">
        {(["recipe","ingredients","macros"] as const).map(k => (
          <button 
            key={k} 
            onClick={()=>setTab(k)} 
            className={`px-6 py-4 text-sm font-medium transition-all duration-200 ${
              tab===k
                ? "text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            {k[0].toUpperCase()+k.slice(1)}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      <div className="p-6">
        {tab==="recipe" && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Cooking Instructions</h3>
            <ol className="space-y-4">
              {(Array.isArray(meal.steps) ? meal.steps : []).map((s:string, i:number) => (
                <li key={i} className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 border border-indigo-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-indigo-700">{i + 1}</span>
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="text-slate-700 leading-relaxed">{s}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
        
        {tab==="ingredients" && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Ingredients</h3>
            <div className="grid gap-6">
              <Group title="On Hand" items={ingredients.on_hand} status="available" />
              <Group title="Staples" items={ingredients.staples} status="staples" />
              <Group title="Missing" items={ingredients.missing} status="missing" />
            </div>
          </div>
        )}
        
        {tab==="macros" && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Nutritional Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <Badge label="Calories" value={meal.macros.kcal} unit="kcal" icon="🔥" color="orange" />
              <Badge label="Protein" value={meal.macros.protein_g} unit="g" icon="💪" color="purple" />
              <Badge label="Carbs" value={meal.macros.carbs_g} unit="g" icon="🌾" color="emerald" />
              <Badge label="Fat" value={meal.macros.fat_g} unit="g" icon="🥑" color="amber" />
            </div>
            <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-sm text-slate-600 text-center">
                Estimates computed from catalog per serving
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Renders a labeled list of ingredient lines with amounts/units
function Group({ title, items, status }: any) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'emerald';
      case 'staples': return 'blue';
      case 'missing': return 'amber';
      default: return 'slate';
    }
  };
  
  const color = getStatusColor(status);
  
  return (
    <section className="bg-slate-50 rounded-lg p-4 border border-slate-200">
      <h4 className={`font-semibold text-${color}-800 mb-3 flex items-center gap-2`}>
        <div className={`w-2 h-2 bg-${color}-500 rounded-full`}></div>
        {title}
      </h4>
      {items.length === 0 ? (
        <div className="text-slate-500 text-sm italic">None required</div>
      ) : (
        <ul className="space-y-2">
          {items.map((i:any) => (
            <li key={i.ingredient_id} className="flex items-center justify-between p-2 bg-white rounded border border-slate-200">
              <span className="text-slate-700 font-medium">{i.display_name}</span>
              <span className="text-sm text-slate-600 bg-slate-100 px-2 py-1 rounded">
                {i.amount} {i.unit}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Enhanced metric badge used in Macros tab
function Badge({ label, value, unit, icon, color }: any) {
  return (
    <div className={`bg-${color}-50 border border-${color}-200 rounded-lg p-4 text-center`}>
      <div className="mb-2 flex justify-center">
        {icon === "🔥" && <Flame className="w-8 h-8 text-orange-600" />}
        {icon === "💪" && <Dumbbell className="w-8 h-8 text-purple-600" />}
        {icon === "🌾" && <Wheat className="w-8 h-8 text-emerald-600" />}
        {icon === "🥑" && <CircleDot className="w-8 h-8 text-amber-600" />}
      </div>
      <div className="text-2xl font-bold text-slate-900 mb-1">{value}</div>
      <div className="text-sm text-slate-600">{label}</div>
      <div className="text-xs text-slate-500">{unit}</div>
    </div>
  );
}



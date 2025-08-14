"use client";
// Mobile-optimized All Plans: simplified list of saved Projects
import Link from "next/link";
import { useState } from "react";
import { useProjects, useRenameProject, useDeleteProject, useArchiveProject, useDuplicateProject } from "../../lib/hooks";
import { StickyHeader } from "../../components/StickyHeader";
import { Utensils, Clock, Edit, Trash2, Copy, Archive, FolderOpen, Folder } from "lucide-react";

export default function AllPlansPage() {
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { data, isLoading } = useProjects(showArchived);
  
  if (isLoading) {
    return (
      <main className="bg-slate-50 min-h-screen">
        <StickyHeader 
          title="All Plans"
          subtitle="Manage your meal plans"
          icon="📚"
        >
          <Link 
            href="/capture" 
            className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            title="Create New Meal Plan"
          >
            <span className="text-lg font-semibold">+</span>
          </Link>
        </StickyHeader>
        <div className="px-4 py-6">
          {/* Archive Toggle */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="flex items-center space-x-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <span className="text-sm font-medium text-slate-600">
                {showArchived ? "Show Active" : "Show Archived"}
              </span>
              {showArchived ? <Folder className="w-4 h-4" /> : <FolderOpen className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="text-lg text-slate-600 font-medium">Loading plans...</div>
        </div>
      </main>
    );
  }
  
  const items = data?.items ?? [];
  
  // Filter items based on search query
  const filteredItems = items.filter((p: any) =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  return (
    <main className="bg-slate-50 min-h-screen">
      <StickyHeader
        title="All Plans"
        subtitle="Manage your meal plans"
        icon="📚"
      >
        <Link 
          href="/capture" 
          className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all duration-200 transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          title="Create New Meal Plan"
        >
          <span className="text-lg font-semibold">+</span>
        </Link>
      </StickyHeader>
      
      <div className="px-4 py-6">
        {/* Archive Toggle */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setShowArchived(!showArchived)}
            className="flex items-center space-x-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <span className="text-sm font-medium text-slate-600">
              {showArchived ? "Show Active" : "Show Archived"}
            </span>
            {showArchived ? <Folder className="w-4 h-4" /> : <FolderOpen className="w-4 h-4" />}
          </button>
        </div>
        
        {/* Search Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="Search plans by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-12 pr-4 border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 text-slate-900 placeholder-slate-500"
            />
            <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>
        
        {/* Plans List */}
        <div className="space-y-3">
          {filteredItems.map((p: any) => (
            <ProjectRow key={p.id} p={p} showArchived={showArchived} />
          ))}
          {filteredItems.length === 0 && (
            <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-slate-200">
              <div className="text-6xl mb-4">📋</div>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">
                {searchQuery 
                  ? "No plans found" 
                  : showArchived 
                    ? "No archived plans yet" 
                    : "No meal plans yet"
                }
              </h2>
              <p className="text-slate-600 mb-6 text-base leading-relaxed">
                {searchQuery 
                  ? `No plans found matching "${searchQuery}"` 
                  : showArchived 
                    ? "When you archive plans, they'll appear here for easy access" 
                    : "Create your first meal plan in just a few minutes"
                }
              </p>
              {!showArchived && !searchQuery && (
                <div className="space-y-3">
                  <Link 
                    href="/capture" 
                    className="inline-flex items-center justify-center w-full px-6 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    <span className="mr-2">✨</span>
                    Create Your First Plan
                  </Link>
                  
                  <div className="text-sm text-slate-500 leading-relaxed">
                    Quick photo capture • Smart ingredient detection • Personalized meal suggestions
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function ProjectRow({ p, showArchived }: any) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(p.title as string);
  const rename = useRenameProject();
  const del = useDeleteProject();
  const archive = useArchiveProject();
  const duplicate = useDuplicateProject();

  // Close menu when mutation succeeds
  if (duplicate.isSuccess && menuOpen) setMenuOpen(false);

  async function saveTitle() {
    await rename.mutateAsync({ id: p.id, title });
    setEditing(false);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 hover:border-slate-300">
      <div className="flex items-center gap-3">
        {editing ? (
          <div className="flex-1">
            <input 
              className="w-full h-10 border border-slate-300 rounded-lg px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-900" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveTitle()}
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <button 
                onClick={saveTitle} 
                className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Save
              </button>
              <button 
                onClick={() => { setTitle(p.title); setEditing(false); }} 
                className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <Link href={`/plan/${p.id}`} className="flex-1 block hover:bg-slate-50 transition-colors p-2 -m-2 rounded-lg">
            <div className="font-semibold text-lg text-slate-900 mb-2 leading-tight">{p.title}</div>
            
            {/* Essential info only */}
            <div className="flex items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1">
                              <Utensils className="w-4 h-4 text-indigo-600" />
              {p.meals_count} meals
              </span>
              {!!p.constraints?.cook_time_cap_min && (
                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4 text-emerald-600" />
                ≤{p.constraints.cook_time_cap_min}m
                </span>
              )}
              <span className="text-slate-500">
                {new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
            </div>
          </Link>
        )}
        
        {/* Simplified Action Menu */}
        <div className="relative self-start" onClick={e => e.stopPropagation()}>
          <button 
            type="button" 
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); }} 
            className="inline-flex items-center justify-center w-10 h-10 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-700 rounded-lg border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-200 focus:outline-none" 
            aria-haspopup="menu" 
            aria-expanded={menuOpen} 
            aria-label="Project actions"
            title="More Options"
          >
            <span className="text-lg font-medium">⋯</span>
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 top-12 w-48 border border-slate-200 rounded-xl bg-white shadow-lg z-50 overflow-hidden" onClick={e => e.stopPropagation()}>
              <button 
                type="button" 
                role="menuitem" 
                className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3" 
                onClick={(e) => { e.stopPropagation(); setEditing(true); setMenuOpen(false); }}
              >
                <Edit className="w-4 h-4" />
                Rename
              </button>
              <button 
                type="button" 
                role="menuitem" 
                className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3" 
                onClick={(e) => { e.stopPropagation(); setMenuOpen(false); duplicate.mutate(p.id); }}
              >
                <Copy className="w-4 h-4" />
                Duplicate
              </button>
              {!showArchived ? (
                <button 
                  type="button" 
                  role="menuitem" 
                  className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3" 
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); archive.mutate({ id: p.id, archived: true }); }}
                >
                  <Archive className="w-4 h-4" />
                  Archive
                </button>
              ) : (
                <button 
                  type="button" 
                  role="menuitem" 
                  className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3" 
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); archive.mutate({ id: p.id, archived: false }); }}
                >
                  <FolderOpen className="w-4 h-4" />
                  Unarchive
                </button>
              )}
              <div className="border-t border-slate-200">
                <button 
                  type="button" 
                  role="menuitem" 
                  className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-3" 
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); del.mutate(p.id); }}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}



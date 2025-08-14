// Typed React Query hooks backed by the API client
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

// Fetch summary for the Latest Plan screen
export function useLatestPlan() {
  const query = useQuery({ 
    queryKey: ["latest-plan"], 
    queryFn: async () => {
      console.log("🔍 useLatestPlan: Fetching latest plan...");
      const result = await api.getLatest();
      console.log("✅ useLatestPlan: Received data:", result);
      return result;
    }
  });
  
  console.log("📊 useLatestPlan: Query state:", {
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    data: query.data
  });
  
  return query;
}

// List all projects (paginated later)
export function useProjects(archived = false) {
  return useQuery({ queryKey: ["projects", archived], queryFn: () => api.listProjects(archived) });
}

export function useRenameProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => api.renameProject(id, title),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["projects", false] });
      qc.invalidateQueries({ queryKey: ["projects", true] });
      qc.invalidateQueries({ queryKey: ["latest-plan"] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["projects", false] });
      qc.invalidateQueries({ queryKey: ["projects", true] });
      qc.invalidateQueries({ queryKey: ["latest-plan"] });
    },
  });
}

export function useArchiveProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => api.archiveProject(id, archived),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["projects", false] });
      qc.invalidateQueries({ queryKey: ["projects", true] });
      qc.invalidateQueries({ queryKey: ["latest-plan"] });
    },
  });
}

export function useDuplicateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.duplicateProject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["projects", false] });
      qc.invalidateQueries({ queryKey: ["projects", true] });
    },
  });
}

// Fetch a specific project overview by ID
export function useProject(projectId: string) {
  return useQuery({ queryKey: ["project", projectId], queryFn: () => api.getProject(projectId), enabled: !!projectId });
}

// Fetch full details for one meal route
export function useMealDetail(projectId: string, mealId: string) {
  return useQuery({ queryKey: ["meal", projectId, mealId], queryFn: () => api.getMealDetail(projectId, mealId), enabled: !!projectId && !!mealId });
}

// POST /capture/detect (multipart)
export function useDetect() {
  return useMutation({ mutationFn: api.detect });
}

// POST /projects (plan generation)
export function useGenerate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createProject,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["latest-plan"] }),
  });
}

// GET /profile (user constraints)
export function useProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: api.getProfile });
}

// PATCH /profile (user constraints)
export function usePatchProfile() {
  const qc = useQueryClient();
  return useMutation({ 
    mutationFn: api.patchProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

// Mark meal as completed/incomplete
export function useMarkMealCompleted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, mealId, completed }: { projectId: string; mealId: string; completed: boolean }) => 
      api.markMealCompleted(projectId, mealId, completed),
    onMutate: async ({ projectId, mealId, completed }) => {
      // Cancel outgoing refetches
      await Promise.all([
        qc.cancelQueries({ queryKey: ["latest-plan"] }),
        qc.cancelQueries({ queryKey: ["project", projectId] }),
        qc.cancelQueries({ queryKey: ["meal", projectId, mealId] }),
      ]);

      // Snapshot previous values
      const prevLatest = qc.getQueryData(["latest-plan"]);
      const prevProject = qc.getQueryData(["project", projectId]);
      const prevMeal = qc.getQueryData(["meal", projectId, mealId]);

      // Optimistically update Latest Plan
      if (prevLatest && (prevLatest as any).meals) {
        qc.setQueryData(["latest-plan"], (data: any) => ({
          ...data,
          meals: (data.meals || []).map((m: any) => m.id === mealId ? { ...m, completed } : m)
        }));
      }

      // Optimistically update Project Overview
      if (prevProject && (prevProject as any).meals) {
        qc.setQueryData(["project", projectId], (data: any) => ({
          ...data,
          meals: (data.meals || []).map((m: any) => m.id === mealId ? { ...m, completed } : m)
        }));
      }

      // Optimistically update Meal Detail
      if (prevMeal && (prevMeal as any).meal) {
        qc.setQueryData(["meal", projectId, mealId], (data: any) => ({
          ...data,
          meal: { ...data.meal, completed }
        }));
      }

      // Context for rollback
      return { prevLatest, prevProject, prevMeal };
    },
    onError: (_err, { projectId, mealId }, ctx) => {
      // Rollback optimistic updates
      if (ctx?.prevLatest) qc.setQueryData(["latest-plan"], ctx.prevLatest);
      if (ctx?.prevProject) qc.setQueryData(["project", projectId], ctx.prevProject);
      if (ctx?.prevMeal) qc.setQueryData(["meal", projectId, mealId], ctx.prevMeal);
    },
    onSettled: (_data, _error, { projectId, mealId }) => {
      // Refetch to ensure server truth
      qc.invalidateQueries({ queryKey: ["latest-plan"] });
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["meal", projectId, mealId] });
    },
  });
}



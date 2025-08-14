// Minimal API client for the web app. Uses a simple fetch wrapper and JSON base URL.
const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/v1";

// Generic JSON fetch helper
async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BASE}${path}`;
  console.log(`🌐 API Request: ${init?.method || 'GET'} ${url}`);
  
  // Only set Content-Type for requests that actually send a body.
  // Use Headers to merge types safely for HeadersInit.
  const hasBody = typeof init?.body !== "undefined" && init?.body !== null;
  const headers = new Headers(init?.headers as HeadersInit | undefined);
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(url, {
    ...init,
    headers,
  });
  
  console.log(`📡 API Response: ${res.status} ${res.statusText}`);
  
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export const api = {
  // Project list + detail endpoints
  listProjects: (archived = false) => http<any>(`/projects${archived?"?archived=true":""}`),
  renameProject: (id: string, title: string) => http<any>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }),
  deleteProject: (id: string) => fetch(`${BASE}/projects/${id}`, { method: "DELETE" }).then(r=>{ if(!r.ok && r.status!==204) throw new Error(`${r.status}`); return; }),
  archiveProject: (id: string, archived: boolean) => http<any>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify({ archived }) }),
  // Use raw fetch to avoid sending Content-Type: application/json with an empty body
  duplicateProject: (id: string) => fetch(`${BASE}/projects/${id}/duplicate`, { method: "POST" }).then(async r=>{ if(!r.ok) throw new Error(`${r.status}`); return r.json(); }),
  getLatest: () => http<any>("/projects/latest"),
  getProject: (id: string) => http<any>(`/projects/${id}`),
  getMealDetail: (projectId: string, mealId: string) => http<any>(`/projects/${projectId}/meals/${mealId}`),
  // Mark meal as completed/incomplete
  markMealCompleted: (projectId: string, mealId: string, completed: boolean) => http<any>(`/projects/${projectId}/meals/${mealId}`, { method: "PATCH", body: JSON.stringify({ completed }) }),
  detect: async (files: { fridge?: File; pantry?: File; freezer?: File }) => {
    // Multipart upload for capture/detect Option A (server handles binaries)
    const fd = new FormData();
    if (files.fridge) fd.append("fridge", files.fridge);
    if (files.pantry) fd.append("pantry", files.pantry);
    if (files.freezer) fd.append("freezer", files.freezer);
    const res = await fetch(`${BASE}/capture/detect`, { method: "POST", body: fd });
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
  },
  // Generate a new plan (Project)
  createProject: (body: any) => http<any>("/projects", { method: "POST", body: JSON.stringify(body) }),
  // Get user profile (constraints)
  getProfile: () => http<any>("/profile"),
  // Update user preferences (constraints)
  patchProfile: (body: any) => http<any>("/profile", { method: "PATCH", body: JSON.stringify(body) }),
};



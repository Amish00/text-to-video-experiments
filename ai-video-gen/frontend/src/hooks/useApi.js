// src/hooks/useApi.js
// All API calls to the Flask backend

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function apiHealth() {
  const r = await fetch(`${BASE}/api/health`);
  return r.json();
}

export async function apiModels() {
  const r = await fetch(`${BASE}/api/models`);
  return r.json();
}

export async function apiGenerate(params) {
  const r = await fetch(`${BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return r.json();
}

export async function apiGetJob(jobId) {
  const r = await fetch(`${BASE}/api/job/${jobId}`);
  return r.json();
}

export async function apiListJobs() {
  const r = await fetch(`${BASE}/api/jobs`);
  return r.json();
}

export async function apiDeleteJob(jobId) {
  const r = await fetch(`${BASE}/api/job/${jobId}`, { method: "DELETE" });
  return r.json();
}

export function videoUrl(jobId) {
  return `${BASE}/api/video/${jobId}`;
}

export function downloadUrl(jobId, name) {
  return `${BASE}/api/download/${jobId}?name=${encodeURIComponent(name)}`;
}

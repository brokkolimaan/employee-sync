export async function connectPlatform(payload: {
  baseUrl: string; username: string; password: string; insecure: boolean;
}) {
  const res = await fetch('/api/platform/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
  return res.json();
}

export async function fetchEmployees() {
  const res = await fetch('/api/platform/employees');
  if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
  return res.json();
}

export async function runMatch(file?: File | null) {
  const form = new FormData();
  if (file) form.append('file', file);
  const res = await fetch('/api/match', { method: 'POST', body: form });
  if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
  return res.json();
}

export async function runSync(file?: File | null) {
  const form = new FormData();
  if (file) form.append('file', file);
  const res = await fetch('/api/sync', { method: 'POST', body: form });
  if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
  return res.json();
}

export async function fetchMapping() {
  const res = await fetch('/api/mapping');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
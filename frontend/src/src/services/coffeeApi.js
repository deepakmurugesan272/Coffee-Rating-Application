const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export function sortByVotes(list) {
  return [...list].sort((a, b) => b.votes - a.votes || a.id - b.id);
}

export async function fetchCoffees() {
  const res = await fetch(`${API_BASE}/items`);
  if (!res.ok) {
    throw new Error(`Failed to load coffees (HTTP ${res.status})`);
  }
  const data = await res.json();
  return sortByVotes(data);
}

export async function voteForCoffee(id) {
  const res = await fetch(`${API_BASE}/items/${id}/vote`, {
    method: "POST",
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || `Vote failed (HTTP ${res.status})`);
  }

  return res.json();
}

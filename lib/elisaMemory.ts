export type ElisaMemoryEntry = {
  id: string;
  text: string;
  speaker: "you" | "elisa";
  createdAt: number;
};

const DB_NAME = "elisa-local-memory";
const STORE = "conversation";

function openMemoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open Elisa memory"));
  });
}

async function saveLocalMemory(text: string, speaker: "you" | "elisa") {
  const clean = text.trim();
  if (!clean) return;
  const db = await openMemoryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ id: `${Date.now()}-${crypto.randomUUID()}`, text: clean, speaker, createdAt: Date.now() } satisfies ElisaMemoryEntry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save memory"));
  });
  db.close();
}

async function getLocalMemories(limit = 40): Promise<ElisaMemoryEntry[]> {
  const db = await openMemoryDb();
  const rows = await new Promise<ElisaMemoryEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => resolve((request.result as ElisaMemoryEntry[]).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit));
    request.onerror = () => reject(request.error ?? new Error("Could not read Elisa memory"));
  });
  db.close();
  return rows;
}

/* v37: persistent memory. Neon (server-side, via /api/memory) is the primary store so
   memories survive refreshes and devices. The browser archive is a fallback only,
   used when the database is not configured or unreachable. */
export async function saveElisaMemory(text: string, speaker: "you" | "elisa") {
  const clean = text.trim();
  if (!clean) return;
  const id = `${Date.now()}-${crypto.randomUUID()}`;
  try {
    const res = await fetch("/api/memory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, text: clean, speaker }),
    });
    if (res.ok) return;
  } catch {
    // network error: fall through to the local archive
  }
  await saveLocalMemory(clean, speaker);
}

export async function getElisaMemories(limit = 40): Promise<ElisaMemoryEntry[]> {
  try {
    const res = await fetch(`/api/memory?limit=${limit}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { memories?: ElisaMemoryEntry[] };
      if (Array.isArray(data.memories)) return data.memories.slice(0, limit);
    }
  } catch {
    // fall through to the local archive
  }
  return getLocalMemories(limit);
}

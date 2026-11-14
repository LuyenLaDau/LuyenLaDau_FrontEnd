const DATABASE = "lld-cv-drafts";
const STORE = "drafts";
const LIFETIME = 30 * 60 * 1000;
const MAX_DRAFTS = 3;

export interface CvDraftInput { file: File; targetRole: string; jobDescription: string }
export interface CvDraft extends CvDraftInput { id: string; expiresAt: number }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("Temporary file storage is unavailable")); return; }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE, { keyPath: "id" }); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Temporary file storage is busy"));
  });
}

async function transaction<T>(action: (store: IDBObjectStore, result: (value: T) => void) => void): Promise<T> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE, "readwrite");
    let value: T;
    tx.oncomplete = () => { database.close(); resolve(value); };
    tx.onabort = () => { database.close(); reject(tx.error || new Error("Temporary file storage failed")); };
    tx.onerror = () => { /* The abort handler reports the transaction error. */ };
    try { action(tx.objectStore(STORE), result => { value = result; }); }
    catch (error) { tx.abort(); reject(error); }
  });
}

export function saveCvDraft(input: CvDraftInput, existingId?: string): Promise<string> {
  const id = existingId || crypto.randomUUID();
  return transaction((store, result) => {
    const request = store.getAll();
    request.onsuccess = () => {
      const drafts = (request.result as CvDraft[]).filter(draft => draft.id !== id).sort((a, b) => b.expiresAt - a.expiresAt);
      let retained = 0;
      for (const draft of drafts) {
        if (draft.expiresAt <= Date.now() || retained >= MAX_DRAFTS - 1) store.delete(draft.id);
        else retained++;
      }
      store.put({ ...input, id, expiresAt: Date.now() + LIFETIME } satisfies CvDraft);
      result(id);
    };
  });
}

export function loadCvDraft(id: string): Promise<CvDraft | null> {
  return transaction((store, result) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const draft = request.result as CvDraft | undefined;
      if (!draft || draft.expiresAt <= Date.now()) {
        if (draft) store.delete(id);
        result(null);
      } else result(draft);
    };
  });
}

export function deleteCvDraft(id: string): Promise<void> {
  return transaction((store, result) => { store.delete(id); result(undefined); });
}

export function clearCvDrafts(): Promise<void> {
  return transaction((store, result) => { store.clear(); result(undefined); });
}

import { ExportPayload, Note, Topic } from '../types';

const DB_NAME = 'udemy_notes_atlas_db';
const DB_VERSION = 1;
const TOPICS_STORE = 'topics';
const NOTES_STORE = 'notes';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TOPICS_STORE)) {
        db.createObjectStore(TOPICS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(NOTES_STORE)) {
        const noteStore = db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
        noteStore.createIndex('topicId', 'topicId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllTopics(): Promise<Topic[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TOPICS_STORE, 'readonly');
    const req = tx.objectStore(TOPICS_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as Topic[]).sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveTopic(topic: Topic): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TOPICS_STORE, 'readwrite');
    tx.objectStore(TOPICS_STORE).put(topic);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteTopicAndNotes(topicId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([TOPICS_STORE, NOTES_STORE], 'readwrite');
    tx.objectStore(TOPICS_STORE).delete(topicId);

    const noteStore = tx.objectStore(NOTES_STORE);
    const index = noteStore.index('topicId');
    const req = index.getAllKeys(topicId);
    req.onsuccess = () => {
      for (const key of req.result) {
        noteStore.delete(key);
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllNotes(): Promise<Note[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NOTES_STORE, 'readonly');
    const req = tx.objectStore(NOTES_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as Note[]).sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveNote(note: Note): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NOTES_STORE, 'readwrite');
    tx.objectStore(NOTES_STORE).put(note);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteNote(noteId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NOTES_STORE, 'readwrite');
    tx.objectStore(NOTES_STORE).delete(noteId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function exportAllData(): Promise<ExportPayload> {
  const [topics, notes] = await Promise.all([getAllTopics(), getAllNotes()]);
  return {
    version: 1,
    exportedAt: Date.now(),
    topics,
    notes,
  };
}

export async function importAllData(payload: ExportPayload): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([TOPICS_STORE, NOTES_STORE], 'readwrite');
    const topicStore = tx.objectStore(TOPICS_STORE);
    const noteStore = tx.objectStore(NOTES_STORE);

    for (const topic of payload.topics || []) {
      topicStore.put(topic);
    }
    for (const note of payload.notes || []) {
      noteStore.put(note);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

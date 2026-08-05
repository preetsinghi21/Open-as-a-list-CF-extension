const DB_NAME = 'cf_problem_pack_db';
const DB_VERSION = 1;
const STORE_NAME = 'problem_statements';

class ProblemCacheDB {
  constructor() {
    this.db = null;
    this.initPromise = null;
  }

  init() {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        console.warn("IndexedDB not available, caching will be disabled.");
        resolve(false);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = (event) => {
        console.error("IndexedDB error:", event.target.error);
        resolve(false);
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(true);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'url' });
          store.createIndex('id', 'id', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });

    return this.initPromise;
  }

  async getProblem(url) {
    const initialized = await this.init();
    if (!initialized || !this.db) return null;

    return new Promise((resolve) => {
      try {
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(url);

        request.onsuccess = (event) => {
          const result = event.target.result;
          if (result && result.html) {
            resolve(result);
          } else {
            resolve(null);
          }
        };

        request.onerror = () => resolve(null);
      } catch (err) {
        console.error("Failed to read from cache:", err);
        resolve(null);
      }
    });
  }

  async putProblem(problemRecord) {
    const initialized = await this.init();
    if (!initialized || !this.db) return false;

    return new Promise((resolve) => {
      try {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        const record = {
          url: problemRecord.url,
          id: problemRecord.id || '',
          html: problemRecord.html,
          timestamp: Date.now()
        };

        const request = store.put(record);
        request.onsuccess = () => resolve(true);
        request.onerror = () => resolve(false);
      } catch (err) {
        console.error("Failed to write to cache:", err);
        resolve(false);
      }
    });
  }

  async clearCache() {
    const initialized = await this.init();
    if (!initialized || !this.db) return false;

    return new Promise((resolve) => {
      try {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();
        request.onsuccess = () => resolve(true);
        request.onerror = () => resolve(false);
      } catch (err) {
        console.error("Failed to clear cache:", err);
        resolve(false);
      }
    });
  }
}

window.problemDB = new ProblemCacheDB();

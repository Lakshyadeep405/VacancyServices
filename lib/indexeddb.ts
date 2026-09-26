export const saveResumeToDB = (file: File): Promise<void> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("VacancyServicesDB", 1);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains("resumes")) {
        db.createObjectStore("resumes");
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const transaction = db.transaction("resumes", "readwrite");
      const store = transaction.objectStore("resumes");
      const putRequest = store.put(file, "savedResume");

      putRequest.onsuccess = () => {
        resolve();
      };
      putRequest.onerror = () => {
        reject(putRequest.error);
      };
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
};

export const getResumeFromDB = (): Promise<File | null> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("VacancyServicesDB", 1);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains("resumes")) {
        db.createObjectStore("resumes");
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains("resumes")) {
        resolve(null);
        return;
      }
      
      const transaction = db.transaction("resumes", "readonly");
      const store = transaction.objectStore("resumes");
      const getRequest = store.get("savedResume");

      getRequest.onsuccess = () => {
        resolve((getRequest.result as File) || null);
      };
      getRequest.onerror = () => {
        reject(getRequest.error);
      };
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
};

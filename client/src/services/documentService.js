import api from "./api.js";

export const listDocuments = async () => {
  const { data } = await api.get("/documents");
  return data;
};

// Sends the file. onProgress receives a number from 0 to 100.
export const uploadDocument = async (file, onProgress) => {
  const form = new FormData();
  form.append("displayName", file.name); // keeps non-English file names correct
  form.append("file", file);

  const { data } = await api.post("/documents", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 300000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });
  return data;
};

// action: "summarize" | "concepts" | "chat". Returns { conversationId, aiError }
export const startDocumentChat = async (id, action) => {
  const { data } = await api.post(`/documents/${id}/chat`, { action }, { timeout: 90000 });
  return data;
};

export const deleteDocument = async (id) => {
  const { data } = await api.delete(`/documents/${id}`);
  return data;
};
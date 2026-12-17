import api from "./api.js";

// Returns { answer, simulated, provider }
export const analyzeImage = async ({ blob, question, history }) => {
  const form = new FormData();
  form.append("question", question);
  if (history && history.length > 0) form.append("history", JSON.stringify(history));
  form.append("image", blob, "image.jpg");

  const { data } = await api.post("/images/analyze", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
  });
  return data;
};
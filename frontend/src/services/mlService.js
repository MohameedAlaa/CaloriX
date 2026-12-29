import api from "./api";

/** Foods come from the USDA table; their nutrients are per 100 g. */
const mlService = {
  searchFoods: async (q, signal, limit = 8) =>
    (await api.get("/ml/foods", { params: { q, limit }, signal })).data.results,

  /** @returns {Promise<{ predicted_category: string | null, confidence: number }>} */
  predictCategory: async (food, signal) => (await api.post("/ml/predict", food, { signal })).data,

  getSimilarFoods: async (food, signal, top_k = 3) =>
    (await api.post("/ml/similar-foods", { ...food, top_k }, { signal })).data.results,
};

export default mlService;

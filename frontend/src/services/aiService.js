import api from "./api";

const aiService = {
  /** @returns {Promise<{ suggestions: object[] }>} */
  suggestMeals: async (params) => (await api.post("/ai/suggest-meals", params)).data,

  /** @param {Blob} image JPEG, PNG, WebP or HEIC up to 10 MB */
  analyzeImage: async (image, mealType) => {
    const form = new FormData();
    form.append("file", image, image.name ?? "meal.jpg");
    if (mealType) form.append("meal_type", mealType);
    return (await api.post("/ai/analyze-image", form)).data;
  },
};

export default aiService;

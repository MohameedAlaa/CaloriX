import api from "./api";

/** Meal values are totals for the portion eaten (`portion_g`, if known). */
const mealService = {
  /** @returns {Promise<{ summary: object, meals: object[] }>} */
  getDay: async (day) => (await api.get("/meals", { params: { target_date: day } })).data,
  addMeal: async (meal) => (await api.post("/meals", meal)).data,
  updateMeal: async (id, changes) => (await api.put(`/meals/${id}`, changes)).data,
  deleteMeal: async (id) => {
    await api.delete(`/meals/${id}`);
  },
};

export default mealService;

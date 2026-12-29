import api from "./api";

const metricsService = {
  /** @param {"7D" | "30D" | "90D"} range */
  getMetrics: async (range, signal) =>
    (await api.get("/metrics", { params: { range }, signal })).data,
};

export default metricsService;

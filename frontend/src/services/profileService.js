import api from "./api";

const profileService = {
  /** Rejects with a 404 until the profile has been set up. */
  getProfile: async () => (await api.get("/profile")).data,
  saveProfile: async (data) => (await api.post("/profile", data)).data,
};

export default profileService;

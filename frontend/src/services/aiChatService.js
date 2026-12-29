import api from "./api";

const SESSIONS = "/ai-chat/sessions";

const aiChatService = {
  getSessions: async () => (await api.get(SESSIONS)).data,
  createSession: async () => (await api.post(SESSIONS, {})).data,
  getSession: async (id) => (await api.get(`${SESSIONS}/${id}`)).data,
  deleteSession: async (id) => {
    await api.delete(`${SESSIONS}/${id}`);
  },
  /** @returns {Promise<{ message: object, session: object, data_changed: boolean }>} */
  sendMessage: async (id, message) =>
    (await api.post(`${SESSIONS}/${id}/message`, { message })).data,
};

export default aiChatService;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

const state = () => ({
  user: {},
  token: null,
  couple: {},
});

const mutations = {
  setUser(state, payload) {
    state.user = payload || {};
  },
  setToken(state, payload) {
    state.token = payload || null;
  },
  setCouple(state, payload) {
    state.couple = payload || {};
  },
  clearAuth(state) {
    state.user = {};
    state.token = null;
    state.couple = {};
  },
};

const actions = {
  async register({ commit }, payload) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || "Failed to register");
      }

      if (data.user) commit("setUser", data.user);
      if (data.couple) commit("setCouple", data.couple);
      if (data.token) commit("setToken", data.token);

      return { ok: true, data };
    } catch (error) {
      console.error("register action failed:", error);
      return { ok: false, message: error?.message || "Failed to register" };
    }
  },

  async login({ commit }, payload) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || "Failed to login");
      }

      if (!data?.token) {
        throw new Error("Login succeeded but no token was returned");
      }

      commit("setToken", data.token);
      if (data.user) commit("setUser", data.user);
      if (data.couple) commit("setCouple", data.couple);

      return { ok: true, data };
    } catch (error) {
      console.error("login action failed:", error);
      return { ok: false, message: error?.message || "Failed to login" };
    }
  },

  logout({ commit }) {
    commit("clearAuth");
  },
};

const getters = {
  isAuthenticated: (state) => Boolean(state.token),
  authToken: (state) => state.token,
};

export default {
  namespaced: true,
  state,
  mutations,
  actions,
  getters,
};

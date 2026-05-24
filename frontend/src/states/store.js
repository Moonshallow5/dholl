import { createStore } from "vuex";
import createPersistedState from "vuex-persistedstate";
import SecureLSImport from "secure-ls";
import auth from "@/states/modules/auth";
import app from "@/states/modules/app";

const SecureLS = SecureLSImport?.default || SecureLSImport;
const ls = new SecureLS({ isCompression: false });

const persistedState = createPersistedState({
  paths: ["auth.token", "auth.user", "auth.couple"],
  storage: {
    getItem: (key) => ls.get(key),
    setItem: (key, value) => ls.set(key, value),
    removeItem: (key) => ls.remove(key),
  },
});

const actions = {
  register({ dispatch }, payload) {
    return dispatch("auth/register", payload);
  },
  login({ dispatch }, payload) {
    return dispatch("auth/login", payload);
  },
  logout({ dispatch }) {
    return dispatch("auth/logout");
  },
};

const getters = {
  token: (state) => state.auth.token,
  user: (state) => state.auth.user,
  couple: (state) => state.auth.couple,
};

export default createStore({
  plugins: [persistedState],
  modules: {
    auth,
    app,
  },
  actions,
  getters,
});

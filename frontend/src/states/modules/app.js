const defaultState = {
  loading: {},
  resetEmail: null,
  cache: {
    configurations: null,
    documents: null,
    analysis: null,
    reports: null,
    configPreviewData: null,
    userData: {},
  },
};

const state = () => ({ ...defaultState });

const mutations = {
  setLoading(state, payload) {
    state.loading[payload] = true;
  },
  stopLoading(state, payload) {
    state.loading[payload] = false;
  },
  clearLoading(state) {
    state.loading = {};
  },
  resetState(state) {
    Object.assign(state, defaultState);
  },
  setMainLoading(state) {
    state.loading.main = true;
  },
  clearMainLoading(state) {
    state.loading.main = false;
  },
  setResetEmail(state, email) {
    state.resetEmail = email;
  },
  clearResetEmail(state) {
    state.resetEmail = null;
  },
};

export default {
  namespaced: true,
  state,
  mutations,
};

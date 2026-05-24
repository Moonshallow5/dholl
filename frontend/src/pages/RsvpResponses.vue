<template>
  <AppNavigation>
    <v-container class="py-6" max-width="1100">
      <div class="d-flex justify-end mb-6">
        <v-btn color="primary" prepend-icon="mdi-account-plus" @click="guestDrawer = true">
          Add guest
        </v-btn>
      </div>

      <v-card-title class="poppins">Guest List</v-card-title>
      
      <v-text-field
            v-model="nameSearch"
            class="mb-4"
            density="compact"
            variant="outlined"
            hide-details
            clearable
            placeholder="Search by name..."
            prepend-inner-icon="mdi-magnify"
            style="background-color: white;"
          />
      <v-card rounded="lg">
        <v-card-text>

          <v-alert v-if="!questions.length" type="warning" variant="tonal" class="mb-4">
            No RSVP questions found yet. Create questions first.
          </v-alert>
          <v-alert v-if="!loading && total === 0 && !nameSearch.trim()" type="info" variant="tonal">
            No guests yet. Add a guest to start editing RSVP responses.
          </v-alert>
          <v-alert
            v-else-if="!loading && total === 0 && nameSearch.trim()"
            type="info"
            variant="tonal"
            class="mb-4"
          >
            No guests match "{{ nameSearch.trim() }}".
          </v-alert>

          <v-table v-if="loading || total > 0">
            <thead>
              <tr>
                <th class="table-header plus-jakarta-sans">First Name</th>
                <th class="table-header plus-jakarta-sans">Last Name</th>
                <th class="table-header plus-jakarta-sans">Email</th>
                <th class="table-header plus-jakarta-sans">Phone</th>
                <th
                  v-for="question in questions"
                  :key="`head-${question.id}`"
                  class="table-header plus-jakarta-sans"
                >
                  {{ question.title }}
                </th>
                <th class="table-header plus-jakarta-sans">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="response in responses" :key="response.id">
                <td class="table-cell">{{ response.firstName || "-" }}</td>
                <td class="table-cell">{{ response.lastName || "-" }}</td>
                <td class="table-cell">{{ response.email || "-" }}</td>
                <td class="table-cell">{{ response.phoneNumber || "-" }}</td>
                <td
                  v-for="question in questions"
                  :key="`${response.id}-${question.id}`"
                  class="table-cell"
                >
                  {{ response.answers?.[question.id] || "-" }}
                </td>
                <td class="table-cell">
                  <v-btn
                    color="primary"
                    icon="mdi-pencil"
                    size="small"
                    variant="text"
                    @click="openEditDialog(response)"
                  />
                </td>
              </tr>
            </tbody>
          </v-table>

          <div v-if="total > 0" class="d-flex justify-center mt-4">
            <v-pagination
              v-model="page"
              :length="pageCount"
              :total-visible="7"
              density="comfortable"
              rounded="circle"
            />
          </div>
        </v-card-text>
      </v-card>
    </v-container>
  </AppNavigation>

  <GuestDrawer v-model="guestDrawer" @save="addGuest" />

  <GuestRsvpEditDialog
    v-model="editDialog"
    :questions="questions"
    :response="editingResponse"
    @save="saveEditedGuest"
  />
</template>

<script>
import { mapGetters } from "vuex";
import AppNavigation from "@/components/AppNavigation.vue";
import GuestDrawer from "@/components/GuestDrawer.vue";
import GuestRsvpEditDialog from "@/components/GuestRsvpEditDialog.vue";
import {
  createRsvpResponse,
  fetchRsvpResponses,
  updateRsvpResponse,
} from "@/services/rsvpResponsesApi.js";
import {
  flattenQuestionChains,
  loadQuestionRootsHybrid,
} from "@/utils/rsvpQuestionsStorage.js";

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 500;

export default {
  name: "RsvpResponses",
  components: { AppNavigation, GuestDrawer, GuestRsvpEditDialog },
  computed: {
    ...mapGetters(["token", "couple"]),
    pageCount() {
      return Math.max(1, Math.ceil(this.total / PAGE_SIZE));
    },
  },
  data() {
    return {
      questions: [],
      responses: [],
      total: 0,
      page: 1,
      nameSearch: "",
      loading: false,
      guestDrawer: false,
      editDialog: false,
      editingResponse: null,
      _searchDebounceTimer: null,
    };
  },
  watch: {
    nameSearch() {
      this.scheduleSearch();
    },
    page() {
      this.loadResponses();
    },
  },
  methods: {
    isGuestIdentityValid(guest) {
      const firstName = String(guest?.firstName || "").trim();
      const lastName = String(guest?.lastName || "").trim();
      const email = String(guest?.email || "").trim();
      const phoneNumber = String(guest?.phoneNumber || "").trim();
      return Boolean(firstName && lastName && (email || phoneNumber));
    },
    scheduleSearch() {
      if (this._searchDebounceTimer) {
        window.clearTimeout(this._searchDebounceTimer);
      }
      this._searchDebounceTimer = window.setTimeout(() => {
        this._searchDebounceTimer = null;
        if (this.page !== 1) {
          this.page = 1;
        } else {
          this.loadResponses();
        }
      }, SEARCH_DEBOUNCE_MS);
    },
    addGuest(guest) {
      if (!this.isGuestIdentityValid(guest)) {
        return;
      }
      if (!this.token) {
        return;
      }
      createRsvpResponse(this.token, {
        firstName: guest.firstName,
        lastName: guest.lastName,
        email: guest.email || "",
        phoneNumber: guest.phoneNumber || "",
        answers: guest.answers || {},
      })
        .then(() => {
          this.page = 1;
          this.loadResponses();
        })
        .catch(error => {
          console.error("Failed to create RSVP response", error);
        });
    },
    openEditDialog(response) {
      this.editingResponse = {
        ...response,
        answers: { ...(response.answers || {}) },
      };
      this.editDialog = true;
    },
    saveEditedGuest(updatedResponse) {
      if (!this.isGuestIdentityValid(updatedResponse)) {
        return;
      }
      if (!this.token) {
        return;
      }
      updateRsvpResponse(this.token, updatedResponse.id, {
        firstName: updatedResponse.firstName || "",
        lastName: updatedResponse.lastName || "",
        email: updatedResponse.email || "",
        phoneNumber: updatedResponse.phoneNumber || "",
        answers: updatedResponse.answers || {},
      })
        .then(() => this.loadResponses())
        .catch(error => {
          console.error("Failed to update RSVP response", error);
        });
    },
    async loadQuestions() {
      const roots = await loadQuestionRootsHybrid(this.token, this.couple);
      this.questions = flattenQuestionChains(roots);
    },
    loadResponses() {
      if (!this.token) {
        this.responses = [];
        this.total = 0;
        return;
      }
      this.loading = true;
      fetchRsvpResponses(this.token, {
        search: this.nameSearch,
        page: this.page,
        pageSize: PAGE_SIZE,
      })
        .then(({ responses, total, page }) => {
          const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
          if (this.page > pageCount && total > 0) {
            this.page = pageCount;
            return;
          }
          this.responses = responses;
          this.total = total;
          if (page != null) {
            this.page = page;
          }
        })
        .catch(error => {
          console.error("Failed to load RSVP responses", error);
          this.responses = [];
          this.total = 0;
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
  mounted() {
    this.loadQuestions();
    this.loadResponses();
  },
  beforeUnmount() {
    if (this._searchDebounceTimer) {
      window.clearTimeout(this._searchDebounceTimer);
    }
  },
};
</script>

<style scoped>
.table-header {
  font-size: 1rem;
  font-weight: 700;
  white-space: nowrap;
}

.table-cell {
  font-size: 0.8rem;
  line-height: 1.15rem;
  white-space: nowrap;
}
</style>

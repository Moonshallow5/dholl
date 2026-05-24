<template>
  <AppNavigation>
    <v-container class="py-6" max-width="980">
      <v-alert
        v-if="!rsvpRemoteEnabled"
        class="mb-4"
        type="warning"
        variant="tonal"
      >
        Sign in to load and save RSVP questions to your account. Changes are not stored until you are logged in.
      </v-alert>

      <div class="d-flex justify-end mb-6">
        <v-menu>
          <template #activator="{ props }">
            <v-btn color="primary" prepend-icon="mdi-plus" v-bind="props">
              Add question
            </v-btn>
          </template>

          <v-list>
            <v-list-item
              prepend-icon="mdi-account-check-outline"
              title="Yes / No (Attendance)"
              @click="openCreateForm('attendance')"
            />
            <v-list-item
              prepend-icon="mdi-text-box-outline"
              title="Paragraph"
              @click="openCreateForm('paragraph')"
            />
          </v-list>
        </v-menu>
      </div>

      <v-card v-if="showCreateCard" class="mb-6" rounded="lg">
        <v-card-title>
          {{ draftQuestion.type === "attendance" ? "Create Attendance Question" : "Create Paragraph Question" }}
        </v-card-title>
        <v-card-text>
          <v-text-field
            v-model="draftQuestion.title"
            class="mb-2"
            label="Question"
            placeholder="Will you be able to join us at our wedding?"
            variant="outlined"
          />

          <template v-if="draftQuestion.type === 'attendance'">
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="draftQuestion.acceptLabel"
                  label="Yes option label"
                  placeholder="Joyfully Accept"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="draftQuestion.declineLabel"
                  label="No option label"
                  placeholder="Regretfully Decline"
                  variant="outlined"
                />
              </v-col>
            </v-row>
          </template>

          <div class="d-flex ga-3 mt-2">
            <v-btn color="primary" @click="saveQuestion">Save question</v-btn>
            <v-btn variant="text" @click="cancelCreateQuestion">Cancel</v-btn>
          </div>
        </v-card-text>
      </v-card>

        <v-card-title class="d-flex justify-space-between align-center">
          <span>Questions to Ask Guests</span>
          <v-chip size="small">{{ questions.length }} questions</v-chip>
        </v-card-title>

        <v-card-text>
          <template v-if="!questions.length">
            <v-alert type="info" variant="tonal">
              No questions yet. Add questions above and they will appear here.
            </v-alert>
          </template>
          <template v-else>
            <draggable
              v-model="questions"
              class="question-stack"
              handle=".drag-handle"
              :scroll="true"
              :scroll-sensitivity="80"
              :scroll-speed="14"
              :force-fallback="true"
              ghost-class="ghost"
              @start="onDragStart"
              @end="onDragEnd"
              style="background-color: white;"
            >
              <div
                v-for="(question, index) in questions"
                :key="question.id"
                class="chain-root"
              >
                <RsvpQuestionChainItem
                  :question="question"
                  :display-number="index + 1"
                  :depth="0"
                  :root-index="index"
                  :collapsed-questions="collapsedQuestions"
                  @changed="persistQuestions"
                  @remove-root="removeQuestion"
                  @remove-from-chain="onRemoveFromChain"
                  @toggle-collapse="toggleCollapse"
                  @purge-collapse="purgeCollapsedIds"
                />
              </div>
            </draggable>
          </template>
        </v-card-text>
    </v-container>
  </AppNavigation>
</template>

<script>
import { mapGetters } from "vuex";
import AppNavigation from "@/components/AppNavigation.vue";
import RsvpQuestionChainItem from "@/components/RsvpQuestionChainItem.vue";
import draggable from "@/components/DraggableNext.js";
import { fetchRsvpQuestionRows, patchRsvpQuestionRows } from "@/services/rsvpQuestionsApi.js";
import {
  buildQuestionRowsDiff,
  makeRsvpQuestionClientId,
  questionRootsToRows,
  rowsToQuestionRoots,
} from "@/utils/rsvpQuestionsStorage.js";

function rsvpBuilderDevLog(...args) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info("[RSVP save]", ...args);
  }
}

export default {
  name: "RsvpQuestionBuilder",
  components: { AppNavigation, RsvpQuestionChainItem, draggable },
  computed: {
    ...mapGetters(["token", "couple"]),
    rsvpRemoteEnabled() {
      return Boolean(this.token && this.couple?.id != null);
    },
  },
  data() {
    return {
      showCreateCard: false,
      draftQuestion: {
        title: "",
        type: "attendance",
        acceptLabel: "Can attend",
        declineLabel: "Cannot attend",
      },
      questions: [],
      collapsedQuestions: {},
      isDragging: false,
      lastPointerY: null,
      autoScrollTimer: null,
      /** Serializes PATCH /rsvp/questions so overlapping saves stay ordered */
      _rsvpRemoteSaveChain: null,
      /** Debounce typing so we do not replace `questions` from the API on every keystroke (avoids input glitches) */
      _rsvpAutosaveTimer: null,
      /**
       * Incremented on every local tree edit. If it changes while a PUT is in flight, we must not
       * replace `this.questions` with that response (it would drop typing that happened during the request).
       */
      _rsvpMutationEpoch: 0,
      _rsvpLastSavedRows: [],
    };
  },
  methods: {
    bumpRsvpMutationEpoch() {
      this._rsvpMutationEpoch += 1;
    },
    /** Dev-only: compact tree snapshot when debugging save timing */
    _rsvpLogSnapshot(label) {
      if (!import.meta.env.DEV) {
        return;
      }
      const rows = [];
      function walk(node, path) {
        if (!node) {
          return;
        }
        const t = typeof node.title === "string" ? node.title : "";
        rows.push({
          path,
          id: node.id,
          type: node.type,
          len: t.length,
          preview: t.slice(0, 48),
        });
        if (node.type === "attendance") {
          for (let c = node.followUpAccept; c; c = c.followUp) {
            walk(c, `${path}>accept`);
          }
          for (let c = node.followUpDecline; c; c = c.followUp) {
            walk(c, `${path}>decline`);
          }
        } else {
          for (let c = node.followUp; c; c = c.followUp) {
            walk(c, `${path}>follow`);
          }
        }
      }
      (this.questions || []).forEach((r, i) => walk(r, `root[${i}]`));
      // eslint-disable-next-line no-console
      console.info(`[RSVP save] snapshot: ${label}`, { rootCount: this.questions?.length, rows });
    },
    collectAllIds(node) {
      if (!node) {
        return [];
      }
      const ids = [node.id];
      if (node.followUp) {
        ids.push(...this.collectAllIds(node.followUp));
      }
      if (node.type === "attendance") {
        if (node.followUpAccept) {
          ids.push(...this.collectAllIds(node.followUpAccept));
        }
        if (node.followUpDecline) {
          ids.push(...this.collectAllIds(node.followUpDecline));
        }
      }
      return ids;
    },
    detachLinearChain(parent, entryKey, nodeId) {
      const cur = parent[entryKey];
      if (!cur) {
        return false;
      }
      if (cur.id === nodeId) {
        parent[entryKey] = cur.followUp;
        return true;
      }
      let walk = cur;
      while (walk.followUp) {
        if (walk.followUp.id === nodeId) {
          walk.followUp = walk.followUp.followUp;
          return true;
        }
        walk = walk.followUp;
      }
      return false;
    },
    detachFromTree(node, nodeId) {
      if (!node) {
        return false;
      }
      if (this.detachLinearChain(node, "followUp", nodeId)) {
        return true;
      }
      if (node.type === "attendance") {
        if (this.detachLinearChain(node, "followUpAccept", nodeId)) {
          return true;
        }
        if (this.detachLinearChain(node, "followUpDecline", nodeId)) {
          return true;
        }
      }
      if (node.followUp && this.detachFromTree(node.followUp, nodeId)) {
        return true;
      }
      if (node.type === "attendance") {
        if (node.followUpAccept && this.detachFromTree(node.followUpAccept, nodeId)) {
          return true;
        }
        if (node.followUpDecline && this.detachFromTree(node.followUpDecline, nodeId)) {
          return true;
        }
      }
      return false;
    },
    onRemoveFromChain({ rootIndex, nodeId }) {
      const root = this.questions[rootIndex];
      if (!root) {
        return;
      }
      delete this.collapsedQuestions[nodeId];
      this.detachFromTree(root, nodeId);
      this.flushPersistQuestions();
    },
    purgeCollapsedIds(ids) {
      if (!Array.isArray(ids)) {
        return;
      }
      ids.forEach(id => {
        delete this.collapsedQuestions[id];
      });
    },
    openCreateForm(type) {
      this.showCreateCard = true;
      this.draftQuestion = {
        title: "",
        type,
        acceptLabel: "Can attend",
        declineLabel: "Cannot attend",
      };
    },
    cancelCreateQuestion() {
      this.showCreateCard = false;
    },
    saveQuestion() {
      const title = this.draftQuestion.title.trim();
      if (!title) {
        return;
      }

      const duplicateTitle = this.questions.some(
        question => question.title.toLowerCase() === title.toLowerCase()
      );
      if (duplicateTitle) {
        return;
      }

      const question = {
        id: makeRsvpQuestionClientId(),
        title,
        type: this.draftQuestion.type,
      };

      if (this.draftQuestion.type === "attendance") {
        question.acceptLabel = this.draftQuestion.acceptLabel.trim() || "Can attend";
        question.declineLabel = this.draftQuestion.declineLabel.trim() || "Cannot attend";
        question.followUpAccept = null;
        question.followUpDecline = null;
      } else {
        question.followUp = null;
      }

      this.questions.push(question);
      this.flushPersistQuestions();
      this.cancelCreateQuestion();
    },
    removeQuestion(index) {
      const removed = this.questions[index];
      if (removed) {
        this.collectAllIds(removed).forEach(id => {
          delete this.collapsedQuestions[id];
        });
      }
      this.questions.splice(index, 1);
      this.flushPersistQuestions();
    },
    toggleCollapse(questionId) {
      this.collapsedQuestions = {
        ...this.collapsedQuestions,
        [questionId]: !this.collapsedQuestions[questionId],
      };
    },
    trackPointerPosition(event) {
      this.lastPointerY = event.clientY;
    },
    startEdgeAutoScroll() {
      if (this.autoScrollTimer) return;
      this.autoScrollTimer = window.setInterval(() => {
        if (!this.isDragging || typeof this.lastPointerY !== "number") return;

        const edgeThreshold = 70;
        const scrollStep = 10;
        const viewportHeight = window.innerHeight;

        if (this.lastPointerY < edgeThreshold) {
          window.scrollBy(0, -scrollStep);
        } else if (this.lastPointerY > viewportHeight - edgeThreshold) {
          window.scrollBy(0, scrollStep);
        }
      }, 16);
    },
    stopEdgeAutoScroll() {
      if (this.autoScrollTimer) {
        window.clearInterval(this.autoScrollTimer);
        this.autoScrollTimer = null;
      }
    },
    onDragStart() {
      this.isDragging = true;
      window.addEventListener("mousemove", this.trackPointerPosition, { passive: true });
      this.startEdgeAutoScroll();
    },
    onDragEnd() {
      this.isDragging = false;
      this.lastPointerY = null;
      window.removeEventListener("mousemove", this.trackPointerPosition);
      this.stopEdgeAutoScroll();
      this.flushPersistQuestions();
    },
    /**
     * Debounced save while typing (follow-up titles, etc.). Replacing `questions` from the API
     * on every keystroke was resetting Vuetify inputs mid-edit.
     */
    persistQuestions() {
      if (!this.rsvpRemoteEnabled) {
        return;
      }
      this.bumpRsvpMutationEpoch();
      if (this._rsvpAutosaveTimer) {
        window.clearTimeout(this._rsvpAutosaveTimer);
        rsvpBuilderDevLog("debounce reset (another keystroke within 500ms)");
      }
      rsvpBuilderDevLog("debounce scheduled → save in 500ms unless more typing");
      this._rsvpAutosaveTimer = window.setTimeout(() => {
        this._rsvpAutosaveTimer = null;
        rsvpBuilderDevLog("debounce fired → enqueueRemoteSave");
        this.enqueueRemoteSave();
      }, 500);
    },
    /** Save soon after structural edits (add/remove/reorder) without waiting for debounce */
    flushPersistQuestions() {
      if (!this.rsvpRemoteEnabled) {
        return;
      }
      this.bumpRsvpMutationEpoch();
      if (this._rsvpAutosaveTimer) {
        window.clearTimeout(this._rsvpAutosaveTimer);
        this._rsvpAutosaveTimer = null;
        rsvpBuilderDevLog("flush: cleared pending debounce");
      }
      rsvpBuilderDevLog("flush: immediate enqueueRemoteSave");
      this.enqueueRemoteSave();
    },
    enqueueRemoteSave() {
      rsvpBuilderDevLog("enqueueRemoteSave (queued behind any in-flight PATCH)");
      this._rsvpRemoteSaveChain = (this._rsvpRemoteSaveChain || Promise.resolve())
        .catch(() => {})
        .then(async () => {
          rsvpBuilderDevLog("PATCH run start", {
            t: performance.now(),
            mutationEpoch: this._rsvpMutationEpoch,
          });
          this._rsvpLogSnapshot("before PATCH (client state diffed for API)");
          const epochAtSend = this._rsvpMutationEpoch;
          try {
            const nextRows = questionRootsToRows(this.questions, this.couple?.id);
            const diff = buildQuestionRowsDiff(this._rsvpLastSavedRows, nextRows);
            if (!diff.inserts.length && !diff.updates.length && !diff.deletes.length) {
              rsvpBuilderDevLog("PATCH skipped (no row-level changes)");
              return;
            }
            const savedRows = await patchRsvpQuestionRows(this.token, diff);
            rsvpBuilderDevLog("PATCH response received", {
              t: performance.now(),
              rowCount: savedRows?.length,
              inserts: diff.inserts.length,
              updates: diff.updates.length,
              deletes: diff.deletes.length,
              epochAtSend,
              mutationEpochNow: this._rsvpMutationEpoch,
            });
            if (this._rsvpMutationEpoch !== epochAtSend) {
              rsvpBuilderDevLog(
                "skip replacing this.questions: edits during PATCH; scheduling another save"
              );
              window.setTimeout(() => {
                this.enqueueRemoteSave();
              }, 0);
              return;
            }
            this._rsvpLastSavedRows = savedRows;
            this.questions = rowsToQuestionRoots(savedRows);
            this._rsvpLogSnapshot("after PATCH (replaced this.questions from API)");
            rsvpBuilderDevLog("PATCH run end", { t: performance.now() });
          } catch (error) {
            console.error("[RSVP save] PATCH failed", error);
          }
        });
    },
    async loadQuestions() {
      if (!this.rsvpRemoteEnabled) {
        this.questions = [];
        return;
      }
      try {
        const rows = await fetchRsvpQuestionRows(this.token);
        this._rsvpLastSavedRows = rows;
        this.questions = rowsToQuestionRoots(rows);
      } catch (error) {
        console.error("Failed to load RSVP questions from API", error);
        this._rsvpLastSavedRows = [];
        this.questions = [];
      }
    },
  },
  watch: {
    /**
     * Persisted auth (SecureLS) can hydrate after the first paint. If we only loaded in mounted(),
     * rsvpRemoteEnabled was false once → questions stayed [] forever.
     */
    rsvpRemoteEnabled(enabled) {
      if (enabled) {
        this.loadQuestions();
      } else {
        this._rsvpLastSavedRows = [];
        this.questions = [];
      }
    },
  },
  mounted() {
    this.loadQuestions();
  },
  beforeUnmount() {
    rsvpBuilderDevLog("beforeUnmount");
    if (this._rsvpAutosaveTimer) {
      window.clearTimeout(this._rsvpAutosaveTimer);
      this._rsvpAutosaveTimer = null;
      // Only flush when a debounced save was pending — never blindly PUT on leave, or an empty
      // local tree (e.g. mount race before auth loaded) could wipe the couple's questions in Neon.
      if (this.rsvpRemoteEnabled) {
        this.flushPersistQuestions();
      }
    }
    window.removeEventListener("mousemove", this.trackPointerPosition);
    this.stopEdgeAutoScroll();
  },
};
</script>

<style scoped>
.question-stack {
  display: grid;
  gap: 16px;
}

.question-card {
  border-radius: 12px;
}

.question-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.question-title {
  line-height: 1.45;
}

.chain-root {
  min-height: 1px;
}

.ghost{
  opacity: 0;
}
</style>

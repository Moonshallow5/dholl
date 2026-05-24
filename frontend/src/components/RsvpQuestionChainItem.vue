<template>
  <div class="chain-item">
    <v-card
      class="question-card"
      :class="{ 'question-card--nested': depth > 0 }"
      variant="outlined"
    >
      <v-card-text>
        <div class="d-flex align-start justify-space-between ga-4">
          <div class="d-flex align-center ga-3 flex-wrap">
            <div class="question-number" v-if="depth === 0">{{ displayNumber }}</div>
            <v-btn
              v-if="depth === 0"
              class="drag-handle"
              icon="mdi-drag"
              size="small"
              variant="text"
            />
            <v-chip
              :color="question.type === 'attendance' ? 'teal-lighten-5' : 'deep-purple-lighten-5'"
              size="small"
              variant="flat"
            >
              {{ question.type === "attendance" ? "Attendance" : "Paragraph" }}
            </v-chip>
            <div class="question-header-title text-body-1 font-weight-medium">
              {{ displayHeaderTitle }}
            </div>
          </div>

          <div class="d-flex align-center ga-1">
            <v-btn
              :icon="isCollapsed(question.id) ? 'mdi-chevron-down' : 'mdi-chevron-up'"
              size="small"
              variant="text"
              :title="
                isCollapsed(question.id)
                  ? hasFollowUpChain
                    ? 'Expand question and follow-ups'
                    : 'Expand question'
                  : hasFollowUpChain
                    ? 'Collapse question and follow-ups'
                    : 'Collapse question'
              "
              @click="toggleCollapse(question.id)"
            />
            <v-btn
              color="error"
              icon="mdi-delete-outline"
              size="small"
              variant="text"
              @click="removeSelf"
            />
          </div>
        </div>

        <div v-if="!isCollapsed(question.id)">
          <v-text-field
            v-model="question.title"
            class="mt-4"
            label="Question"
            variant="underlined"
            @update:model-value="emitChanged"
          />

          <div class="preview-box mt-4 pa-4 rounded-lg">
            <template v-if="question.type === 'attendance'">
              <div
                v-for="row in attendanceFollowUpRows"
                :key="row.slotKey"
                class="attendance-answer-row"
              >
                <v-text-field
                  v-model="question[row.labelKey]"
                  class="attendance-answer-field"
                  :label="row.fieldLabel"
                  variant="underlined"
                  @update:model-value="emitChanged"
                />
                <v-menu v-if="!question[row.chainKey]" location="bottom end">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      class="follow-up-trigger text-none"
                      color="primary"
                      size="small"
                      variant="text"
                      v-bind="menuProps"
                    >
                      Ask follow-up question
                    </v-btn>
                  </template>
                  <v-list density="compact">
                    <v-list-item
                      prepend-icon="mdi-account-check-outline"
                      title="Yes / No (Attendance)"
                      @click="addBranchFollowUp(row.slotKey, 'attendance')"
                    />
                    <v-list-item
                      prepend-icon="mdi-text-box-outline"
                      title="Paragraph"
                      @click="addBranchFollowUp(row.slotKey, 'paragraph')"
                    />
                  </v-list>
                </v-menu>
                <v-btn
                  v-else
                  class="text-none"
                  color="error"
                  size="small"
                  variant="text"
                  @click="removeBranchFollowUp(row.slotKey, row.chainKey)"
                >
                  Remove follow-up
                </v-btn>
              </div>
            </template>
            <template v-else>
              <div class="text-caption text-medium-emphasis mb-2">Paragraph answer preview</div>
              <div class="text-body-2 text-medium-emphasis">
                Guests can type a message (for example: congratulations and well wishes).
              </div>

              <div class="d-flex justify-end mt-4">
                <v-menu v-if="!question.followUp" location="bottom end">
                  <template #activator="{ props: menuProps }">
                    <v-btn
                      class="text-none"
                      color="primary"
                      size="small"
                      variant="text"
                      v-bind="menuProps"
                    >
                      Ask follow-up question
                    </v-btn>
                  </template>
                  <v-list density="compact">
                    <v-list-item
                      prepend-icon="mdi-account-check-outline"
                      title="Yes / No (Attendance)"
                      @click="addLinearFollowUp('attendance')"
                    />
                    <v-list-item
                      prepend-icon="mdi-text-box-outline"
                      title="Paragraph"
                      @click="addLinearFollowUp('paragraph')"
                    />
                  </v-list>
                </v-menu>
              </div>
            </template>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <template v-if="!isCollapsed(question.id)">
      <template v-if="question.type === 'attendance'">
        <div v-if="question.followUpAccept" class="follow-up-chain-indent">
        <RsvpQuestionChainItem
          :question="question.followUpAccept"
          :display-number="displayNumber"
          :depth="depth + 1"
          :root-index="rootIndex"
          :collapsed-questions="collapsedQuestions"
          :branch-answer-label="question.acceptLabel || 'Attending'"
          @changed="$emit('changed')"
          @remove-root="$emit('remove-root', $event)"
          @remove-from-chain="$emit('remove-from-chain', $event)"
          @toggle-collapse="$emit('toggle-collapse', $event)"
          @purge-collapse="$emit('purge-collapse', $event)"
        />
      </div>
      <div v-if="question.followUpDecline" class="follow-up-chain-indent">
        <RsvpQuestionChainItem
          :question="question.followUpDecline"
          :display-number="displayNumber"
          :depth="depth + 1"
          :root-index="rootIndex"
          :collapsed-questions="collapsedQuestions"
          :branch-answer-label="question.declineLabel || 'Not attending'"
          @changed="$emit('changed')"
          @remove-root="$emit('remove-root', $event)"
          @remove-from-chain="$emit('remove-from-chain', $event)"
          @toggle-collapse="$emit('toggle-collapse', $event)"
          @purge-collapse="$emit('purge-collapse', $event)"
        />
      </div>
    </template>

    <div v-else-if="question.followUp" class="follow-up-chain-indent">
      <RsvpQuestionChainItem
        :question="question.followUp"
        :display-number="displayNumber"
        :depth="depth + 1"
        :root-index="rootIndex"
        :collapsed-questions="collapsedQuestions"
        :branch-answer-label="branchAnswerLabel"
        @changed="$emit('changed')"
        @remove-root="$emit('remove-root', $event)"
        @remove-from-chain="$emit('remove-from-chain', $event)"
        @toggle-collapse="$emit('toggle-collapse', $event)"
        @purge-collapse="$emit('purge-collapse', $event)"
      />
    </div>
    </template>
  </div>
</template>

<script>
import { makeRsvpQuestionClientId } from "@/utils/rsvpQuestionsStorage.js";

function rsvpChainDevLog(...args) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info("[RSVP save]", ...args);
  }
}

export default {
  name: "RsvpQuestionChainItem",
  props: {
    question: {
      type: Object,
      required: true,
    },
    displayNumber: {
      type: Number,
      required: true,
    },
    depth: {
      type: Number,
      default: 0,
    },
    rootIndex: {
      type: Number,
      required: true,
    },
    collapsedQuestions: {
      type: Object,
      required: true,
    },
    /** Passed down linear chains so nested cards keep the same "If …" label */
    branchAnswerLabel: {
      type: String,
      default: "",
    },
  },
  emits: ["changed", "remove-root", "remove-from-chain", "toggle-collapse", "purge-collapse"],
  computed: {
    attendanceFollowUpRows() {
      return [
        {
          slotKey: "accept",
          labelKey: "acceptLabel",
          fieldLabel: "Attending answer label",
          chainKey: "followUpAccept",
        },
        {
          slotKey: "decline",
          labelKey: "declineLabel",
          fieldLabel: "Declining answer label",
          chainKey: "followUpDecline",
        },
      ];
    },
    hasFollowUpChain() {
      if (this.question.type === "attendance") {
        return Boolean(this.question.followUpAccept || this.question.followUpDecline);
      }
      return Boolean(this.question.followUp);
    },
    displayHeaderTitle() {
      const rawTitle =
        typeof this.question.title === "string" ? this.question.title.trim() : "";
      if (this.depth === 0) {
        return rawTitle || "Untitled question";
      }
      const label =
        typeof this.branchAnswerLabel === "string" ? this.branchAnswerLabel.trim() : "";
      if (label) {
        return `If "${label}"`;
      }
      return rawTitle || "Untitled question";
    },
  },
  methods: {
    makeId() {
      return makeRsvpQuestionClientId();
    },
    createQuestionShell(type, initialTitle = "") {
      const q = {
        id: this.makeId(),
        title: typeof initialTitle === "string" ? initialTitle : "",
        type,
        followUp: null,
      };
      if (type === "attendance") {
        q.acceptLabel = "Can attend";
        q.declineLabel = "Cannot attend";
        q.followUpAccept = null;
        q.followUpDecline = null;
      }
      return q;
    },
    addBranchFollowUp(slotKey, type) {
      const shell = this.createQuestionShell(type, this.question?.title || "");
      if (slotKey === "accept") {
        this.question.followUpAccept = shell;
      } else {
        this.question.followUpDecline = shell;
      }
      rsvpChainDevLog("addBranchFollowUp", {
        slotKey,
        type,
        parentId: this.question?.id,
        newChildId: shell?.id,
        depth: this.depth,
        rootIndex: this.rootIndex,
      });
      this.$emit("changed");
    },
    collectSubtreeIds(node) {
      if (!node) {
        return [];
      }
      const ids = [node.id];
      if (node.followUp) {
        ids.push(...this.collectSubtreeIds(node.followUp));
      }
      if (node.type === "attendance") {
        if (node.followUpAccept) {
          ids.push(...this.collectSubtreeIds(node.followUpAccept));
        }
        if (node.followUpDecline) {
          ids.push(...this.collectSubtreeIds(node.followUpDecline));
        }
      }
      return ids;
    },
    removeBranchFollowUp(slotKey, chainKey) {
      const subtree = this.question[chainKey];
      const ids = this.collectSubtreeIds(subtree);
      if (ids.length) {
        this.$emit("purge-collapse", ids);
      }
      if (slotKey === "accept") {
        this.question.followUpAccept = null;
      } else {
        this.question.followUpDecline = null;
      }
      this.$emit("changed");
    },
    addLinearFollowUp(type) {
      this.question.followUp = this.createQuestionShell(type, this.question?.title || "");
      rsvpChainDevLog("addLinearFollowUp", {
        type,
        parentId: this.question?.id,
        newChildId: this.question.followUp?.id,
        depth: this.depth,
        rootIndex: this.rootIndex,
      });
      this.$emit("changed");
    },
    emitChanged() {
      const title = typeof this.question?.title === "string" ? this.question.title : "";
      rsvpChainDevLog("chain emitChanged (typing / field update)", {
        id: this.question?.id,
        questionType: this.question?.type,
        depth: this.depth,
        rootIndex: this.rootIndex,
        titleLength: title.length,
        titlePreview: title.slice(0, 72),
      });
      this.$emit("changed");
    },
    isCollapsed(questionId) {
      return !!this.collapsedQuestions[questionId];
    },
    toggleCollapse(questionId) {
      this.$emit("toggle-collapse", questionId);
    },
    removeSelf() {
      if (this.depth === 0) {
        this.$emit("remove-root", this.rootIndex);
      } else {
        this.$emit("remove-from-chain", {
          rootIndex: this.rootIndex,
          nodeId: this.question.id,
        });
      }
    },
  },
};
</script>

<style scoped>
.chain-item {
  width: 100%;
}

.question-card--nested {
  margin-top: 0;
}

.follow-up-chain-indent {
  margin-top: 14px;
  margin-left: 20px;
  padding-left: 28px;
  border-left: 2px solid rgba(var(--v-theme-on-surface), 0.14);
}

.attendance-answer-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.attendance-answer-field {
  flex: 1 1 220px;
  min-width: 0;
}

.follow-up-trigger {
  flex-shrink: 0;
  align-self: center;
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
  flex-shrink: 0;
}

.preview-box {
  background-color: rgba(var(--v-theme-on-surface), 0.03);
}
</style>

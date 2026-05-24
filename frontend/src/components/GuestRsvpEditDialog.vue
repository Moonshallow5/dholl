<template>
  <v-dialog
    :model-value="modelValue"
    max-width="860"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card>
      <v-card-title>Edit Guest RSVP</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="6">
            <v-text-field v-model="form.firstName" label="First name" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="form.lastName" label="Last name" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="form.email" label="Email" type="email" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="form.phoneNumber"
              label="Phone number"
              placeholder="e.g. +6591234567"
              variant="outlined"
            />
          </v-col>
        </v-row>

        <div v-for="question in questions" :key="question.id" class="mb-4">
          <v-select
            v-if="question.type === 'attendance'"
            v-model="form.answers[question.id]"
            :items="getAttendanceOptions(question)"
            :label="question.title"
            variant="outlined"
          />
          <v-textarea
            v-else
            v-model="form.answers[question.id]"
            :label="question.title"
            rows="2"
            variant="outlined"
          />
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('update:modelValue', false)">Cancel</v-btn>
        <v-btn color="primary" @click="saveChanges">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
export default {
  name: "GuestRsvpEditDialog",
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
    questions: {
      type: Array,
      default: () => [],
    },
    response: {
      type: Object,
      default: null,
    },
  },
  emits: ["update:modelValue", "save"],
  data() {
    return {
      form: {
        id: "",
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
        answers: {},
      },
    };
  },
  watch: {
    response: {
      immediate: true,
      handler(value) {
        if (!value) return;
        this.form = {
          id: value.id || "",
          firstName: value.firstName || "",
          lastName: value.lastName || "",
          email: value.email || "",
          phoneNumber: value.phoneNumber || "",
          answers: { ...(value.answers || {}) },
        };
      },
    },
  },
  methods: {
    getAttendanceOptions(question) {
      return [
        question.acceptLabel || "Can attend",
        question.declineLabel || "Cannot attend",
      ];
    },
    saveChanges() {
      const firstName = this.form.firstName.trim();
      const lastName = this.form.lastName.trim();
      const email = this.form.email.trim();
      const phoneNumber = this.form.phoneNumber.trim();
      if (!firstName || !lastName || (!email && !phoneNumber)) return;
      this.$emit("save", {
        ...this.form,
        firstName,
        lastName,
        email,
        phoneNumber,
      });
      this.$emit("update:modelValue", false);
    },
  },
};
</script>

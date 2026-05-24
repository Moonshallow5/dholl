<template>
  <AppNavigation>
    <v-container class="py-6" max-width="920">
      <v-card rounded="lg">
        <v-card-title>RSVP Guest Preview</v-card-title>
        <v-card-subtitle>
          This simulates what a guest will fill out.
        </v-card-subtitle>
        <v-card-text>
          <v-alert v-if="!questions.length" type="warning" variant="tonal">
            No questions found. Create RSVP questions first.
          </v-alert>

          <template v-else>
            <v-text-field
              v-model="form.guestName"
              class="mb-3"
              label="Guest name"
              placeholder="e.g. John and Jane"
              variant="outlined"
            />

            <v-text-field
              v-model="form.phoneNumber"
              class="mb-5"
              label="Phone number (WhatsApp)"
              placeholder="e.g. +6591234567"
              variant="outlined"
            />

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

            <v-btn color="primary" @click="submitPreviewResponse">
              Submit Preview Response
            </v-btn>
          </template>
        </v-card-text>
      </v-card>
    </v-container>
  </AppNavigation>
</template>

<script>
import { mapGetters } from "vuex";
import AppNavigation from "@/components/AppNavigation.vue";
import {
  flattenQuestionChains,
  loadQuestionRootsHybrid,
} from "@/utils/rsvpQuestionsStorage.js";
const RSVP_RESPONSES_KEY = "rsvp_responses_v1";

export default {
  name: "RsvpPreview",
  components: { AppNavigation },
  computed: {
    ...mapGetters(["token", "couple"]),
  },
  data() {
    return {
      questions: [],
      form: {
        guestName: "",
        phoneNumber: "",
        answers: {},
      },
    };
  },
  methods: {
    async loadQuestions() {
      const roots = await loadQuestionRootsHybrid(this.token, this.couple);
      this.questions = flattenQuestionChains(roots);
    },
    getAttendanceOptions(question) {
      return [
        question.acceptLabel || "Can attend",
        question.declineLabel || "Cannot attend",
      ];
    },
    submitPreviewResponse() {
      const guestName = this.form.guestName.trim();
      if (!guestName || !this.questions.length) return;

      const rawResponses = localStorage.getItem(RSVP_RESPONSES_KEY);
      let responses = [];
      try {
        responses = rawResponses ? JSON.parse(rawResponses) : [];
      } catch (error) {
        console.error("Failed to parse RSVP responses", error);
      }

      responses.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        guestName,
        phoneNumber: this.form.phoneNumber.trim(),
        answers: { ...this.form.answers },
      });

      localStorage.setItem(RSVP_RESPONSES_KEY, JSON.stringify(responses));

      this.form = {
        guestName: "",
        phoneNumber: "",
        answers: {},
      };

      this.$router.push({ name: "RsvpResponses" });
    },
  },
  mounted() {
    this.loadQuestions();
  },
};
</script>

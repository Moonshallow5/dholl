<template>
  <v-dialog
    :model-value="modelValue"
    content-class="guest-dialog"
    scrim="true"
    transition="slide-x-reverse-transition"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card class="guest-panel" rounded="0">
      <v-toolbar density="comfortable" title="Add Guest" />

      <v-container>
      <v-text-field
        v-model="guest.firstName"
        class="mb-2"
        label="First name"
        variant="outlined"
      />
      <v-text-field
        v-model="guest.lastName"
        class="mb-2"
        label="Last name"
        variant="outlined"
      />
      <v-text-field
        v-model="guest.email"
        class="mb-2"
        label="Email"
        type="email"
        variant="outlined"
      />
      <v-text-field
        v-model="guest.phoneNumber"
        class="mb-4"
        label="Phone number"
        placeholder="e.g. +6591234567"
        variant="outlined"
      />

      <div class="d-flex ga-3">
        <v-btn color="primary" @click="saveGuest">Save Guest</v-btn>
        <v-btn variant="text" @click="closeDrawer">Cancel</v-btn>
      </div>
      </v-container>
    </v-card>
  </v-dialog>
</template>

<script>
export default {
  name: "GuestDrawer",
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["update:modelValue", "save"],
  data() {
    return {
      guest: {
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
      },
    };
  },
  methods: {
    closeDrawer() {
      this.$emit("update:modelValue", false);
    },
    saveGuest() {
      const firstName = this.guest.firstName.trim();
      const lastName = this.guest.lastName.trim();
      const email = this.guest.email.trim();
      const phoneNumber = this.guest.phoneNumber.trim();
      if (!firstName || !lastName || (!phoneNumber && !email)) return;

      this.$emit("save", {
        firstName,
        lastName,
        email,
        phoneNumber,
      });

      this.guest = {
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
      };
      this.closeDrawer();
    },
  },
};
</script>
<style scoped>
:global(.guest-dialog) {
  margin: 0;
  width: 420px;
  max-width: 100%;
  height: 100%;
  margin-left: auto;
}

.guest-panel {
  height: 100%;
  overflow-y: auto;
}
</style>


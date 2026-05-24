<template>
  <div class="login-container">
    <v-row class="login-row">
      <v-col cols="5" md="5" class="reseller-background" />
      <v-col cols="7" md="7" class="col-form form-padding">
        <v-form @submit.prevent="register">
          <v-row class="mt-n7">
            <v-col cols="12" md="6">
              <v-container>
                <h4 class="text-body-1 text-format poppins text-color">Your first name</h4>
              </v-container>
              <v-text-field
                v-model="firstName"
                class="plus-jakarta-sans"
                label="Enter your first name"
                persistent-hint
                hint="e.g. Sandeep"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-container>
                <h4 class="text-body-1 text-format poppins text-color">Your last name</h4>
              </v-container>
              <v-text-field
                v-model="lastName"
                class="plus-jakarta-sans"
                label="Enter your last name"
                persistent-hint
                hint="e.g. Singh"
              />
            </v-col>

            <v-col class="mt-n7" cols="12" md="6">
              <v-container>
                <h4 class="text-body-1 text-format poppins text-color">Email</h4>
              </v-container>
              <v-text-field
                v-model="email"
                class="plus-jakarta-sans"
                label="Enter your email"
                persistent-hint
                hint="e.g. johndoe@gmail.com"
              />
            </v-col>
            <v-col class="mt-n7" cols="12" md="6">
              <v-container>
                <h4 class="text-body-1 text-format poppins text-color">Password</h4>
              </v-container>
              <v-text-field
                v-model="password"
                class="plus-jakarta-sans"
                type="password"
                autocomplete="new-password"
                label="Create a password"
                persistent-hint
                hint="minimum 8 characters"
                @keyup.enter="register"
              />
            </v-col>
          </v-row>

          <v-container>
            <h4 class="text-body-1 text-format poppins text-color">Spouse first name</h4>
          </v-container>
          <v-text-field
            v-model="spouseFirstName"
            class="plus-jakarta-sans"
            label="Enter spouse first name"
            persistent-hint
            hint="e.g. Priya"
          />

          <v-container>
            <h4 class="text-body-1 text-format poppins text-color">Spouse last name</h4>
          </v-container>
          <v-text-field
            v-model="spouseLastName"
            class="plus-jakarta-sans"
            label="Enter spouse last name"
            persistent-hint
            hint="e.g. Nair"
          />

          <div class="d-flex justify-center">
            <v-btn
              :disabled="!is_able_to_register || isSubmitting"
              :loading="isSubmitting"
              class="mt-1 poppins"
              type="submit"
              style="text-transform: none; width: 100%; font-size: 15px;"
            >
              Create account
            </v-btn>
          </div>

          <div class="d-flex justify-center plus-jakarta-sans" style="margin-top: 10px;">
            Already have an account?
            <span @click="goLogin" class="hover-effect register-link">Login</span>
          </div>
        </v-form>
      </v-col>
    </v-row>
  </div>
</template>

<script>
export default {
  name: "RegisterUser",
  data() {
    return {
      firstName: "",
      lastName: "",
      spouseFirstName: "",
      spouseLastName: "",
      email: "",
      password: "",
      isSubmitting: false,
    };
  },
  computed: {
    is_able_to_register() {
      const validEmail = /.+@.+\..+/.test(this.email);
      const validPassword = this.password.length >= 8 && this.password.length <= 16;
      return (
        this.firstName.trim().length > 0 &&
        this.lastName.trim().length > 0 &&
        this.spouseFirstName.trim().length > 0 &&
        this.spouseLastName.trim().length > 0 &&
        validEmail &&
        validPassword
      );
    },
  },
  methods: {
    async register() {
      if (!this.is_able_to_register || this.isSubmitting) return;
      this.isSubmitting = true;

      try {
        const payload = {
          firstName: this.firstName,
          lastName: this.lastName,
          spouseFirstName: this.spouseFirstName,
          spouseLastName: this.spouseLastName,
          email: this.email,
          password: this.password,
        };

        const result = await this.$store.dispatch("register", payload);
        if (!result.ok) {
          this.$toast.error(result.message || "Registration failed. Please try again.");
          return;
        }
        this.$toast.success("Account created successfully.");
        this.$router.push({ name: "Login" });
      } catch (error) {
        this.$toast.error("Registration failed. Please try again.");
      } finally {
        this.isSubmitting = false;
      }
    },
    goLogin() {
      this.$router.push({ name: "Login" });
    },
  },
};
</script>

<style scoped>
.text-color {
  color: #686565;
  font-weight: 450;
}

.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  width: 100%;
  border-radius: 10px;
  background: transparent;
  overflow-y: auto;
  overflow-x: hidden;
}

.login-row {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.col-form {
  border-radius: 10px;
}

.reseller-background {
  background-image: url("../../../background_2.jpeg");
  background-size: cover;
  background-position: center;
  min-height: 100vh;
  align-self: stretch;
  border-top-left-radius: 10px;
  border-bottom-left-radius: 10px;
}

.text-format {
  margin-bottom: -15px;
}

.hover-effect:hover {
  color: #3f51b5;
  cursor: pointer;
}

.hover-effect {
  color: #000;
  cursor: pointer;
}

.register-link {
  margin-left: 5px;
  text-decoration: underline;
  color: #3f51b5;
}

@media (min-width: 600px) {
  .form-padding {
    padding-left: clamp(10px, 6.5vw, 200px);
    padding-right: clamp(10px, 6.5vw, 200px);
  }
}
</style>


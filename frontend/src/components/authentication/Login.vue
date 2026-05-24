<template>

    <div class="login-container">
      <v-row class="login-row">
        <v-col cols="5" md="5" :class="'reseller-background'"></v-col>
        <v-col cols="7" md="7" class="col-form form-padding">

            <v-form @submit.prevent="login">
              <div class="login-form-width">
                <v-container class="pa-0 mb-5">
                  <h2 class="text-body-1 text-format poppins text-color">Email</h2>
                </v-container>
                <v-text-field class="mb-5 plus-jakarta-sans" v-model="email" label="Enter your email here"
                  hint="eg. johndoe@gmail.com" persistent-hint />
                <v-container class="pa-0 mb-5">
                  <h2 class="text-body-1 text-format poppins text-color">Password</h2>
                </v-container>
                <v-text-field class="mb-5 plus-jakarta-sans" @keyup.enter="login" v-model="password"
                  autocomplete="current-password" label="Enter your password here" hint="minimum 8 characters"
                  persistent-hint type="password" />
                <v-btn :disabled="!is_able_to_login || isSubmitting"
                  :loading="isSubmitting"
                  class="mt-1 poppins login-submit-btn"
                  block
                  type="submit">
                  Login
                </v-btn>
                <div class="d-flex justify-center plus-jakarta-sans" style="margin-top: 10px;">
                  First time here? <span @click="register" class="hover-effect register-link">Register</span>
                </div>
              </div>
            </v-form>
          
        </v-col>
      </v-row>
    </div>  
</template>

<script>
export default {
  name: "LoginUser",
  data() {
    return {
      email: "",
      password: "",
      isSubmitting: false,
    };
  },
  computed: {
    is_able_to_login() {
      return /.+@.+\..+/.test(this.email) && this.password.length >= 8 && this.password.length <= 16;
    }
  },
  methods: {
    async login() {
      if (this.isSubmitting) return;
      this.isSubmitting = true;

      let result;
      try {
        result = await this.$store.dispatch("login", {
          email: this.email,
          password: this.password,
        });
      } catch (error) {
        console.error("Unexpected login API error:", error);
        this.$toast.error(error?.message || "Login failed. Please try again.");
        this.isSubmitting = false;
        return;
      }

      if (!result?.ok) {
        this.$toast.error(result?.message || "Login failed. Please check your credentials.");
        this.isSubmitting = false;
        return;
      }

      this.$toast.success("Login successful.");

      try {
        const redirectPath = this.$route.query.redirect;
        if (typeof redirectPath === "string" && redirectPath.length > 0) {
          await this.$router.replace(redirectPath);
        } else {
          await this.$router.replace({ name: "RsvpQuestionBuilder" });
        }
      } catch (error) {
        console.error("Navigation after login failed:", error);
      } finally {
        this.isSubmitting = false;
      }
    },
    register() {
      this.$router.push({ name: "Register" });
    },
  },
};
</script>

<style scoped>

.text-color{
  color: #686565;
  font-weight: 450;
}

.login-container {
  /* background-color: #ffffff; */
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  width:100%;
  border-radius: 10px;
  background: transparent;
  overflow-y: auto;
  overflow-x: hidden; 
}

.login-row {
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.col-form {
  border-radius: 10px;
  padding-inline: 20px;
  /* overflow-y: auto; */
}

.pimato-background {
  background-image: url("../../assets/background_2.jpeg");
  background-size: cover;
  background-position: center;
  align-self: stretch;
  border-top-left-radius: 10px;
  border-bottom-left-radius: 10px;
}

.reseller-background {
  background-image: url("../../../background_2.jpeg");
  background-size: cover;
  background-position: center;
  align-self: stretch;
  border-top-left-radius: 10px;
  border-bottom-left-radius: 10px;
}

.login-form-width {
  width: 100%;
  max-width: min(420px, 100%);
  margin-left: auto;
  margin-right: auto;
}

.login-submit-btn {
  text-transform: none;
  font-size: 15px;
  background-color: #333333;
  color: #ffffff;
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
  color: #3f51b5; /* This is the same color used in the hover effect */
}

.title-container {
  margin-block: 20px;
  margin-top: -10px;
}

/* Apply padding only for screens larger than 600px (e.g., tablets and desktops) */
@media (min-width: 600px) {
  .form-padding {
    padding-left: clamp(10px, 6.5vw, 200px); 
    padding-right: clamp(10px, 6.5vw, 200px);
  }
}
</style>
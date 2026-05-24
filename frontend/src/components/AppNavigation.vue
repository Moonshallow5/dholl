<template>
  <!-- Use theme `background`, not `surface` — a root `v-card` was painting white over the app background. -->
    <v-layout >
      <v-navigation-drawer
        v-model="drawer"
        class="main-nav-drawer"
        temporary
      >
        <div class="nav-drawer-header">
          <div class="couple-name poppins">{{ coupleDisplayName }}</div>
        </div>
        <v-list nav class="nav-drawer-list">
          <template v-for="section in navigationSections" :key="section.title">
            <v-list-subheader class="nav-section-title">
              {{ section.title }}
            </v-list-subheader>
            <v-list-item
              v-for="item in section.items"
              :key="item.route"
              :active="current_page === item.route"
              :prepend-icon="item.icon"
              :title="item.title"
              class="plus-jakarta-sans nav-drawer-item"
              @click="setSelectedPage(item.route)"
            />
          </template>
        </v-list>
      </v-navigation-drawer>

      <v-app-bar class="main-app-bar" elevation="1">
        <v-app-bar-nav-icon variant="text" @click.stop="drawer = !drawer"></v-app-bar-nav-icon>

        <v-toolbar-title class="poppins">{{ pageTitle }}</v-toolbar-title>

        <template v-if="$vuetify.display.mdAndUp">
          <v-btn icon="mdi-magnify" variant="text"></v-btn>

          <v-btn icon="mdi-filter" variant="text"></v-btn>
        </template>

        <v-btn icon="mdi-dots-vertical" variant="text"></v-btn>
      </v-app-bar>

      <v-main class="main-content">
        <div class="page-slot">
          <slot></slot>
        </div>
      </v-main>
    </v-layout>
</template>

<script>
import { mapGetters } from "vuex";

export default {
  name: "AppNavigation",
  computed: {
    ...mapGetters(["couple"]),
    coupleDisplayName() {
      const c = this.couple;
      const a = c?.partnerOneName?.trim();
      const b = c?.partnerTwoName?.trim();
      if (a && b) return `${a} & ${b}`;
      if (a || b) return a || b;
      return "Your wedding";
    },
    navigationItems() {
      return this.navigationSections.flatMap(section => section.items);
    },
    pageTitle() {
      const current = this.navigationItems.find(
        item => item.route === this.$route.name
      );
      return current ? current.title : "Wedding RSVP";
    },
  },
  watch: {
    '$route.name'(routeName) {
      if (!this.navigationItems.some(item => item.route === routeName)) {
        this.current_page = '';
        return;
      }
      this.current_page = routeName;
    },
  },
  data() {
    return {
      navigationSections: [],
      drawer: false,
      current_page: "",
    };
  },
  methods: {
    setSelectedPage(route) {
      this.current_page = route;
      this.$router.push({ name: route });
    },
    initNavigationItems() {
      this.navigationSections = [
        {
          title: "RSVP",
          items: [
            {
              icon: "mdi-form-select",
              title: "RSVP Questions",
              route: "RsvpQuestionBuilder",
            },
            {
              icon: "mdi-table-account",
              title: "RSVP Responses",
              route: "RsvpResponses",
            },
            {
              icon: "mdi-eye-outline",
              title: "RSVP Preview",
              route: "RsvpPreview",
            },
          ],
        },
        {
          title: "How It will Look",
          items: [
            {
              icon: "mdi-table-furniture",
              title: "Seating Layout",
              route: "SeatingLayout",
            },
          ],
        },
      ];
      this.current_page = this.$route.name;
    },
  },
  mounted() {
    this.initNavigationItems();
  },
};
</script>


<style scoped>
:deep(.main-app-bar) {
  position: fixed !important;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background-color: #2d1a38 !important;
  color: rgba(255, 255, 255, 0.95) !important;
  border-bottom: 3px solid #b8922a !important;
}

:deep(.main-app-bar .v-toolbar-title) {
  color: inherit;
}

:deep(.main-app-bar .v-btn) {
  color: rgba(255, 255, 255, 0.9);
}

:deep(.main-nav-drawer) {
  position: fixed !important;
  top: 0 !important;
  height: 100vh !important;
  z-index: 1100 !important;
  background-color: #2d1a38 !important;
}

:deep(.main-nav-drawer .v-navigation-drawer__content) {
  background-color: #2d1a38;
}

.nav-drawer-header {
  padding: 22px 16px 18px;
  text-align: center;
  border-bottom: 3px solid #b8922a;
  background-color: #2d1a38;
}

.couple-name {
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0.02em;
  color: #fff;
}

.nav-drawer-list {
  padding-top: 8px;
  background-color: transparent;
}

.nav-section-title {
  font-size: 13px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #b8922a;
  margin: 14px 12px 8px;
  opacity: 1;
}

:deep(.main-nav-drawer .nav-drawer-item) {
  color: rgba(255, 255, 255, 0.92);
}

:deep(.main-nav-drawer .nav-drawer-item .v-list-item__prepend .v-icon) {
  color: #fff;
}

:deep(.main-nav-drawer .nav-drawer-item.v-list-item--active) {
  background-color: rgba(184, 146, 42, 0.18);
  color: #fff;
}

:deep(.main-nav-drawer .nav-drawer-item.v-list-item--active .v-list-item-title) {
  font-weight: 600;
}

:deep(.main-content) {
  position: relative;
  z-index: 1;
}

.page-slot {
  min-height: 100%;
}

</style>

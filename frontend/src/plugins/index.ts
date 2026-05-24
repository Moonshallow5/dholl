/**
 * plugins/index.js
 *
 * Automatically included in `./src/main.js`
 */

// Plugins
import type { App } from 'vue'
import vuetify from './vuetify'
import router from '@/router'
// @ts-expect-error store is currently authored in JavaScript
import store from '@/states/store'
import VuetifyDateTimePicker from 'vue-ctk-date-time-picker'

export function registerPlugins (app: App) {
  app
    .use(vuetify)
    .use(router)
    .use(store)

  app.component('VueCtkDateTimePicker', VuetifyDateTimePicker)
}
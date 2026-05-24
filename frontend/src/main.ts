/**
 * main.ts
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Composables
import { createApp } from 'vue'

// Plugins
import { registerPlugins } from '@/plugins'

// Components
import App from './App.vue'
// Styles
import 'unfonts.css'
import 'virtual:uno.css'
import './styles/main.scss'
import ToastPlugin from "vue-toast-notification";
import { useToast } from "vue-toast-notification";
import "vue-toast-notification/dist/theme-bootstrap.css";

const app = createApp(App)
app.use(ToastPlugin)
registerPlugins(app)
;(app.config.globalProperties as any).$toast = useToast()

app.mount('#app')

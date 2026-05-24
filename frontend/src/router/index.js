import { createRouter, createWebHistory } from 'vue-router'
import RsvpQuestionBuilder from '@/pages/RsvpQuestionBuilder.vue'
import RsvpPreview from '@/pages/RsvpPreview.vue'
import RsvpResponses from '@/pages/RsvpResponses.vue'
import SeatingLayout from '@/pages/SeatingLayout.vue'
import Login from '@/components/authentication/Login.vue'
import Register from '@/components/authentication/Register.vue'
import store from '@/states/store'

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch (error) {
    return null
  }
}

function isTokenExpired(token) {
  if (!token) return true
  const payload = decodeJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') return false
  return Date.now() >= payload.exp * 1000
}

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes:[
        {
            path: "/",
            redirect: { name: 'RsvpQuestionBuilder' },
        },
        {
          path: "/login",
          component: Login,
          name: 'Login',
          meta: { public: true },
      },
      {
        path: "/register",
        component: Register,
        name: "Register",
        meta: { public: true },
      },
        {
            path: "/rsvp/questions",
            component: RsvpQuestionBuilder,
            name: 'RsvpQuestionBuilder',
            meta: { requiresAuth: true },
        },
        {
            path: "/rsvp/responses",
            component: RsvpResponses,
            name: 'RsvpResponses',
            meta: { requiresAuth: true },
        },
        {
            path: "/rsvp/preview",
            component: RsvpPreview,
            name: 'RsvpPreview',
            meta: { requiresAuth: true },
        },
        {
            path: "/rsvp/seating",
            component: SeatingLayout,
            name: 'SeatingLayout',
            meta: { requiresAuth: true },
        },

    ]
  })

router.beforeEach((to) => {
  const token = store.getters.token
  const expired = isTokenExpired(token)

  if (expired && token) {
    store.dispatch('logout')
  }

  const isPublic = to.matched.some((record) => record.meta?.public)
  const requiresAuth = to.matched.some((record) => record.meta?.requiresAuth)

  if (isPublic && token && !expired) {
    return { name: 'RsvpQuestionBuilder' }
  }

  if (!requiresAuth) {
    return true
  }

  if (!token || expired) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }

  return true
})
  
  // Workaround for https://github.com/vitejs/vite/issues/11804
  router.onError((err, to) => {
    if (err?.message?.includes?.('Failed to fetch dynamically imported module')) {
      if (!localStorage.getItem('vuetify:dynamic-reload')) {
        console.log('Reloading page to fix dynamic import error')
        localStorage.setItem('vuetify:dynamic-reload', 'true')
        location.assign(to.fullPath)
      } else {
        console.error('Dynamic import error, reloading page did not fix it', err)
      }
    } else {
      console.error(err)
    }
  })
  
  router.isReady().then(() => {
    localStorage.removeItem('vuetify:dynamic-reload')
  })
  
  export default router
  
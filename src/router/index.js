import { createRouter, createWebHistory } from 'vue-router'
import ChoferView from '../views/ChoferView.vue'
import AdminView from '../views/AdminView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'chofer', component: ChoferView },
    { path: '/admin', name: 'admin', component: AdminView },
  ],
})

export default router
import { createRouter, createWebHistory } from "vue-router";
import AuthView from "@/views/AuthView.vue";
import JournalWorkspaceView from "@/views/JournalWorkspaceView.vue";
import NotFoundView from "@/views/NotFoundView.vue";
import ResetPasswordView from "@/views/ResetPasswordView.vue";

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: "/",
      name: "dashboard",
      component: JournalWorkspaceView,
      props: { view: "Dashboard" },
      meta: { title: "Dashboard · Tradefolio" },
    },
    {
      path: "/journal",
      name: "journal",
      component: JournalWorkspaceView,
      props: { view: "Trade journal" },
      meta: { title: "Trade journal · Tradefolio" },
    },
    {
      path: "/analytics",
      name: "analytics",
      component: JournalWorkspaceView,
      props: { view: "Analytics" },
      meta: { title: "Analytics · Tradefolio" },
    },
    {
      path: "/calendar",
      name: "calendar",
      component: JournalWorkspaceView,
      props: { view: "Calendar" },
      meta: { title: "Calendar · Tradefolio" },
    },
    {
      path: "/strategies",
      name: "strategies",
      component: JournalWorkspaceView,
      props: { view: "Strategies" },
      meta: { title: "Strategies · Tradefolio" },
    },
    {
      path: "/notes",
      name: "notes",
      component: JournalWorkspaceView,
      props: { view: "Notebook" },
      meta: { title: "Notebook · Tradefolio" },
    },
    {
      path: "/settings",
      name: "settings",
      component: JournalWorkspaceView,
      props: { view: "Settings" },
      meta: { title: "Settings · Tradefolio" },
    },
    {
      path: "/auth",
      name: "auth",
      component: AuthView,
      meta: { title: "Sign in · Tradefolio" },
    },
    {
      path: "/reset-password",
      name: "reset-password",
      component: ResetPasswordView,
      meta: { title: "Reset password · Tradefolio" },
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: NotFoundView,
      meta: { title: "Page not found · Tradefolio" },
    },
  ],
});

router.afterEach((to) => {
  if (typeof to.meta.title === "string") {
    document.title = to.meta.title;
  }
});

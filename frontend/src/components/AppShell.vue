<script setup lang="ts">
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  House,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  X,
} from "lucide-vue-next";
import { computed, ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import type { JournalViewTitle } from "@/types/journal";
import AppButton from "./AppButton.vue";
import BrandLogo from "./BrandLogo.vue";

defineProps<{
  title: JournalViewTitle;
}>();

const auth = useAuthStore();
const open = ref(false);

const initials = computed(() => auth.displayName.slice(0, 2).toUpperCase());

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/journal", label: "Trade journal", icon: BookOpen },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/strategies", label: "Strategies", icon: Layers },
  { to: "/notes", label: "Notebook", icon: NotebookPen },
];
</script>

<template>
  <div class="app-shell">
    <div
      class="mobile-backdrop"
      :class="{ open }"
      @click="open = false"
    />

    <aside class="sidebar" :class="{ open }">
      <BrandLogo />

      <div class="workspace">
        <span class="workspace-icon">
          <Layers :size="15" />
        </span>
        <div>
          <strong>{{ auth.user ? "Personal account" : "Demo account" }}</strong>
          <small>{{ auth.user ? "Private workspace" : "Sample trading data" }}</small>
        </div>
        <ChevronDown :size="13" class="ml-auto text-muted-foreground" />
      </div>

      <div class="nav-caption">WORKSPACE</div>

      <nav class="nav-list">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          @click="open = false"
        >
          <component :is="item.icon" />
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="sidebar-bottom">
        <RouterLink to="/settings" class="nav-link" @click="open = false">
          <Settings />
          Settings
        </RouterLink>

        <div v-if="!auth.user" class="sidebar-note">
          <p>
            A better trader starts
            <br />
            with a better journal.
          </p>
          <AppButton to="/auth" variant="outline" size="sm" class="w-full">
            Create your account
            <ArrowUpRight />
          </AppButton>
        </div>

        <div class="user-block">
          <span class="user-avatar">{{ initials }}</span>
          <div>
            <strong>{{ auth.displayName }}</strong>
            <small>{{ auth.user ? "Personal workspace" : "Preview workspace" }}</small>
          </div>
          <AppButton
            v-if="auth.user"
            size="icon"
            variant="ghost"
            class="ml-auto"
            title="Sign out"
            aria-label="Sign out"
            @click="auth.signOut()"
          >
            <LogOut />
          </AppButton>
          <AppButton
            v-else
            to="/auth"
            size="icon"
            variant="ghost"
            class="ml-auto"
            title="Sign in"
          >
            <ArrowUpRight />
          </AppButton>
        </div>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="breadcrumb">
          <AppButton
            size="icon"
            variant="ghost"
            class="mobile-menu"
            :aria-label="open ? 'Close menu' : 'Open menu'"
            @click="open = !open"
          >
            <X v-if="open" />
            <Menu v-else />
          </AppButton>
          <House />
          <span>Workspace</span>
          <ChevronRight />
          <span>{{ title }}</span>
        </div>

        <div class="top-actions">
          <span class="demo-badge">
            <i class="status-dot" />
            {{ auth.user ? "Private account" : "Demo account" }}
          </span>
          <span class="top-divider" />
          <RouterLink
            v-if="auth.user"
            to="/settings"
            class="user-avatar"
            aria-label="Account settings"
          >
            {{ initials }}
          </RouterLink>
          <AppButton v-else to="/auth" variant="ghost" size="sm">
            Sign in
            <ArrowUpRight />
          </AppButton>
        </div>
      </header>

      <slot />
    </div>
  </div>
</template>

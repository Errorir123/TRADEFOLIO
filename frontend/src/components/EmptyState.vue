<script setup lang="ts">
import { BookOpen, Layers, NotebookPen, Plus } from "lucide-vue-next";
import AppButton from "./AppButton.vue";

withDefaults(
  defineProps<{
    title: string;
    text: string;
    icon?: "trade" | "strategy" | "note";
    action?: string;
  }>(),
  {
    icon: "trade",
  },
);

const emit = defineEmits<{
  action: [];
}>();
</script>

<template>
  <div class="empty-state">
    <Layers v-if="icon === 'strategy'" />
    <NotebookPen v-else-if="icon === 'note'" />
    <BookOpen v-else />
    <h3>{{ title }}</h3>
    <p>{{ text }}</p>
    <AppButton v-if="action" @click="emit('action')">
      <Plus />
      {{ action }}
    </AppButton>
  </div>
</template>

<script setup lang="ts">
import { CheckCircle2, AlertCircle, X } from "lucide-vue-next";
import { useToastStore } from "@/stores/toast";

const toast = useToastStore();
</script>

<template>
  <div
    class="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2"
    aria-live="polite"
  >
    <div
      v-for="item in toast.items"
      :key="item.id"
      class="flex items-center gap-2.5 rounded-md border border-border bg-card px-4 py-3 text-sm text-foreground shadow-lg"
    >
      <CheckCircle2
        v-if="item.type === 'success'"
        class="h-4 w-4 shrink-0 text-[var(--profit)]"
      />
      <AlertCircle
        v-else
        class="h-4 w-4 shrink-0 text-[var(--loss)]"
      />
      <span class="flex-1">{{ item.message }}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        class="opacity-60 hover:opacity-100"
        @click="toast.dismiss(item.id)"
      >
        <X class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>

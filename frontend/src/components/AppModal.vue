<script setup lang="ts">
import { X } from "lucide-vue-next";
import { onMounted, onUnmounted } from "vue";

const props = withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    bodyClass?: string;
    closable?: boolean;
  }>(),
  {
    closable: true,
    bodyClass: "",
  },
);

const emit = defineEmits<{
  close: [];
}>();

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && props.closable) {
    emit("close");
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 bg-overlay"
      aria-hidden="true"
      @click="closable && emit('close')"
    />
    <div
      role="dialog"
      aria-modal="true"
      class="fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-border bg-background p-6 shadow-lg"
      :class="bodyClass"
    >
      <div class="flex flex-col gap-1.5 pr-6">
        <h2 class="text-lg font-semibold leading-none tracking-tight">
          {{ title }}
        </h2>
        <p v-if="subtitle" class="text-sm text-muted-foreground">
          {{ subtitle }}
        </p>
      </div>
      <button
        v-if="closable"
        type="button"
        aria-label="Close"
        class="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100"
        @click="emit('close')"
      >
        <X class="h-4 w-4" />
      </button>
      <slot />
    </div>
  </Teleport>
</template>

import { defineStore } from "pinia";
import { ref } from "vue";

export interface ToastItem {
  id: number;
  type: "success" | "error";
  message: string;
}

export const useToastStore = defineStore("toast", () => {
  const items = ref<ToastItem[]>([]);
  let nextId = 1;

  function push(type: "success" | "error", message: string) {
    const id = nextId++;
    items.value.push({ id, type, message });
    window.setTimeout(() => dismiss(id), 3800);
  }

  function success(message: string) {
    push("success", message);
  }

  function error(message: string) {
    push("error", message);
  }

  function dismiss(id: number) {
    items.value = items.value.filter((item) => item.id !== id);
  }

  return { items, success, error, dismiss };
});

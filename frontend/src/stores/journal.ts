import { defineStore } from "pinia";
import { ref } from "vue";
import { api } from "@/lib/api";
import type { JournalData } from "@/types/journal";
import { useAuthStore } from "./auth";

const EMPTY_JOURNAL: JournalData = {
  trades: [],
  strategies: [],
  notes: [],
  profile: {
    display_name: "Demo trader",
    currency: "USD",
  },
};

export const useJournalStore = defineStore("journal", () => {
  const data = ref<JournalData>(EMPTY_JOURNAL);
  const loading = ref(true);
  const error = ref<string | null>(null);
  const loadedForKey = ref<string | null>(null);

  async function load(force = false) {
    const auth = useAuthStore();
    const key = auth.user ? `user:${auth.user.id}` : "demo";
    if (!force && loadedForKey.value === key && !error.value) {
      return;
    }

    loading.value = true;
    error.value = null;

    try {
      data.value = auth.user ? await api.getJournal() : await api.getDemo();
      loadedForKey.value = key;
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : "Could not load your journal.";
    } finally {
      loading.value = false;
    }
  }

  function invalidate() {
    loadedForKey.value = null;
  }

  return { data, loading, error, load, invalidate };
});

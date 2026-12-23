import type { User } from "@supabase/supabase-js";
import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { getSupabaseClient } from "@/lib/supabase";

export const useAuthStore = defineStore("auth", () => {
  const user = ref<User | null>(null);
  const ready = ref(false);
  let initialized = false;

  const displayName = computed(() =>
    String(
      user.value?.user_metadata?.display_name ??
        user.value?.email?.split("@")[0] ??
        "Demo trader",
    ),
  );

  async function refreshUser() {
    try {
      const { data } = await getSupabaseClient().auth.getUser();
      user.value = data.user ?? null;
    } catch {
      user.value = null;
    } finally {
      ready.value = true;
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const supabase = getSupabaseClient();
    supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        user.value = null;
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        void refreshUser();
      }
    });

    void refreshUser();
  }

  async function signOut() {
    try {
      await getSupabaseClient().auth.signOut();
    } finally {
      user.value = null;
    }
  }

  return { user, ready, displayName, init, refreshUser, signOut };
});

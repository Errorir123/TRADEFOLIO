<script setup lang="ts">
import { ArrowUpRight, Info } from "lucide-vue-next";
import { reactive, ref, watch } from "vue";
import { api } from "@/lib/api";
import { getSupabaseClient } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type { Currency, Profile } from "@/types/journal";
import AppButton from "./AppButton.vue";

const props = defineProps<{
  profile: Profile;
}>();

const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

const profileForm = reactive<{
  display_name: string;
  currency: Currency;
}>({
  display_name: props.profile.display_name,
  currency: props.profile.currency,
});

watch(
  () => props.profile,
  (next) => {
    profileForm.display_name = next.display_name;
    profileForm.currency = next.currency;
  },
);

const passwordForm = reactive({
  current_password: "",
  password: "",
});

const savingProfile = ref(false);
const updatingPassword = ref(false);
const error = ref("");

async function handleSaveProfile() {
  error.value = "";
  savingProfile.value = true;
  try {
    await api.saveProfile({
      display_name: profileForm.display_name,
      currency: profileForm.currency,
    });
    journal.invalidate();
    await journal.load(true);
    toast.success("Profile saved");
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : "Could not save profile.";
  } finally {
    savingProfile.value = false;
  }
}

async function handleUpdatePassword() {
  error.value = "";
  if (passwordForm.password.length < 8) {
    error.value = "Use at least 8 characters.";
    return;
  }

  updatingPassword.value = true;
  const { error: err } = await getSupabaseClient().auth.updateUser({
    password: passwordForm.password,
  });
  updatingPassword.value = false;

  if (err) {
    error.value = err.message;
    return;
  }

  passwordForm.current_password = "";
  passwordForm.password = "";
  toast.success("Password updated");
}
</script>

<template>
  <template v-if="auth.user">
    <section class="settings-section">
      <h2>Personal profile</h2>
      <form @submit.prevent="handleSaveProfile">
        <div class="field">
          <label for="display_name">Display name</label>
          <input
            id="display_name"
            v-model="profileForm.display_name"
            maxlength="100"
          />
        </div>

        <div class="field">
          <label for="email">Email address</label>
          <input id="email" :value="auth.user.email ?? ''" readonly />
        </div>

        <div class="field">
          <label for="currency">Reporting currency (display only)</label>
          <select id="currency" v-model="profileForm.currency">
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </div>

        <p>
          Prices and P&amp;L are recorded in your reporting currency. No
          exchange-rate conversion is applied.
        </p>

        <AppButton type="submit" :disabled="savingProfile">
          {{ savingProfile ? "Saving…" : "Save profile" }}
        </AppButton>
      </form>
    </section>

    <section class="settings-section">
      <h2>Change password</h2>
      <form @submit.prevent="handleUpdatePassword">
        <div class="field">
          <label for="current_password">Current password</label>
          <input
            id="current_password"
            v-model="passwordForm.current_password"
            type="password"
            required
            autocomplete="current-password"
          />
        </div>

        <div class="field">
          <label for="new_password">New password</label>
          <input
            id="new_password"
            v-model="passwordForm.password"
            type="password"
            minlength="8"
            required
            autocomplete="new-password"
          />
        </div>

        <AppButton type="submit" variant="outline" :disabled="updatingPassword">
          {{ updatingPassword ? "Updating…" : "Update password" }}
        </AppButton>
      </form>
    </section>

    <p v-if="error" class="form-error" role="alert">{{ error }}</p>

    <section class="settings-section">
      <h2>Account session</h2>
      <AppButton variant="outline" @click="auth.signOut()">Sign out</AppButton>
    </section>
  </template>

  <div v-else class="notice">
    <span>
      <Info :size="16" class="inline mr-2" />
      Sign in to manage your profile and account.
    </span>
    <AppButton to="/auth">
      Sign in
      <ArrowUpRight />
    </AppButton>
  </div>
</template>

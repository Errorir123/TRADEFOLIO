<script setup lang="ts">
import { reactive, ref } from "vue";
import AppButton from "@/components/AppButton.vue";
import BrandLogo from "@/components/BrandLogo.vue";
import { getSupabaseClient } from "@/lib/supabase";

const busy = ref(false);
const error = ref("");
const success = ref(false);

const form = reactive({
  password: "",
  confirm: "",
});

async function handleSubmit() {
  error.value = "";
  if (form.password !== form.confirm) {
    error.value = "Passwords do not match.";
    return;
  }

  const recovery =
    new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user && !recovery) {
    error.value = "This link has expired. Request a new password reset link.";
    return;
  }

  busy.value = true;
  const { error: err } = await supabase.auth.updateUser({
    password: form.password,
  });
  busy.value = false;

  if (err) {
    error.value = err.message;
  } else {
    success.value = true;
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-layout">
      <BrandLogo />
      <h1>Set a new password</h1>
      <p class="auth-intro">A fresh start for your account.</p>

      <div v-if="success" class="auth-success">
        Your password has been updated.
        <AppButton to="/" class="w-full mt-4">
          Return to your journal
        </AppButton>
      </div>

      <form v-else @submit.prevent="handleSubmit">
        <div class="field">
          <label for="new-password">New password</label>
          <input
            id="new-password"
            v-model="form.password"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
          />
        </div>

        <div class="field">
          <label for="confirm-password">Confirm password</label>
          <input
            id="confirm-password"
            v-model="form.confirm"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
          />
        </div>

        <p v-if="error" class="form-error mb-4" role="alert">{{ error }}</p>

        <AppButton type="submit" class="w-full" :disabled="busy">
          {{ busy ? "Updating…" : "Update password" }}
        </AppButton>
      </form>

      <div class="auth-links">
        <RouterLink to="/auth">Back to sign in</RouterLink>
      </div>
    </div>
  </main>
</template>

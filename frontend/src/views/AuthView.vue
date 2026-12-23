<script setup lang="ts">
import type { Provider } from "@supabase/supabase-js";
import { ArrowLeft } from "lucide-vue-next";
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import AppButton from "@/components/AppButton.vue";
import BrandLogo from "@/components/BrandLogo.vue";
import { getSupabaseClient } from "@/lib/supabase";

const router = useRouter();

const mode = ref<"login" | "signup" | "forgot">("login");
const busy = ref(false);
const error = ref("");
const success = ref("");

const form = reactive({
  name: "",
  email: "",
  password: "",
});

function switchMode(nextMode: "login" | "signup" | "forgot") {
  mode.value = nextMode;
  error.value = "";
  success.value = "";
}

async function handleSubmit() {
  busy.value = true;
  error.value = "";
  success.value = "";

  const supabase = getSupabaseClient();
  try {
    if (mode.value === "forgot") {
      const { error: err } = await supabase.auth.resetPasswordForEmail(
        form.email,
        { redirectTo: `${window.location.origin}/reset-password` },
      );
      if (err) throw err;
      success.value = "Check your email for a secure password reset link.";
    } else if (mode.value === "signup") {
      const { data, error: err } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { display_name: form.name },
        },
      });
      if (err) throw err;
      if (data.session) {
        await router.push("/");
      } else {
        success.value =
          "Check your email to confirm your account, then sign in to start your journal.";
      }
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });
      if (err) throw err;
      await router.push("/");
    }
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : "Something went wrong. Please try again.";
  } finally {
    busy.value = false;
  }
}

async function handleOAuth(provider: Provider) {
  error.value = "";
  busy.value = true;
  try {
    const { error: err } = await getSupabaseClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (err) throw err;
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Could not sign in.";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-layout">
      <BrandLogo />

      <h1>
        {{
          mode === "signup"
            ? "Start your trading journal"
            : mode === "forgot"
              ? "Reset your password"
              : "Welcome back"
        }}
      </h1>
      <p class="auth-intro">
        {{
          mode === "signup"
            ? "Every trade is a chance to get better."
            : mode === "forgot"
              ? "We’ll send you a secure reset link."
              : "Your next chapter starts with a clearer picture."
        }}
      </p>

      <div v-if="success" class="auth-success" role="status">
        {{ success }}
        <AppButton variant="ghost" class="mt-4" @click="switchMode('login')">
          Back to sign in
        </AppButton>
      </div>

      <template v-else>
        <form @submit.prevent="handleSubmit">
          <div v-if="mode === 'signup'" class="field">
            <label for="name">Display name</label>
            <input
              id="name"
              v-model="form.name"
              required
              maxlength="100"
              autocomplete="name"
              placeholder="Your name"
            />
          </div>

          <div class="field">
            <label for="email">Email address</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              autocomplete="email"
              placeholder="you@example.com"
            />
          </div>

          <div v-if="mode !== 'forgot'" class="field">
            <label for="password">
              Password
              <AppButton
                v-if="mode === 'login'"
                type="button"
                variant="link"
                size="sm"
                class="h-auto p-0 text-xs"
                @click="switchMode('forgot')"
              >
                Forgot password?
              </AppButton>
            </label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              required
              :minlength="mode === 'signup' ? 8 : 1"
              :autocomplete="
                mode === 'signup' ? 'new-password' : 'current-password'
              "
              :placeholder="
                mode === 'signup' ? 'At least 8 characters' : 'Your password'
              "
            />
          </div>

          <p v-if="error" class="form-error mb-4" role="alert">{{ error }}</p>

          <AppButton type="submit" class="w-full" :disabled="busy">
            {{
              busy
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Sign in"
            }}
          </AppButton>
        </form>

        <template v-if="mode !== 'forgot'">
          <div class="auth-divider">or continue with</div>
          <div class="auth-provider-grid">
            <AppButton
              variant="google"
              class="w-full"
              :disabled="busy"
              @click="handleOAuth('google')"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </AppButton>

            <AppButton
              variant="google"
              class="w-full"
              :disabled="busy"
              @click="handleOAuth('github')"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.16c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.28-5.27-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.71 5.39-5.29 5.68.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7z"
                />
              </svg>
              GitHub
            </AppButton>

            <AppButton
              variant="google"
              class="w-full"
              :disabled="busy"
              @click="handleOAuth('azure')"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#F25022" d="M2 2h9v9H2z" />
                <path fill="#7FBA00" d="M13 2h9v9h-9z" />
                <path fill="#00A4EF" d="M2 13h9v9H2z" />
                <path fill="#FFB900" d="M13 13h9v9h-9z" />
              </svg>
              Microsoft
            </AppButton>

            <AppButton
              variant="google"
              class="w-full"
              :disabled="busy"
              @click="handleOAuth('apple')"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M16.7 12.8c0-3 2.45-4.44 2.56-4.51a5.48 5.48 0 0 0-4.31-2.33c-1.81-.19-3.57 1.09-4.49 1.09-.94 0-2.36-1.07-3.89-1.04a5.74 5.74 0 0 0-4.83 2.95c-2.08 3.6-.53 8.89 1.47 11.8 1 1.43 2.16 3.02 3.69 2.96 1.49-.06 2.05-.95 3.84-.95 1.78 0 2.31.95 3.85.92 1.59-.02 2.59-1.44 3.55-2.88a12.7 12.7 0 0 0 1.62-3.3 5.19 5.19 0 0 1-3.06-4.71zm-2.96-8.1A5.18 5.18 0 0 0 15.92 1a5.3 5.3 0 0 0-3.48 1.78 4.98 4.98 0 0 0-1.2 3.61 4.4 4.4 0 0 0 3.5-1.71z"
                />
              </svg>
              Apple
            </AppButton>
          </div>
        </template>
      </template>

      <div class="auth-links">
        <AppButton
          v-if="mode === 'forgot'"
          variant="link"
          @click="switchMode('login')"
        >
          Back to sign in
        </AppButton>
        <template v-else>
          {{
            mode === "login" ? "New to Tradefolio?" : "Already have an account?"
          }}
          <AppButton
            variant="link"
            class="h-auto p-0"
            @click="switchMode(mode === 'login' ? 'signup' : 'login')"
          >
            {{ mode === "login" ? "Create an account" : "Sign in" }}
          </AppButton>
        </template>
      </div>

      <div class="auth-links">
        <RouterLink to="/" class="inline-flex items-center gap-2">
          <ArrowLeft :size="13" />
          Back to workspace
        </RouterLink>
      </div>
    </div>
  </main>
</template>

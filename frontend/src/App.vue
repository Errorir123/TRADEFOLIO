<script setup lang="ts">
import { onMounted } from "vue";
import ToastContainer from "@/components/ToastContainer.vue";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();

onMounted(() => {
  auth.init();
});
</script>

<template>
  <RouterView />
  <ToastContainer />
</template>

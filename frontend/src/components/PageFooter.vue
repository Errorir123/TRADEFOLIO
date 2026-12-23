<script setup lang="ts">
import { Copyright } from "lucide-vue-next";

const year = new Date().getUTCFullYear();
</script>

<template>
  <footer class="page-footer">
    <span>
      <Copyright />
      {{ year }} Tradefolio · Every trade tells a story.
    </span>
    <span>Built for the long game.</span>
  </footer>
</template>

<script setup lang="ts">
import { Copy, Pencil, Trash2 } from "lucide-vue-next";
import { computed, ref } from "vue";
import { api } from "@/lib/api";
import { formatCurrency, tradeNetPnl } from "@/lib/metrics";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type { Currency, Trade } from "@/types/journal";
import AppButton from "../AppButton.vue";
import AppModal from "../AppModal.vue";

const props = withDefaults(
  defineProps<{
    trade: Trade;
    currency?: Currency;
  }>(),
  {
    currency: "USD",
  },
);

const emit = defineEmits<{
  close: [];
  edit: [];
  repeat: [];
}>();

const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

const confirmingDelete = ref(false);
const deleting = ref(false);

const net = computed(() => tradeNetPnl(props.trade));

const detailItems = computed(() => [
  ["Entry", props.trade.entry_price],
  ["Exit", props.trade.exit_price ?? "Open"],
  ["Quantity", props.trade.quantity],
  ["Fees", formatCurrency(props.trade.fees, props.currency)],
  ["Strategy", props.trade.strategy || "—"],
  ["Mindset", props.trade.emotion],
]);

async function handleDelete() {
  if (!confirmingDelete.value) {
    confirmingDelete.value = true;
    return;
  }

  deleting.value = true;
  try {
    await api.deleteTrade(props.trade.id);
    journal.invalidate();
    await journal.load(true);
    toast.success("Trade deleted");
    emit("close");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Could not delete trade.");
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <AppModal
    :title="`${trade.symbol} — ${trade.exit_price === null ? 'Open' : formatCurrency(net, currency)}`"
    :subtitle="`${trade.side} · ${trade.market} · ${trade.opened_at}`"
    @close="emit('close')"
  >
    <div class="trade-detail">
      <div v-for="[label, value] in detailItems" :key="String(label)">
        <small>{{ label }}</small>
        <span>{{ value }}</span>
      </div>
    </div>

    <div class="trade-reflection">
      {{ trade.notes || "No reflection added." }}
    </div>

    <div v-if="auth.user" class="form-actions">
      <AppButton variant="ghost" @click="emit('repeat')">
        <Copy />
        Repeat setup
      </AppButton>
      <AppButton
        variant="destructive"
        :disabled="deleting"
        @click="handleDelete"
      >
        <Trash2 />
        {{ confirmingDelete ? "Confirm delete" : "Delete" }}
      </AppButton>
      <AppButton variant="outline" @click="emit('edit')">
        <Pencil />
        Edit trade
      </AppButton>
    </div>
  </AppModal>
</template>

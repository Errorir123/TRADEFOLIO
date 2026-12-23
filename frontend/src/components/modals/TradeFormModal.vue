<script setup lang="ts">
import { ArrowUpRight } from "lucide-vue-next";
import { computed, reactive, ref } from "vue";
import { api } from "@/lib/api";
import {
  EMOTIONS,
  MARKETS,
  SIDES,
  formatCurrency,
  tradeNetPnl,
  tradeSchema,
} from "@/lib/metrics";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type { Currency, Strategy, Trade } from "@/types/journal";
import AppButton from "../AppButton.vue";
import AppModal from "../AppModal.vue";

const props = withDefaults(
  defineProps<{
    trade: Trade | null;
    strategies: Strategy[];
    repeat?: boolean;
    currency?: Currency;
  }>(),
  {
    repeat: false,
    currency: "USD",
  },
);

const emit = defineEmits<{
  close: [];
}>();

const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

const today = new Date().toISOString().slice(0, 10);
const isEditing = computed(() => Boolean(props.trade && !props.repeat));

const status = ref<"Closed" | "Open">(
  props.repeat || props.trade?.exit_price === null ? "Open" : "Closed",
);

const form = reactive({
  symbol: props.trade?.symbol ?? "",
  market: props.trade?.market ?? "Stocks",
  side: props.trade?.side ?? "Long",
  entry_price: props.repeat ? "" : String(props.trade?.entry_price ?? ""),
  exit_price: props.repeat ? "" : String(props.trade?.exit_price ?? ""),
  quantity: String(props.trade?.quantity ?? ""),
  fees: String(props.trade?.fees ?? 0),
  risk: String(props.trade?.risk ?? 0),
  opened_at: props.repeat ? today : props.trade?.opened_at ?? today,
  closed_at: props.repeat ? today : props.trade?.closed_at ?? today,
  strategy: props.trade?.strategy ?? "",
  emotion: props.trade?.emotion ?? "Focused",
  notes: props.repeat ? "" : props.trade?.notes ?? "",
});

const strategyOptions = computed(() => {
  const names = [
    ...props.strategies.map((s) => s.name),
    ...(props.trade?.strategy ? [props.trade.strategy] : []),
  ];
  return ["", ...new Set(names)];
});

const livePreviewPnl = computed<number | null>(() => {
  const entry = Number(form.entry_price);
  const exit = Number(form.exit_price);
  const quantity = Number(form.quantity);
  const fees = Number(form.fees);
  if (entry > 0 && exit > 0 && quantity > 0 && fees >= 0) {
    return tradeNetPnl({
      entry_price: entry,
      exit_price: exit,
      quantity,
      fees,
      side: form.side === "Short" ? "Short" : "Long",
    });
  }
  return null;
});

const busy = ref(false);
const error = ref("");

async function handleSubmit() {
  error.value = "";
  const parsed = tradeSchema.safeParse({
    symbol: form.symbol,
    market: form.market,
    side: form.side,
    entry_price: Number(form.entry_price),
    exit_price: status.value === "Open" ? null : Number(form.exit_price),
    quantity: Number(form.quantity),
    fees: Number(form.fees),
    risk: Number(form.risk),
    strategy: form.strategy,
    opened_at: form.opened_at,
    closed_at: status.value === "Open" ? null : form.closed_at,
    notes: form.notes,
    emotion: form.emotion,
  });

  if (!parsed.success) {
    error.value =
      parsed.error.issues[0]?.message ?? "Check your trade details.";
    return;
  }

  busy.value = true;
  try {
    await api.saveTrade(
      parsed.data,
      isEditing.value && props.trade ? props.trade.id : undefined,
    );
    journal.invalidate();
    await journal.load(true);
    toast.success(isEditing.value ? "Trade updated" : "Trade recorded");
    emit("close");
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : "Could not save trade.";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AppModal
    :title="repeat ? 'Repeat setup' : trade ? 'Edit trade' : 'Record a trade'"
    :subtitle="
      auth.user
        ? 'Keep a clear record of your execution.'
        : 'Create an account to start your personal journal.'
    "
    body-class="modal-body"
    @close="emit('close')"
  >
    <form v-if="auth.user" @submit.prevent="handleSubmit">
      <div class="form-grid">
        <div class="field">
          <label for="symbol">Symbol</label>
          <input
            id="symbol"
            v-model="form.symbol"
            required
            maxlength="20"
            placeholder="e.g. AAPL, EUR/USD"
          />
        </div>

        <div class="field">
          <label for="market">Market</label>
          <select id="market" v-model="form.market">
            <option v-for="m in MARKETS" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>

        <div class="field">
          <label for="side">Direction</label>
          <select id="side" v-model="form.side">
            <option v-for="s in SIDES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>

        <div class="field">
          <label for="status">Status</label>
          <select id="status" v-model="status">
            <option value="Closed">Closed</option>
            <option value="Open">Open</option>
          </select>
        </div>

        <div class="field">
          <label for="entry_price">Entry price</label>
          <input
            id="entry_price"
            v-model="form.entry_price"
            type="number"
            step="any"
            min="0.00000001"
            required
          />
        </div>

        <div v-if="status === 'Closed'" class="field">
          <label for="exit_price">Exit price</label>
          <input
            id="exit_price"
            v-model="form.exit_price"
            type="number"
            step="any"
            min="0.00000001"
            required
          />
        </div>

        <div class="field">
          <label for="quantity">Quantity / units</label>
          <input
            id="quantity"
            v-model="form.quantity"
            type="number"
            step="any"
            min="0.00000001"
            required
          />
        </div>

        <div class="field">
          <label for="fees">Total fees</label>
          <input
            id="fees"
            v-model="form.fees"
            type="number"
            step="any"
            min="0"
            required
          />
        </div>

        <div class="field">
          <label for="risk">Risk amount</label>
          <input
            id="risk"
            v-model="form.risk"
            type="number"
            step="any"
            min="0"
            required
          />
        </div>

        <div class="field">
          <label for="opened_at">Entry date</label>
          <input id="opened_at" v-model="form.opened_at" type="date" required />
        </div>

        <div v-if="status === 'Closed'" class="field">
          <label for="closed_at">Closing date</label>
          <input id="closed_at" v-model="form.closed_at" type="date" required />
        </div>

        <div class="field">
          <label for="strategy">Strategy</label>
          <select id="strategy" v-model="form.strategy">
            <option v-for="s in strategyOptions" :key="s" :value="s">
              {{ s || "No strategy" }}
            </option>
          </select>
        </div>

        <div class="field">
          <label for="emotion">Mindset</label>
          <select id="emotion" v-model="form.emotion">
            <option v-for="e in EMOTIONS" :key="e" :value="e">{{ e }}</option>
          </select>
        </div>

        <div class="field field-full">
          <label for="notes">Trade reflection</label>
          <textarea
            id="notes"
            v-model="form.notes"
            rows="3"
            maxlength="10000"
            placeholder="What went well? What would you do differently?"
          />
        </div>
      </div>

      <div class="entry-preview">
        <span>Net P&amp;L · after fees</span>
        <strong
          :class="livePreviewPnl !== null && livePreviewPnl < 0 ? 'negative' : 'positive'"
        >
          {{
            status === "Open"
              ? "Open position"
              : livePreviewPnl === null
                ? "—"
                : formatCurrency(livePreviewPnl, currency)
          }}
        </strong>
      </div>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="form-actions">
        <AppButton type="button" variant="outline" @click="emit('close')">
          Cancel
        </AppButton>
        <AppButton type="submit" :disabled="busy">
          {{ busy ? "Saving…" : "Save trade" }}
        </AppButton>
      </div>
    </form>

    <template v-else>
      <p class="text-sm text-muted-foreground">
        Your trades and reflections will be private to your account.
      </p>
      <AppButton to="/auth">
        Sign in to record trades
        <ArrowUpRight />
      </AppButton>
    </template>
  </AppModal>
</template>

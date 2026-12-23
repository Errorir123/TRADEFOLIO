<script setup lang="ts">
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
import { computed, ref } from "vue";
import { formatCurrency, tradeNetPnl } from "@/lib/metrics";
import type { Currency, Trade } from "@/types/journal";
import AppButton from "./AppButton.vue";

const props = withDefaults(
  defineProps<{
    trades: Trade[];
    small?: boolean;
    currency?: Currency;
    demo?: boolean;
    selectable?: boolean;
  }>(),
  {
    small: false,
    currency: "USD",
    demo: false,
    selectable: false,
  },
);

const emit = defineEmits<{
  select: [date: string];
}>();

const currentMonth = ref(
  props.demo
    ? new Date(2026, 10, 1)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
);

const year = computed(() => currentMonth.value.getFullYear());
const month = computed(() => currentMonth.value.getMonth());
const monthPrefix = computed(
  () => `${year.value}-${String(month.value + 1).padStart(2, "0")}`,
);
const monthTitle = computed(() =>
  currentMonth.value.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  }),
);

const todayStr = new Date().toISOString().slice(0, 10);

const dayAggregates = computed(() => {
  const map = new Map<string, { value: number; count: number }>();
  props.trades
    .filter((t) => t.closed_at?.startsWith(monthPrefix.value))
    .forEach((t) => {
      const date = t.closed_at ?? "";
      const prev = map.get(date) ?? { value: 0, count: 0 };
      map.set(date, {
        value: prev.value + tradeNetPnl(t),
        count: prev.count + 1,
      });
    });
  return map;
});

const calendarDays = computed(() => {
  const leadingBlanks = (new Date(year.value, month.value, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year.value, month.value + 1, 0).getDate();
  const totalCells = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7;

  return Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - leadingBlanks + 1;
    if (dayNum < 1 || dayNum > daysInMonth) {
      return { key: `blank-${i}`, blank: true as const };
    }
    const iso = `${monthPrefix.value}-${String(dayNum).padStart(2, "0")}`;
    const summary = dayAggregates.value.get(iso) ?? null;
    return {
      key: iso,
      blank: false as const,
      dayNum,
      iso,
      summary,
      isToday: iso === todayStr,
    };
  });
});

const smallLabels = ["M", "T", "W", "T", "F", "S", "S"];
const largeLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function shiftMonth(delta: number) {
  currentMonth.value = new Date(year.value, month.value + delta, 1);
}
</script>

<template>
  <section class="panel">
    <div class="calendar-header">
      <div>
        <h2>{{ small ? "Trading calendar" : monthTitle }}</h2>
        <p v-if="small" class="panel-subtitle">{{ monthTitle }}</p>
      </div>
      <div class="calendar-controls">
        <AppButton
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          title="Previous month"
          @click="shiftMonth(-1)"
        >
          <ChevronLeft />
        </AppButton>
        <AppButton
          variant="ghost"
          size="icon"
          aria-label="Next month"
          title="Next month"
          @click="shiftMonth(1)"
        >
          <ChevronRight />
        </AppButton>
      </div>
    </div>

    <div :class="small ? 'calendar-small' : 'calendar-large'">
      <div class="calendar-grid">
        <div
          v-for="(label, idx) in small ? smallLabels : largeLabels"
          :key="idx"
          class="calendar-day-label"
        >
          {{ label }}
        </div>

        <template v-for="cell in calendarDays" :key="cell.key">
          <div v-if="cell.blank" class="calendar-cell blank" />
          <AppButton
            v-else-if="selectable"
            variant="ghost"
            class="calendar-cell h-auto p-0"
            :class="[
              cell.summary ? (cell.summary.value >= 0 ? 'gain' : 'loss') : '',
              cell.isToday ? 'today' : '',
            ]"
            :aria-label="`View trades on ${cell.iso}`"
            @click="emit('select', cell.iso)"
          >
            <span>{{ cell.dayNum }}</span>
            <template v-if="cell.summary">
              <small>
                {{
                  small
                    ? `${cell.summary.value >= 0 ? "+" : "−"}${Math.round(Math.abs(cell.summary.value))}`
                    : formatCurrency(cell.summary.value, currency)
                }}
              </small>
              <small v-if="!small" class="trade-count">
                {{ cell.summary.count }}
                {{ cell.summary.count === 1 ? "trade" : "trades" }}
              </small>
            </template>
          </AppButton>
          <div
            v-else
            class="calendar-cell"
            :class="[
              cell.summary ? (cell.summary.value >= 0 ? 'gain' : 'loss') : '',
              cell.isToday ? 'today' : '',
            ]"
          >
            <span>{{ cell.dayNum }}</span>
            <template v-if="cell.summary">
              <small>
                {{
                  small
                    ? `${cell.summary.value >= 0 ? "+" : "−"}${Math.round(Math.abs(cell.summary.value))}`
                    : formatCurrency(cell.summary.value, currency)
                }}
              </small>
              <small v-if="!small" class="trade-count">
                {{ cell.summary.count }}
                {{ cell.summary.count === 1 ? "trade" : "trades" }}
              </small>
            </template>
          </div>
        </template>
      </div>

      <div v-if="small" class="calendar-legend">
        <span><i />Profitable</span>
        <span><i class="loss-key" />Losing</span>
        <span>— No trades</span>
      </div>
    </div>
  </section>
</template>

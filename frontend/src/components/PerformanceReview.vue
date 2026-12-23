<script setup lang="ts">
import { BarChart3 } from "lucide-vue-next";
import { computed, ref } from "vue";
import {
  buildBreakdown,
  buildSessionInsights,
  formatCurrency,
} from "@/lib/metrics";
import type { BreakdownDimension, Currency, Trade } from "@/types/journal";
import AppButton from "./AppButton.vue";

const props = withDefaults(
  defineProps<{
    trades: Trade[];
    currency?: Currency;
  }>(),
  {
    currency: "USD",
  },
);

const dimension = ref<BreakdownDimension>("strategy");

const tabs: { key: BreakdownDimension; label: string }[] = [
  { key: "strategy", label: "Setup" },
  { key: "market", label: "Market" },
  { key: "emotion", label: "Mindset" },
  { key: "weekday", label: "Weekday" },
];

const rows = computed(() => buildBreakdown(props.trades, dimension.value));
const insights = computed(() => buildSessionInsights(props.trades));
const maxAbsNet = computed(() =>
  Math.max(1, ...rows.value.map((row) => Math.abs(row.net))),
);

const columnHeading = computed(() => {
  switch (dimension.value) {
    case "emotion":
      return "Mindset";
    case "weekday":
      return "Weekday";
    case "market":
      return "Market";
    default:
      return "Setup";
  }
});
</script>

<template>
  <section class="performance-review">
    <div class="review-heading">
      <div>
        <span class="section-eyebrow">PERFORMANCE LAB</span>
        <h2>Where your edge lives</h2>
      </div>
      <span class="tag">Closed trades · Net of fees</span>
    </div>

    <div class="review-layout">
      <div class="comparison-view">
        <div
          class="comparison-tabs"
          role="group"
          aria-label="Compare performance by"
        >
          <AppButton
            v-for="tab in tabs"
            :key="tab.key"
            :variant="dimension === tab.key ? 'secondary' : 'ghost'"
            size="sm"
            :aria-pressed="dimension === tab.key"
            @click="dimension = tab.key"
          >
            {{ tab.label }}
          </AppButton>
        </div>

        <div v-if="rows.length" class="table-scroll">
          <table class="trade-table comparison-table">
            <thead>
              <tr>
                <th>{{ columnHeading }}</th>
                <th>Net P&amp;L</th>
                <th>Trades</th>
                <th>Win rate</th>
                <th>Avg. trade</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.name">
                <td>
                  <strong>{{ row.name }}</strong>
                  <progress
                    class="comparison-bar"
                    :class="{ 'loss-bar': row.net < 0 }"
                    :max="maxAbsNet"
                    :value="Math.abs(row.net)"
                    :aria-label="`${row.name} net result magnitude`"
                  />
                </td>
                <td class="mono" :class="row.net < 0 ? 'negative' : 'positive'">
                  {{ formatCurrency(row.net, currency) }}
                </td>
                <td class="mono">{{ row.count }}</td>
                <td class="mono">{{ row.winRate.toFixed(1) }}%</td>
                <td
                  class="mono"
                  :class="row.expectancy < 0 ? 'negative' : 'positive'"
                >
                  {{ formatCurrency(row.expectancy, currency) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="review-empty">
          <BarChart3 />
          <h3>No closed trades in this period</h3>
          <p>Your results will appear after a trade is closed.</p>
        </div>
      </div>

      <aside class="session-summary">
        <h3>Session ledger</h3>
        <dl>
          <div>
            <dt>Best day</dt>
            <dd
              :class="
                insights.bestDay && insights.bestDay.daily < 0
                  ? 'negative'
                  : 'positive'
              "
            >
              {{
                insights.bestDay
                  ? formatCurrency(insights.bestDay.daily, currency)
                  : "—"
              }}
              <small>{{ insights.bestDay?.date ?? "No closed trades" }}</small>
            </dd>
          </div>
          <div>
            <dt>Worst day</dt>
            <dd
              :class="
                insights.worstDay && insights.worstDay.daily < 0
                  ? 'negative'
                  : 'positive'
              "
            >
              {{
                insights.worstDay
                  ? formatCurrency(insights.worstDay.daily, currency)
                  : "—"
              }}
              <small>{{ insights.worstDay?.date ?? "No closed trades" }}</small>
            </dd>
          </div>
          <div>
            <dt>Fees paid</dt>
            <dd>
              {{ formatCurrency(insights.fees, currency) }}
              <small>Closed positions only</small>
            </dd>
          </div>
        </dl>
      </aside>
    </div>
  </section>
</template>

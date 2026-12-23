<script setup lang="ts">
import { ArrowUpRight, CalendarDays, Layers, Target } from "lucide-vue-next";
import { computed } from "vue";
import {
  buildBreakdown,
  buildSessionInsights,
  formatCurrency,
} from "@/lib/metrics";
import type { Currency, Trade } from "@/types/journal";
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

const insights = computed(() => buildSessionInsights(props.trades));
const topSetup = computed(() => buildBreakdown(props.trades, "strategy")[0]);
</script>

<template>
  <section class="insight-strip" aria-label="Trading highlights">
    <div>
      <Layers />
      <span>
        Leading setup
        <strong>{{ topSetup?.name ?? "—" }}</strong>
        <small>
          {{
            topSetup
              ? `${topSetup.count} closed trades · ${formatCurrency(topSetup.net, currency)}`
              : "No closed trades"
          }}
        </small>
      </span>
    </div>

    <div>
      <CalendarDays />
      <span>
        Profitable days
        <strong>
          {{ insights.positiveDays }}
          <em> / {{ insights.activeDays }}</em>
        </strong>
        <small>
          {{ insights.negativeDays }} losing · {{ insights.breakevenDays }} breakeven
        </small>
      </span>
    </div>

    <div>
      <Target />
      <span>
        Average R
        <strong>
          {{ insights.averageR === null ? "—" : `${insights.averageR.toFixed(2)}R` }}
        </strong>
        <small>{{ insights.riskTradeCount }} trades with defined risk</small>
      </span>
    </div>

    <AppButton
      to="/analytics"
      variant="ghost"
      size="icon"
      title="Explore performance insights"
      aria-label="Explore performance insights"
    >
      <ArrowUpRight />
    </AppButton>
  </section>
</template>

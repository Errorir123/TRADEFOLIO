<script setup lang="ts">
import { ArrowUpRight, Info, TrendingUp } from "lucide-vue-next";
import { computed } from "vue";
import { calculateMetrics, formatCurrency } from "@/lib/metrics";
import type { Currency, Trade } from "@/types/journal";

const props = withDefaults(
  defineProps<{
    trades: Trade[];
    currency?: Currency;
  }>(),
  {
    currency: "USD",
  },
);

const metrics = computed(() => calculateMetrics(props.trades));

const cards = computed(() => {
  const m = metrics.value;
  return [
    {
      label: "Net P&L",
      value: formatCurrency(m.net, props.currency),
      detail: `${m.count} closed trades`,
      color: m.net >= 0 ? "positive" : "negative",
      icon: TrendingUp,
    },
    {
      label: "Win rate",
      value: `${m.winRate.toFixed(1)}%`,
      detail: `${m.wins} wins / ${m.losses} losses`,
      color: "",
      icon: ArrowUpRight,
    },
    {
      label: "Profit factor",
      value: Number.isFinite(m.profitFactor) ? m.profitFactor.toFixed(2) : "∞",
      detail: "Gross profit / gross loss",
      color: "",
      icon: TrendingUp,
    },
    {
      label: "Average trade",
      value: formatCurrency(m.expectancy, props.currency),
      detail: "Net expectancy per trade",
      color: m.expectancy >= 0 ? "positive" : "negative",
      icon: ArrowUpRight,
    },
  ];
});
</script>

<template>
  <div class="stats-grid">
    <div v-for="(card, index) in cards" :key="card.label" class="stat">
      <div class="stat-label">
        {{ card.label }}
        <span :title="card.detail" :aria-label="card.detail">
          <Info />
        </span>
      </div>
      <div class="stat-value" :class="card.color">{{ card.value }}</div>
      <div class="stat-footer">
        <component :is="card.icon" :class="index === 0 ? 'positive' : ''" />
        {{ card.detail }}
      </div>
    </div>
  </div>
</template>

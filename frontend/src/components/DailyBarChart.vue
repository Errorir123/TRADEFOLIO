<script setup lang="ts">
import { computed, ref } from "vue";
import { buildEquityCurve, formatCurrency } from "@/lib/metrics";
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

const curve = computed(() => buildEquityCurve(props.trades));

const W = 560;
const H = 215;
const PAD = { top: 20, right: 15, bottom: 26, left: 50 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const bounds = computed(() => {
  const vals = curve.value.map((p) => p.daily);
  const rawMin = Math.min(0, ...vals);
  const rawMax = Math.max(0, ...vals);
  const span = rawMax - rawMin || 100;
  return {
    min: rawMin - span * 0.08,
    max: rawMax + span * 0.08,
  };
});

function yForValue(val: number): number {
  const { min, max } = bounds.value;
  return PAD.top + ((max - val) / (max - min)) * PLOT_H;
}

const bars = computed(() => {
  const n = curve.value.length;
  if (!n) return [];
  const step = PLOT_W / n;
  const barW = Math.max(4, Math.min(28, step * 0.65));
  const zeroY = yForValue(0);

  return curve.value.map((p, i) => {
    const valY = yForValue(p.daily);
    const x = PAD.left + i * step + (step - barW) / 2;
    const y = p.daily >= 0 ? valY : zeroY;
    const height = Math.max(1.5, Math.abs(zeroY - valY));
    return {
      date: p.date,
      daily: p.daily,
      x,
      y,
      width: barW,
      height,
      fill: p.daily < 0 ? "var(--loss)" : "var(--profit)",
    };
  });
});

const yTicks = computed(() => {
  const { min, max } = bounds.value;
  return Array.from({ length: 4 }, (_, i) => {
    const val = min + ((max - min) * i) / 3;
    return { val, y: yForValue(val) };
  });
});

const hoveredIndex = ref<number | null>(null);
const hoveredBar = computed(() =>
  hoveredIndex.value === null ? null : bars.value[hoveredIndex.value] ?? null,
);
</script>

<template>
  <section class="panel">
    <div class="panel-header">
      <h2 class="panel-title">Daily performance</h2>
    </div>

    <div class="equity-chart">
      <svg
        v-if="curve.length"
        :viewBox="`0 0 ${W} ${H}`"
        class="h-full w-full"
        preserveAspectRatio="none"
        @mouseleave="hoveredIndex = null"
      >
        <line
          v-for="tick in yTicks"
          :key="tick.val"
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="tick.y"
          :y2="tick.y"
          stroke="var(--chart-grid)"
        />
        <line
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="yForValue(0)"
          :y2="yForValue(0)"
          stroke="var(--muted-foreground)"
        />
        <text
          v-for="tick in yTicks"
          :key="`yl-${tick.val}`"
          :x="PAD.left - 8"
          :y="tick.y + 3"
          text-anchor="end"
          fill="var(--muted-foreground)"
          font-size="9"
        >
          {{ Math.round(tick.val) }}
        </text>
        <g v-for="(bar, idx) in bars" :key="bar.date">
          <rect
            :x="bar.x"
            :y="bar.y"
            :width="bar.width"
            :height="bar.height"
            :fill="bar.fill"
            rx="2"
            ry="2"
            class="cursor-pointer"
            @mouseenter="hoveredIndex = idx"
          />
          <text
            v-if="bars.length <= 12 || idx % Math.ceil(bars.length / 8) === 0"
            :x="bar.x + bar.width / 2"
            :y="H - 7"
            text-anchor="middle"
            fill="var(--muted-foreground)"
            font-size="9"
          >
            {{ bar.date.slice(5) }}
          </text>
        </g>
      </svg>

      <div v-if="hoveredBar" class="chart-tooltip absolute top-3 right-5">
        <p>{{ hoveredBar.date }}</p>
        <strong :class="hoveredBar.daily < 0 ? 'negative' : 'positive'">
          {{ formatCurrency(hoveredBar.daily, currency) }}
        </strong>
      </div>

      <div v-if="!curve.length" class="empty-state">
        <p>No closed trades yet</p>
      </div>
    </div>
  </section>
</template>

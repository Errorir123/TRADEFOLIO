<script setup lang="ts">
import { Info } from "lucide-vue-next";
import { computed, ref } from "vue";
import {
  buildEquityCurve,
  calculateMetrics,
  formatCurrency,
} from "@/lib/metrics";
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
const metrics = computed(() => calculateMetrics(props.trades));

const series = computed(() => {
  if (!curve.value.length) return [];
  return [
    { date: curve.value[0].date, value: 0, daily: 0 },
    ...curve.value,
  ];
});

const W = 720;
const H = 215;
const PAD = { top: 15, right: 16, bottom: 28, left: 53 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const bounds = computed(() => {
  const vals = series.value.map((p) => p.value);
  const rawMin = Math.min(0, ...vals);
  const rawMax = Math.max(0, ...vals);
  const span = rawMax - rawMin || 100;
  const pad = span * 0.08;
  return {
    min: rawMin - pad,
    max: rawMax + pad,
  };
});

function xForIndex(index: number): number {
  if (series.value.length <= 1) return PAD.left + PLOT_W / 2;
  return PAD.left + (index / (series.value.length - 1)) * PLOT_W;
}

function yForValue(val: number): number {
  const { min, max } = bounds.value;
  return PAD.top + ((max - val) / (max - min)) * PLOT_H;
}

const linePoints = computed(() =>
  series.value.map((p, i) => `${xForIndex(i)},${yForValue(p.value)}`).join(" "),
);

const areaPath = computed(() => {
  if (!series.value.length) return "";
  const baseY = PAD.top + PLOT_H;
  const pts = series.value
    .map((p, i) => `${i === 0 ? "M" : "L"}${xForIndex(i)},${yForValue(p.value)}`)
    .join(" ");
  return `${pts} L${xForIndex(series.value.length - 1)},${baseY} L${xForIndex(0)},${baseY} Z`;
});

const yTicks = computed(() => {
  const { min, max } = bounds.value;
  return Array.from({ length: 4 }, (_, i) => {
    const val = min + ((max - min) * i) / 3;
    return { val, y: yForValue(val) };
  });
});

const xTicks = computed(() => {
  const n = series.value.length;
  if (!n) return [];
  const count = Math.min(5, n);
  const indices = new Set<number>();
  for (let i = 0; i < count; i++) {
    indices.add(Math.round((i / Math.max(1, count - 1)) * (n - 1)));
  }
  return [...indices].map((idx) => ({
    idx,
    x: xForIndex(idx),
    label: new Date(`${series.value[idx].date}T12:00:00`).toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric" },
    ),
  }));
});

function formatCompactAxis(val: number): string {
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${Math.round(abs)}`;
}

const hoveredIndex = ref<number | null>(null);
const hoveredPoint = computed(() =>
  hoveredIndex.value === null ? null : series.value[hoveredIndex.value] ?? null,
);

function handlePointerMove(event: MouseEvent) {
  const svg = event.currentTarget as SVGSVGElement;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !series.value.length) return;
  const relX = ((event.clientX - rect.left) / rect.width) * W;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < series.value.length; i++) {
    const dist = Math.abs(xForIndex(i) - relX);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  hoveredIndex.value = bestIdx;
}
</script>

<template>
  <section class="panel">
    <div class="panel-header">
      <div>
        <h2 class="panel-title">
          Cumulative P&L
          <Info />
        </h2>
        <p class="panel-subtitle">Your performance, one trade at a time.</p>
      </div>
      <span class="tag">Net of fees</span>
    </div>

    <div class="chart-summary">
      <strong>{{ formatCurrency(metrics.net, currency) }}</strong>
      <span class="chart-legend">
        <i />
        Cumulative profit &amp; loss
      </span>
    </div>

    <div class="equity-chart">
      <svg
        v-if="curve.length"
        :viewBox="`0 0 ${W} ${H}`"
        class="h-full w-full"
        preserveAspectRatio="none"
        @mousemove="handlePointerMove"
        @mouseleave="hoveredIndex = null"
      >
        <defs>
          <linearGradient id="equity-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--profit)" stop-opacity="0.2" />
            <stop offset="100%" stop-color="var(--profit)" stop-opacity="0" />
          </linearGradient>
        </defs>

        <line
          v-for="tick in yTicks"
          :key="tick.val"
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="tick.y"
          :y2="tick.y"
          stroke="var(--chart-grid)"
          stroke-dasharray="3 5"
        />

        <line
          :x1="PAD.left"
          :x2="W - PAD.right"
          :y1="yForValue(0)"
          :y2="yForValue(0)"
          stroke="var(--muted-foreground)"
          stroke-dasharray="3 5"
          stroke-opacity="0.6"
        />

        <path :d="areaPath" fill="url(#equity-fill)" />
        <polyline
          :points="linePoints"
          fill="none"
          stroke="var(--profit)"
          stroke-width="2"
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
          {{ formatCompactAxis(tick.val) }}
        </text>

        <text
          v-for="tick in xTicks"
          :key="`xl-${tick.idx}`"
          :x="tick.x"
          :y="H - 8"
          text-anchor="middle"
          fill="var(--muted-foreground)"
          font-size="9"
        >
          {{ tick.label }}
        </text>

        <template v-if="hoveredIndex !== null && hoveredPoint">
          <line
            :x1="xForIndex(hoveredIndex)"
            :x2="xForIndex(hoveredIndex)"
            :y1="PAD.top"
            :y2="PAD.top + PLOT_H"
            stroke="var(--border)"
          />
          <circle
            :cx="xForIndex(hoveredIndex)"
            :cy="yForValue(hoveredPoint.value)"
            r="4"
            fill="var(--profit)"
            stroke="var(--background)"
            stroke-width="2"
          />
        </template>
      </svg>

      <div
        v-if="hoveredPoint && hoveredIndex !== null"
        class="chart-tooltip absolute top-3 right-5"
      >
        <p>{{ hoveredPoint.date }}</p>
        <strong :class="hoveredPoint.value < 0 ? 'negative' : 'positive'">
          {{ formatCurrency(hoveredPoint.value, currency) }}
        </strong>
      </div>

      <div v-if="!curve.length" class="empty-state">
        <p>No closed trades yet</p>
      </div>
    </div>

    <div class="panel-bottom">
      <span>
        Closed trades
        <strong>{{ metrics.count }}</strong>
      </span>
      <span>
        Max drawdown
        <strong>{{ formatCurrency(metrics.drawdown, currency) }}</strong>
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Info } from "lucide-vue-next";
import { computed } from "vue";
import { calculateMetrics } from "@/lib/metrics";
import type { Trade } from "@/types/journal";

const props = defineProps<{
  trades: Trade[];
}>();

const metrics = computed(() => calculateMetrics(props.trades));

const score = computed(() => {
  const m = metrics.value;
  if (!m.count) return 0;
  return Math.round(
    (m.winRate +
      Math.min(m.profitFactor * 20, 100) +
      Math.min(m.expectancy > 0 ? 75 : 25, 100)) /
      3,
  );
});

const radarPolygonPoints = computed(() => {
  const m = metrics.value;
  const factors = [
    Math.min(m.profitFactor / 4, 1),
    m.winRate / 100,
    Math.min(m.count / 30, 1),
    m.avgLoss ? Math.min(m.avgWin / m.avgLoss / 3, 1) : 0,
    m.net > 0 ? 0.8 : 0.2,
  ];
  return factors
    .map((ratio, idx) => {
      const angle = ((idx * 72 - 90) * Math.PI) / 180;
      return `${135 + Math.cos(angle) * 70 * ratio},${105 + Math.sin(angle) * 70 * ratio}`;
    })
    .join(" ");
});

function gridRing(radius: number): string {
  return Array.from({ length: 5 }, (_, idx) => {
    const angle = ((idx * 72 - 90) * Math.PI) / 180;
    return `${135 + Math.cos(angle) * radius},${105 + Math.sin(angle) * radius}`;
  }).join(" ");
}

const spokes = Array.from({ length: 5 }, (_, idx) => {
  const angle = ((idx * 72 - 90) * Math.PI) / 180;
  return {
    idx,
    x2: 135 + Math.cos(angle) * 70,
    y2: 105 + Math.sin(angle) * 70,
  };
});
</script>

<template>
  <section class="panel edge-panel">
    <div class="panel-header">
      <h2 class="panel-title">
        Performance snapshot
        <Info />
      </h2>
    </div>

    <div class="edge-chart">
      <svg viewBox="0 0 270 215" role="img" aria-label="Performance radar chart">
        <polygon
          v-for="r in [23, 46, 70]"
          :key="r"
          class="radar-grid"
          :points="gridRing(r)"
        />
        <line
          v-for="spoke in spokes"
          :key="spoke.idx"
          class="radar-grid"
          x1="135"
          y1="105"
          :x2="spoke.x2"
          :y2="spoke.y2"
        />
        <polygon class="radar-fill" :points="radarPolygonPoints" />
        <text x="135" y="20" text-anchor="middle" class="radar-label">
          Profit factor
        </text>
        <text x="220" y="83" text-anchor="middle" class="radar-label">
          Win rate
        </text>
        <text x="196" y="184" text-anchor="middle" class="radar-label">
          Activity
        </text>
        <text x="72" y="184" text-anchor="middle" class="radar-label">
          Win / loss
        </text>
        <text x="45" y="83" text-anchor="middle" class="radar-label">
          Net profit
        </text>
      </svg>
    </div>

    <div class="edge-footer">
      <div class="edge-score">
        {{ score }}<small> / 100</small>
      </div>
      Performance score
    </div>
  </section>
</template>

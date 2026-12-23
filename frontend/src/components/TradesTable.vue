<script setup lang="ts">
import { ArrowDownRight, ArrowUpRight } from "lucide-vue-next";
import { formatCurrency, tradeNetPnl } from "@/lib/metrics";
import type { Currency, Trade } from "@/types/journal";
import AppButton from "./AppButton.vue";
import EmptyState from "./EmptyState.vue";

withDefaults(
  defineProps<{
    trades: Trade[];
    currency?: Currency;
    expanded?: boolean;
  }>(),
  {
    currency: "USD",
    expanded: false,
  },
);

const emit = defineEmits<{
  select: [trade: Trade];
}>();

function formatShortDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function symbolBadge(symbol: string): string {
  return symbol.split("/")[0]?.slice(0, 2) ?? symbol.slice(0, 2);
}
</script>

<template>
  <div v-if="trades.length" class="table-scroll">
    <table class="trade-table">
      <thead>
        <tr>
          <th>Symbol</th>
          <th>Date</th>
          <th>Side</th>
          <template v-if="expanded">
            <th>Entry</th>
            <th>Exit</th>
            <th>Quantity</th>
          </template>
          <th>Net P&amp;L</th>
          <th>Strategy</th>
          <th>R-multiple</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="trade in trades" :key="trade.id">
          <td>
            <AppButton
              variant="ghost"
              size="sm"
              class="px-0 h-auto"
              @click="emit('select', trade)"
            >
              <span class="symbol-cell">
                <span class="symbol-icon">{{ symbolBadge(trade.symbol) }}</span>
                <span>
                  <strong>{{ trade.symbol }}</strong>
                  <small>{{ trade.market }}</small>
                </span>
              </span>
            </AppButton>
          </td>
          <td class="text-muted-foreground">{{ formatShortDate(trade.opened_at) }}</td>
          <td>
            <span class="side-badge" :class="trade.side.toLowerCase()">
              <ArrowUpRight v-if="trade.side === 'Long'" />
              <ArrowDownRight v-else />
              {{ trade.side }}
            </span>
          </td>
          <template v-if="expanded">
            <td class="mono">{{ trade.entry_price }}</td>
            <td class="mono">{{ trade.exit_price ?? "Open" }}</td>
            <td class="mono">{{ trade.quantity }}</td>
          </template>
          <td
            class="mono"
            :class="tradeNetPnl(trade) >= 0 ? 'positive' : 'negative'"
          >
            <span v-if="trade.exit_price === null" class="tag">Open</span>
            <template v-else>
              {{ tradeNetPnl(trade) > 0 ? "+" : "" }}{{ formatCurrency(tradeNetPnl(trade), currency) }}
            </template>
          </td>
          <td>
            <span class="tag">{{ trade.strategy || "—" }}</span>
          </td>
          <td class="mono text-muted-foreground">
            {{
              trade.risk && trade.exit_price !== null
                ? `${(tradeNetPnl(trade) / trade.risk).toFixed(2)}R`
                : "—"
            }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <EmptyState
    v-else
    title="No trades here yet"
    text="Your next trade is a fresh opportunity."
    icon="trade"
  />
</template>

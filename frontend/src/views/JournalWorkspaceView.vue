<script setup lang="ts">
import {
  ArrowUpRight,
  ChevronRight,
  Download,
  Layers,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Upload,
} from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppButton from "@/components/AppButton.vue";
import AppShell from "@/components/AppShell.vue";
import DailyBarChart from "@/components/DailyBarChart.vue";
import EdgeRadar from "@/components/EdgeRadar.vue";
import EmptyState from "@/components/EmptyState.vue";
import EquityChart from "@/components/EquityChart.vue";
import InsightStrip from "@/components/InsightStrip.vue";
import PageFooter from "@/components/PageFooter.vue";
import PerformanceReview from "@/components/PerformanceReview.vue";
import SettingsSection from "@/components/SettingsSection.vue";
import StatsGrid from "@/components/StatsGrid.vue";
import TradesTable from "@/components/TradesTable.vue";
import TradingCalendar from "@/components/TradingCalendar.vue";
import ImportTradesModal from "@/components/modals/ImportTradesModal.vue";
import StrategyNoteModal from "@/components/modals/StrategyNoteModal.vue";
import TradeDetailModal from "@/components/modals/TradeDetailModal.vue";
import TradeFormModal from "@/components/modals/TradeFormModal.vue";
import {
  MARKETS,
  buildTradesCsv,
  calculateMetrics,
  formatCurrency,
} from "@/lib/metrics";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type {
  JournalNote,
  JournalViewTitle,
  Strategy,
  Trade,
} from "@/types/journal";

defineProps<{
  view: JournalViewTitle;
}>();

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

watch(
  [() => auth.ready, () => auth.user?.id],
  ([ready]) => {
    if (ready) {
      void journal.load();
    }
  },
  { immediate: true },
);

const showTradeModal = ref(false);
const editingTrade = ref<Trade | null>(null);
const repeatMode = ref(false);
const showImportModal = ref(false);
const selectedTrade = ref<Trade | null>(null);
const pageIndex = ref(0);
const selectedCalendarDate = ref<string | null>(null);
const editingRecord = ref<Strategy | JournalNote | null>(null);
const showRecordModal = ref(false);

const SUBTITLES: Record<JournalViewTitle, string> = {
  Dashboard: "A clear view of your progress. A sharper edge for your next trade.",
  "Trade journal": "Every entry. Every exit. Every lesson.",
  Analytics: "Find the patterns behind your performance.",
  Calendar: "Your trading days, at a glance.",
  Strategies: "Turn your best setups into a repeatable process.",
  Notebook: "Clear your mind. Capture the lessons.",
  Settings: "Make this workspace your own.",
};

function readQuery(key: string): string {
  const val = route.query[key];
  return typeof val === "string" ? val.slice(0, 100) : "";
}

const period = computed(() => readQuery("period") || "all");
const searchQ = computed(() => readQuery("q"));
const marketFilter = computed(() => readQuery("market"));
const sideFilter = computed(() => readQuery("side"));

function setSearchParam(key: string, value: string) {
  pageIndex.value = 0;
  const nextQuery: Record<string, string> = {};
  for (const k of ["q", "market", "side", "period"]) {
    const current = k === key ? value : readQuery(k);
    if (current) nextQuery[k] = current;
  }
  void router.replace({ path: route.path, query: nextQuery });
}

const filteredTrades = computed(() => {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(now.getDate() - (period.value === "7" ? 7 : 30));
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const qLower = searchQ.value.toLowerCase();

  return journal.data.trades.filter((t) => {
    if (period.value !== "all" && t.opened_at < cutoffStr) return false;
    if (
      qLower &&
      !t.symbol.toLowerCase().includes(qLower) &&
      !t.notes.toLowerCase().includes(qLower)
    ) {
      return false;
    }
    if (marketFilter.value && t.market !== marketFilter.value) return false;
    if (sideFilter.value && t.side !== sideFilter.value) return false;
    return true;
  });
});

const currency = computed(() => journal.data.profile.currency);
const overallMetrics = computed(() => calculateMetrics(filteredTrades.value));
const openPositionsCount = computed(
  () => filteredTrades.value.filter((t) => t.exit_price === null).length,
);

const strategyBreakdown = computed(() => {
  const names = [
    ...new Set(filteredTrades.value.map((t) => t.strategy || "No strategy")),
  ];
  return names.map((name) => ({
    name,
    metrics: calculateMetrics(
      filteredTrades.value.filter((t) => (t.strategy || "No strategy") === name),
    ),
  }));
});

const calendarDayTrades = computed(() =>
  selectedCalendarDate.value
    ? journal.data.trades.filter((t) => t.closed_at === selectedCalendarDate.value)
    : [],
);

function openNewTradeModal() {
  editingTrade.value = null;
  repeatMode.value = false;
  showTradeModal.value = true;
}

function handleEditSelectedTrade() {
  if (!selectedTrade.value) return;
  repeatMode.value = false;
  editingTrade.value = selectedTrade.value;
  selectedTrade.value = null;
  showTradeModal.value = true;
}

function handleRepeatSelectedTrade() {
  if (!selectedTrade.value) return;
  editingTrade.value = selectedTrade.value;
  repeatMode.value = true;
  selectedTrade.value = null;
  showTradeModal.value = true;
}

function exportCsv() {
  const csv = buildTradesCsv(filteredTrades.value);
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "tradefolio-trades.csv";
  link.click();
  URL.revokeObjectURL(url);
  toast.success("Trades exported");
}
</script>

<template>
  <AppShell :title="view">
    <div v-if="journal.loading" class="loading-view">
      <LoaderCircle />
      Loading your journal…
    </div>

    <div v-else-if="journal.error" class="loading-view">
      <p class="text-foreground mb-4">{{ journal.error }}</p>
      <AppButton @click="journal.load(true)">Try again</AppButton>
    </div>

    <main v-else class="main-content">
      <div class="page-heading">
        <div>
          <h1>{{ view }}</h1>
          <p>{{ SUBTITLES[view] }}</p>
        </div>

        <div class="heading-actions">
          <select
            v-if="['Dashboard', 'Analytics', 'Trade journal'].includes(view)"
            aria-label="Date range"
            :value="period"
            @change="
              setSearchParam('period', ($event.target as HTMLSelectElement).value)
            "
          >
            <option value="all">All time</option>
            <option value="30">Last 30 days</option>
            <option value="7">Last 7 days</option>
          </select>

          <AppButton
            v-if="view === 'Trade journal'"
            variant="outline"
            @click="showImportModal = true"
          >
            <Upload />
            Import
          </AppButton>

          <AppButton
            v-if="view === 'Trade journal'"
            variant="outline"
            @click="exportCsv"
          >
            <Download />
            Export
          </AppButton>

          <AppButton
            v-if="!['Settings', 'Strategies', 'Notebook'].includes(view)"
            @click="openNewTradeModal"
          >
            <Plus />
            Add trade
          </AppButton>

          <AppButton
            v-if="view === 'Strategies' || view === 'Notebook'"
            @click="
              editingRecord = null;
              showRecordModal = true;
            "
          >
            <Plus />
            {{ view === "Strategies" ? "New strategy" : "New note" }}
          </AppButton>
        </div>
      </div>

      <!-- DASHBOARD -->
      <template v-if="view === 'Dashboard'">
        <StatsGrid :trades="filteredTrades" :currency="currency" />
        <InsightStrip :trades="filteredTrades" :currency="currency" />

        <div class="dashboard-main">
          <EquityChart :trades="filteredTrades" :currency="currency" />
          <EdgeRadar :trades="filteredTrades" />
        </div>

        <div class="dashboard-bottom">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">
                Recent trades
                <span class="tag">{{ filteredTrades.length }}</span>
              </h2>
              <AppButton to="/journal" variant="ghost" size="sm">
                View all
                <ArrowUpRight />
              </AppButton>
            </div>

            <TradesTable
              :trades="filteredTrades.slice(0, 5)"
              :currency="currency"
              @select="selectedTrade = $event"
            />

            <div class="panel-bottom">
              <span>Your last {{ Math.min(5, filteredTrades.length) }} trades</span>
              <span>Keep showing up.</span>
            </div>
          </section>

          <TradingCalendar
            small
            :trades="filteredTrades"
            :currency="currency"
            :demo="!auth.user"
          />
        </div>
      </template>

      <!-- TRADE JOURNAL -->
      <template v-else-if="view === 'Trade journal'">
        <StatsGrid :trades="filteredTrades" :currency="currency" />

        <div class="toolbar">
          <div class="search-wrap">
            <Search />
            <input
              aria-label="Search trades"
              placeholder="Search symbol or reflection…"
              :value="searchQ"
              @input="
                setSearchParam('q', ($event.target as HTMLInputElement).value)
              "
            />
          </div>

          <select
            aria-label="Filter market"
            :value="marketFilter"
            @change="
              setSearchParam('market', ($event.target as HTMLSelectElement).value)
            "
          >
            <option value="">All markets</option>
            <option v-for="m in MARKETS" :key="m" :value="m">{{ m }}</option>
          </select>

          <select
            aria-label="Filter direction"
            :value="sideFilter"
            @change="
              setSearchParam('side', ($event.target as HTMLSelectElement).value)
            "
          >
            <option value="">All directions</option>
            <option value="Long">Long</option>
            <option value="Short">Short</option>
          </select>
        </div>

        <section class="panel">
          <TradesTable
            expanded
            :trades="filteredTrades.slice(pageIndex * 15, (pageIndex + 1) * 15)"
            :currency="currency"
            @select="selectedTrade = $event"
          />

          <div class="panel-bottom">
            <span>
              {{ filteredTrades.length }} trades · Page {{ pageIndex + 1 }} of
              {{ Math.max(1, Math.ceil(filteredTrades.length / 15)) }}
            </span>
            <div class="flex gap-2">
              <AppButton
                size="sm"
                variant="ghost"
                :disabled="pageIndex === 0"
                @click="pageIndex--"
              >
                Previous
              </AppButton>
              <AppButton
                size="sm"
                variant="ghost"
                :disabled="(pageIndex + 1) * 15 >= filteredTrades.length"
                @click="pageIndex++"
              >
                Next
                <ChevronRight />
              </AppButton>
            </div>
          </div>
        </section>
      </template>

      <!-- ANALYTICS -->
      <template v-else-if="view === 'Analytics'">
        <StatsGrid :trades="filteredTrades" :currency="currency" />

        <div class="dashboard-main">
          <EquityChart :trades="filteredTrades" :currency="currency" />
          <EdgeRadar :trades="filteredTrades" />
        </div>

        <div class="analytics-grid">
          <DailyBarChart :trades="filteredTrades" :currency="currency" />

          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Strategy breakdown</h2>
            </div>

            <div class="distribution">
              <div
                v-for="item in strategyBreakdown"
                :key="item.name"
                class="distribution-row"
              >
                <div>
                  <span>{{ item.name }}</span>
                  <span
                    :class="item.metrics.net >= 0 ? 'positive' : 'negative'"
                  >
                    {{ formatCurrency(item.metrics.net, currency) }}
                  </span>
                </div>
                <div class="distribution-track">
                  <progress max="100" :value="item.metrics.winRate" />
                </div>
                <p class="panel-subtitle">
                  {{ item.metrics.count }} trades ·
                  {{ item.metrics.winRate.toFixed(0) }}% win rate
                </p>
              </div>

              <p
                v-if="!filteredTrades.length"
                class="text-muted-foreground text-sm"
              >
                No closed trades yet.
              </p>
            </div>
          </section>
        </div>

        <div class="stats-grid mt-5">
          <div class="stat">
            <div class="stat-label">Average winner</div>
            <div class="stat-value">
              {{ formatCurrency(overallMetrics.avgWin, currency) }}
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">Average loser</div>
            <div class="stat-value">
              {{ formatCurrency(overallMetrics.avgLoss, currency) }}
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">Maximum drawdown</div>
            <div class="stat-value">
              {{ formatCurrency(overallMetrics.drawdown, currency) }}
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">Open positions</div>
            <div class="stat-value">{{ openPositionsCount }}</div>
          </div>
        </div>

        <PerformanceReview :trades="filteredTrades" :currency="currency" />
      </template>

      <!-- CALENDAR -->
      <template v-else-if="view === 'Calendar'">
        <TradingCalendar
          selectable
          :trades="journal.data.trades"
          :currency="currency"
          :demo="!auth.user"
          @select="selectedCalendarDate = $event"
        />

        <section v-if="selectedCalendarDate" class="panel mt-5">
          <div class="panel-header">
            <h2 class="panel-title">Trades · {{ selectedCalendarDate }}</h2>
            <AppButton
              size="sm"
              variant="ghost"
              @click="selectedCalendarDate = null"
            >
              Close
            </AppButton>
          </div>

          <TradesTable
            :trades="calendarDayTrades"
            :currency="currency"
            @select="selectedTrade = $event"
          />
        </section>
      </template>

      <!-- STRATEGIES -->
      <template v-else-if="view === 'Strategies'">
        <div v-if="journal.data.strategies.length" class="strategy-grid">
          <article
            v-for="strategy in journal.data.strategies"
            :key="strategy.id"
            class="strategy-card"
          >
            <div class="strategy-card-top">
              <div class="strategy-icon">
                <Layers />
              </div>
              <AppButton
                variant="ghost"
                size="icon"
                title="View strategy"
                :aria-label="`View ${strategy.name}`"
                @click="
                  editingRecord = strategy;
                  showRecordModal = true;
                "
              >
                <ArrowUpRight />
              </AppButton>
            </div>

            <h2>{{ strategy.name }}</h2>
            <p>{{ strategy.description || "No rules added yet." }}</p>

            <div class="strategy-metrics">
              <div>
                <small>Net P&amp;L</small>
                <strong
                  :class="
                    calculateMetrics(
                      journal.data.trades.filter(
                        (t) => t.strategy === strategy.name,
                      ),
                    ).net >= 0
                      ? 'positive'
                      : 'negative'
                  "
                >
                  {{
                    formatCurrency(
                      calculateMetrics(
                        journal.data.trades.filter(
                          (t) => t.strategy === strategy.name,
                        ),
                      ).net,
                      currency,
                    )
                  }}
                </strong>
              </div>
              <div>
                <small>
                  Win rate ·
                  {{
                    calculateMetrics(
                      journal.data.trades.filter(
                        (t) => t.strategy === strategy.name,
                      ),
                    ).count
                  }}
                  trades
                </small>
                <strong>
                  {{
                    calculateMetrics(
                      journal.data.trades.filter(
                        (t) => t.strategy === strategy.name,
                      ),
                    ).winRate.toFixed(1)
                  }}%
                </strong>
              </div>
            </div>
          </article>
        </div>

        <EmptyState
          v-else
          icon="strategy"
          title="Your edge starts here"
          text="Capture your first trading setup."
          action="New strategy"
          @action="
            editingRecord = null;
            showRecordModal = true;
          "
        />
      </template>

      <!-- NOTEBOOK -->
      <template v-else-if="view === 'Notebook'">
        <div v-if="journal.data.notes.length" class="notes-grid">
          <article
            v-for="note in journal.data.notes"
            :key="note.id"
            class="note-card"
          >
            <div class="flex items-center justify-between">
              <span class="tag">{{ note.date }}</span>
              <AppButton
                variant="ghost"
                size="icon"
                title="Edit note"
                :aria-label="`Edit ${note.title}`"
                @click="
                  editingRecord = note;
                  showRecordModal = true;
                "
              >
                <Pencil />
              </AppButton>
            </div>
            <h2>{{ note.title }}</h2>
            <p>{{ note.body }}</p>
          </article>
        </div>

        <EmptyState
          v-else
          icon="note"
          title="A space for your trading mind"
          text="Save a daily review, a market observation, or a lesson worth remembering."
          action="Write a note"
          @action="
            editingRecord = null;
            showRecordModal = true;
          "
        />
      </template>

      <!-- SETTINGS -->
      <template v-else-if="view === 'Settings'">
        <SettingsSection :profile="journal.data.profile" />
      </template>

      <PageFooter />

      <TradeFormModal
        v-if="showTradeModal"
        :trade="editingTrade"
        :repeat="repeatMode"
        :currency="currency"
        :strategies="journal.data.strategies"
        @close="showTradeModal = false"
      />

      <TradeDetailModal
        v-if="selectedTrade"
        :trade="selectedTrade"
        :currency="currency"
        @close="selectedTrade = null"
        @edit="handleEditSelectedTrade"
        @repeat="handleRepeatSelectedTrade"
      />

      <ImportTradesModal
        v-if="showImportModal"
        :currency="currency"
        @close="showImportModal = false"
      />

      <StrategyNoteModal
        v-if="showRecordModal"
        :kind="view === 'Strategies' ? 'strategy' : 'note'"
        :record="editingRecord"
        @close="
          showRecordModal = false;
          editingRecord = null;
        "
      />
    </main>
  </AppShell>
</template>

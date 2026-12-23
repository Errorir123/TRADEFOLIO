<script setup lang="ts">
import { ArrowUpRight, CheckCircle2, Download, Upload } from "lucide-vue-next";
import { computed, ref } from "vue";
import { api } from "@/lib/api";
import {
  IMPORT_FIELDS,
  type ImportField,
  type ParsedCsvResult,
  formatCurrency,
  parseCsvForImport,
  tradeNetPnl,
  validateMappedCsvRows,
} from "@/lib/metrics";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type { Currency } from "@/types/journal";
import AppButton from "../AppButton.vue";
import AppModal from "../AppModal.vue";

withDefaults(
  defineProps<{
    currency?: Currency;
  }>(),
  {
    currency: "USD",
  },
);

const emit = defineEmits<{
  close: [];
}>();

const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

const parsed = ref<ParsedCsvResult | null>(null);
const mapping = ref<Partial<Record<ImportField, string>>>({});
const fileName = ref("");
const error = ref("");
const confirmed = ref(false);
const busy = ref(false);

const validation = computed(() =>
  parsed.value
    ? validateMappedCsvRows(parsed.value.rows, mapping.value)
    : { trades: [], errors: [] },
);

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  error.value = "";
  confirmed.value = false;
  parsed.value = null;

  try {
    if (file.size > 2_000_000) {
      throw new Error("Choose a CSV file smaller than 2 MB.");
    }
    const result = parseCsvForImport(await file.text());
    parsed.value = result;
    mapping.value = { ...result.mapping };
    fileName.value = file.name;
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : "Could not read the file.";
  }
}

function updateMapping(field: ImportField, value: string) {
  mapping.value = { ...mapping.value, [field]: value };
  confirmed.value = false;
}

function downloadTemplate() {
  const csv =
    IMPORT_FIELDS.join(",") +
    "\r\nAAPL,Stocks,Long,100,110,10,5,50,Breakout,2026-12-01,2026-12-01,Focused,Patient entry\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "tradefolio-import-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

async function handleImport() {
  if (!validation.value.trades.length || validation.value.errors.length > 0) {
    return;
  }

  busy.value = true;
  error.value = "";
  try {
    const result = await api.importTrades(validation.value.trades);
    journal.invalidate();
    await journal.load(true);
    toast.success(
      `${result.imported} trades imported · ${result.skipped} repeated rows skipped`,
    );
    emit("close");
  } catch {
    error.value = "Import could not be saved. Please try again.";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AppModal
    title="Import broker trades"
    subtitle="CSV exports · Up to 500 trades per file · No broker connection required"
    body-class="modal-body import-dialog"
    :closable="!busy"
    @close="emit('close')"
  >
    <template v-if="auth.user">
      <div class="import-file-actions">
        <label class="import-file">
          <Upload />
          <span>{{ fileName || "Choose CSV file" }}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Broker CSV file"
            :disabled="busy"
            @change="handleFileChange"
          />
        </label>
        <AppButton variant="outline" @click="downloadTemplate">
          <Download />
          Template
        </AppButton>
      </div>

      <template v-if="parsed">
        <div class="import-mapping">
          <div v-for="field in IMPORT_FIELDS" :key="field" class="field">
            <label :for="`map-${field}`">{{ field.replaceAll("_", " ") }}</label>
            <select
              :id="`map-${field}`"
              :disabled="busy"
              :value="mapping[field] ?? ''"
              @change="
                updateMapping(field, ($event.target as HTMLSelectElement).value)
              "
            >
              <option value="">Not mapped</option>
              <option v-for="header in parsed.headers" :key="header" :value="header">
                {{ header }}
              </option>
            </select>
          </div>
        </div>

        <p class="import-format-note">
          Dates: YYYY-MM-DD. One row per completed or open position; execution-only
          fills need consolidation. Unmapped market defaults to Stocks; fees and
          risk to 0.
        </p>

        <div class="import-preview-heading">
          <CheckCircle2 />
          <strong>{{ validation.trades.length }} valid trades</strong>
          <span>{{ validation.errors.length }} invalid rows</span>
        </div>

        <div v-if="validation.errors.length" class="form-error" role="alert">
          <p v-for="errMsg in validation.errors.slice(0, 5)" :key="errMsg">
            {{ errMsg }}
          </p>
          <p v-if="validation.errors.length > 5">
            And {{ validation.errors.length - 5 }} more rows to correct.
          </p>
        </div>

        <div class="table-scroll">
          <table class="trade-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Side</th>
                <th>Entry date</th>
                <th>Net P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(trade, idx) in validation.trades.slice(0, 5)"
                :key="idx"
              >
                <td>{{ trade.symbol }}</td>
                <td>{{ trade.side }}</td>
                <td>{{ trade.opened_at }}</td>
                <td
                  class="mono"
                  :class="tradeNetPnl(trade) < 0 ? 'negative' : 'positive'"
                >
                  {{
                    trade.exit_price === null
                      ? "Open"
                      : formatCurrency(tradeNetPnl(trade), currency)
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <label class="import-confirm">
          <input v-model="confirmed" type="checkbox" :disabled="busy" />
          I reviewed the column mapping, dates, and reporting currency ({{
            currency
          }}). Exact repeated file rows will be skipped.
        </label>
      </template>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="form-actions">
        <AppButton variant="outline" :disabled="busy" @click="emit('close')">
          Cancel
        </AppButton>
        <AppButton
          :disabled="
            !confirmed ||
            !validation.trades.length ||
            validation.errors.length > 0 ||
            busy
          "
          @click="handleImport"
        >
          <Upload />
          {{ busy ? "Importing…" : `Import ${validation.trades.length} trades` }}
        </AppButton>
      </div>
    </template>

    <template v-else>
      <p class="text-sm text-muted-foreground">
        Sign in to import trades into your private journal.
      </p>
      <AppButton to="/auth">
        Sign in
        <ArrowUpRight />
      </AppButton>
    </template>
  </AppModal>
</template>

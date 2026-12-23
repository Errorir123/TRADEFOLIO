<script setup lang="ts">
import { ArrowUpRight, Trash2 } from "lucide-vue-next";
import { computed, reactive, ref } from "vue";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { useJournalStore } from "@/stores/journal";
import { useToastStore } from "@/stores/toast";
import type { JournalNote, Strategy } from "@/types/journal";
import AppButton from "../AppButton.vue";
import AppModal from "../AppModal.vue";

const props = defineProps<{
  kind: "strategy" | "note";
  record: Strategy | JournalNote | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const auth = useAuthStore();
const journal = useJournalStore();
const toast = useToastStore();

const isStrategy = computed(() => props.kind === "strategy");
const today = new Date().toISOString().slice(0, 10);

const form = reactive({
  name: props.record
    ? "name" in props.record
      ? props.record.name
      : props.record.title
    : "",
  date: props.record && !("name" in props.record) ? props.record.date : today,
  body: props.record
    ? "name" in props.record
      ? props.record.description
      : props.record.body
    : "",
});

const error = ref("");
const confirmingDelete = ref(false);
const saving = ref(false);
const deleting = ref(false);

async function handleSave() {
  error.value = "";
  saving.value = true;
  try {
    if (isStrategy.value) {
      await api.saveStrategy(
        { name: form.name, description: form.body },
        props.record?.id,
      );
    } else {
      await api.saveNote(
        { title: form.name, date: form.date, body: form.body },
        props.record?.id,
      );
    }
    journal.invalidate();
    await journal.load(true);
    toast.success(`${isStrategy.value ? "Strategy" : "Note"} saved`);
    emit("close");
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Could not save.";
  } finally {
    saving.value = false;
  }
}

async function handleDelete() {
  if (!props.record) return;
  if (!confirmingDelete.value) {
    confirmingDelete.value = true;
    return;
  }

  deleting.value = true;
  error.value = "";
  try {
    if (isStrategy.value) {
      await api.deleteStrategy(props.record.id);
    } else {
      await api.deleteNote(props.record.id);
    }
    journal.invalidate();
    await journal.load(true);
    toast.success("Deleted");
    emit("close");
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Could not delete.";
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <AppModal
    :title="`${record ? 'Edit' : 'New'} ${kind}`"
    :subtitle="
      isStrategy
        ? 'Define the rules that give you an edge.'
        : 'Capture what matters from your trading day.'
    "
    body-class="modal-body"
    @close="emit('close')"
  >
    <form v-if="auth.user" @submit.prevent="handleSave">
      <div class="field">
        <label for="record-name">
          {{ isStrategy ? "Strategy name" : "Title" }}
        </label>
        <input
          id="record-name"
          v-model="form.name"
          required
          :maxlength="isStrategy ? 80 : 120"
        />
      </div>

      <div v-if="!isStrategy" class="field mt-4">
        <label for="record-date">Date</label>
        <input id="record-date" v-model="form.date" type="date" required />
      </div>

      <div class="field mt-4">
        <label for="record-body">
          {{
            isStrategy
              ? "Setup, entry rules, and risk management"
              : "Reflection"
          }}
        </label>
        <textarea
          id="record-body"
          v-model="form.body"
          rows="8"
          :maxlength="isStrategy ? 5000 : 20000"
        />
      </div>

      <p v-if="error" role="alert" class="form-error">{{ error }}</p>

      <div class="form-actions">
        <AppButton
          v-if="record"
          type="button"
          variant="destructive"
          :disabled="deleting"
          @click="handleDelete"
        >
          <Trash2 />
          {{ confirmingDelete ? "Confirm delete" : "Delete" }}
        </AppButton>
        <AppButton type="button" variant="outline" @click="emit('close')">
          Cancel
        </AppButton>
        <AppButton type="submit" :disabled="saving">
          {{ saving ? "Saving…" : "Save" }}
        </AppButton>
      </div>
    </form>

    <template v-else>
      <p class="text-muted-foreground text-sm">
        Sign in to create and save your own
        {{ isStrategy ? "strategies" : "notes" }}.
      </p>
      <div v-if="record" class="trade-reflection">
        {{ "name" in record ? record.description : record.body }}
      </div>
      <AppButton to="/auth">
        Sign in
        <ArrowUpRight />
      </AppButton>
    </template>
  </AppModal>
</template>

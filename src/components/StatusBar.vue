<template>
  <div class="statusbar">
    <span class="status-item" v-if="showFormulaCount">公式数量: {{ formulaCount }}</span>
    <span class="status-item" v-if="lastSaved">上次保存: {{ lastSaved }}</span>
    <span class="status-item" v-if="wordCount !== undefined">字数: {{ wordCount }}</span>
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
interface Props {
  formulaCount?: number
  lastSaved?: string
  wordCount?: number
  showFormulaCount?: boolean
}

withDefaults(defineProps<Props>(), {
  formulaCount: 0,
  lastSaved: '',
  showFormulaCount: true
})
</script>

<style scoped>
.statusbar {
  display: flex;
  gap: 20px;
  padding: 8px 16px;
  background: #f8f9fa;
  border-top: 1px solid #e0e0e0;
  font-size: 12px;
  color: #666;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>

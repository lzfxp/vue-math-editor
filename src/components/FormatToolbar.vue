<template>
  <div class="format-toolbar">
    <div class="format-group">
      <button @click="$emit('format', 'bold')" class="format-btn" title="粗体 (Ctrl+B)">
        <span class="icon"><b>B</b></span>
      </button>
      <button @click="$emit('format', 'italic')" class="format-btn" title="斜体 (Ctrl+I)">
        <span class="icon"><i>I</i></span>
      </button>
      <button @click="$emit('format', 'underline')" class="format-btn" title="下划线 (Ctrl+U)">
        <span class="icon"><u>U</u></span>
      </button>
      <button @click="$emit('format', 'strikeThrough')" class="format-btn" title="删除线">
        <span class="icon"><s>S</s></span>
      </button>
    </div>

    <div class="toolbar-divider"></div>

    <div class="format-group" v-if="showFontSize">
      <select @change="$emit('format', 'fontSize', ($event.target as HTMLSelectElement).value)" class="format-select">
        <option value="">字号</option>
        <option value="1">很小</option>
        <option value="2">小</option>
        <option value="3" selected>中</option>
        <option value="4">大</option>
        <option value="5">很大</option>
        <option value="6">超大</option>
        <option value="7">巨大</option>
      </select>
    </div>

    <div class="toolbar-divider"></div>

    <div class="format-group" v-if="showAlignment">
      <button @click="$emit('format', 'justifyLeft')" class="format-btn" title="左对齐">
        <span class="icon">⇤</span>
      </button>
      <button @click="$emit('format', 'justifyCenter')" class="format-btn" title="居中">
        <span class="icon">⇔</span>
      </button>
      <button @click="$emit('format', 'justifyRight')" class="format-btn" title="右对齐">
        <span class="icon">⇥</span>
      </button>
    </div>

    <div class="toolbar-divider"></div>

    <div class="format-group" v-if="showLists">
      <button @click="$emit('format', 'insertUnorderedList')" class="format-btn" title="无序列表">
        <span class="icon">•</span>
      </button>
      <button @click="$emit('format', 'insertOrderedList')" class="format-btn" title="有序列表">
        <span class="icon">1.</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  showFontSize?: boolean
  showAlignment?: boolean
  showLists?: boolean
}

withDefaults(defineProps<Props>(), {
  showFontSize: true,
  showAlignment: true,
  showLists: true
})

defineEmits<{
  format: [command: string, value?: string]
}>()
</script>

<style scoped>
.format-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  background: #f0f0f0;
  border-bottom: 1px solid #ddd;
  flex-wrap: wrap;
}

.format-group {
  display: flex;
  gap: 2px;
  align-items: center;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: #ccc;
  margin: 0 4px;
}

.format-btn {
  min-width: 32px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid #ccc;
  background: #fff;
  border-radius: 3px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.format-btn:hover {
  background: #e0e0e0;
  border-color: #999;
}

.format-btn:active {
  background: #d0d0d0;
}

.format-btn .icon {
  font-weight: bold;
}

.format-select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid #ccc;
  border-radius: 3px;
  background: #fff;
  cursor: pointer;
}

.format-select:hover {
  border-color: #999;
}
</style>

<template>
  <div class="formula-toolbar">
    <div class="toolbar-group">
      <button type="button" class="toolbar-btn" @click="$emit('insert')" title="插入公式">
        <span class="icon">∑</span>
        <span class="text">插入公式</span>
      </button>
      <button type="button" class="toolbar-btn" @click="$emit('undo')" title="撤销 (Ctrl+Z)">
        <span class="icon">↶</span>
      </button>
      <button type="button" class="toolbar-btn" @click="$emit('redo')" title="重做 (Ctrl+Y)">
        <span class="icon">↷</span>
      </button>
      <button type="button" class="toolbar-btn" v-if="showImageUpload" @click="$emit('uploadImage')" title="上传图片 (支持粘贴)">
        <span class="icon">🖼</span>
        <span class="text">上传图片</span>
      </button>
    </div>
    <div class="toolbar-group" v-if="showClear">
      <button type="button" class="toolbar-btn danger" @click="$emit('clear')" title="清空">
        <span class="icon">🗑</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  showClear?: boolean
  showImageUpload?: boolean
}

withDefaults(defineProps<Props>(), {
  showClear: true,
  showImageUpload: true
})

defineEmits<{
  insert: []
  undo: []
  redo: []
  clear: []
  uploadImage: []
}>()
</script>

<style scoped>
.formula-toolbar {
  display: flex;
  gap: 8px;
  padding: 12px;
  background: #f8f9fa;
  border-bottom: 1px solid #e0e0e0;
  flex-wrap: wrap;
}

.toolbar-group {
  display: flex;
  gap: 4px;
  align-items: center;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid #d0d0d0;
  background: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.toolbar-btn:hover {
  background: #f0f0f0;
  border-color: #a0a0a0;
}

.toolbar-btn:active {
  background: #e0e0e0;
}

.toolbar-btn .icon {
  font-size: 16px;
}

.toolbar-btn .text {
  font-weight: 500;
}

.toolbar-btn.danger {
  color: #d32f2f;
  border-color: #ffcdd2;
}

.toolbar-btn.danger:hover {
  background: #ffebee;
}

@media (max-width: 768px) {
  .formula-toolbar {
    padding: 8px;
  }

  .toolbar-btn {
    padding: 6px 10px;
    font-size: 13px;
  }

  .toolbar-btn .text {
    display: none;
  }
}
</style>

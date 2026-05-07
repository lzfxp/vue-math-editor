<template>
  <div class="math-editor-container">
    <slot name="toolbar">
      <FormulaToolbar
        :show-clear="showClearButton"
        :show-image-upload="showImageUpload"
        @insert="insertFormula"
        @undo="undo"
        @redo="redo"
        @clear="clearAll"
        @uploadImage="handleImageUploadClick"
      />
    </slot>

    <slot name="format-toolbar" v-if="showFormatToolbar">
      <FormatToolbar
        :show-font-size="showFontSize"
        :show-alignment="showAlignment"
        :show-lists="showLists"
        @format="formatText"
      />
    </slot>

    <div
      ref="editorRef"
      class="math-editor"
      contenteditable="true"
      :data-placeholder="placeholder"
      @beforeinput="handleBeforeInput"
      @input="handleInput"
      @keydown="handleKeydown"
      @mousedown="handleMouseDown"
      @paste="handlePaste"
      @focus="isFocused = true"
      @blur="isFocused = false"
    ></div>

    <!-- 隐藏的文件上传输入 -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      style="display: none"
      @change="handleFileSelect"
    />

    <slot name="status-bar" :formula-count="formulaCount" :last-saved="lastSaved">
      <StatusBar
        :formula-count="formulaCount"
        :last-saved="lastSaved"
        :show-formula-count="showFormulaCount"
      />
    </slot>

    <slot name="modal">
      <FormulaModal
        v-model="showModal"
        v-model:latex="currentFormula"
        @confirm="confirmFormula"
        @cancel="handleCancelFormula"
      />
    </slot>

    <slot name="help">
      <div class="help-panel" v-if="showHelp">
        <h4>💡 使用说明</h4>
        <ul>
          <li>点击"插入公式"或按 <kbd>Ctrl</kbd> + <kbd>=</kbd> 插入公式</li>
          <li>点击已插入的公式可以编辑</li>
          <li>按 <kbd>Enter</kbd> 换行</li>
          <li>支持 <kbd>Ctrl+Z</kbd> 撤销 / <kbd>Ctrl+Y</kbd> 重做</li>
        </ul>
      </div>
    </slot>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import FormulaToolbar from './FormulaToolbar.vue'
import FormatToolbar from './FormatToolbar.vue'
import FormulaModal from './FormulaModal.vue'
import StatusBar from './StatusBar.vue'
import { useHistory } from '../composables/useHistory'
import { useFormula } from '../composables/useFormula'
import { useContent } from '../composables/useContent'

interface Props {
  modelValue?: string
  placeholder?: string
  showFormatToolbar?: boolean
  showClearButton?: boolean
  showFontSize?: boolean
  showAlignment?: boolean
  showLists?: boolean
  showFormulaCount?: boolean
  showHelp?: boolean
  maxHistorySize?: number
  maxLength?: number
  // 图片上传配置
  imageUploadUrl?: string
  imageUploadHeaders?: Record<string, string>
  imageUploadFieldName?: string
  imageMaxSize?: number
  acceptImageTypes?: string
  showImageUpload?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: '在此输入文字和公式...',
  showFormatToolbar: true,
  showClearButton: true,
  showFontSize: true,
  showAlignment: true,
  showLists: true,
  showFormulaCount: true,
  showHelp: true,
  maxHistorySize: 50,
  maxLength: undefined,
  // 图片上传默认配置
  imageUploadUrl: undefined,
  imageUploadHeaders: () => ({}),
  imageUploadFieldName: 'file',
  imageMaxSize: 10 * 1024 * 1024, // 10MB
  acceptImageTypes: 'image/jpeg,image/png,image/gif,image/webp',
  showImageUpload: true
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'max-length-exceeded': []
}>()

// Refs
const editorRef = ref<HTMLDivElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const isFocused = ref(false)
const showModal = ref(false)
const currentFormula = ref('')
const lastSaved = ref('')
// 保存输入前的内容快照，用于 maxLength 超限时回滚
const contentBeforeInput = ref('')

// 声明防抖计时器，用于键盘/输入法连续输入合并历史保存
let historyDebounceTimer: number | null = null

// 防抖版历史保存（专用于键盘/输入文本输入）
const saveToHistoryDebounced = () => {
  if (historyDebounceTimer) {
    clearTimeout(historyDebounceTimer)
  }
  historyDebounceTimer = window.setTimeout(() => {
    saveToHistory()
    historyDebounceTimer = null
  }, 500) // 停顿 500ms 记入一次历史
}

// 在组件卸载时清理计时器，并立即刷入最后一次未决的历史记录
onBeforeUnmount(() => {
  if (historyDebounceTimer) {
    clearTimeout(historyDebounceTimer)
    saveToHistory()
  }
})

// 处理取消公式弹窗，重新聚焦并还原选区
const handleCancelFormula = () => {
  showModal.value = false
  editorRef.value?.focus()
  // 只有在非编辑已有公式（即全新插入公式）被取消时，才恢复光标，防止在编辑模式下取消导致光标跳动
  if (!editingNode.value) {
    restoreCursorPosition()
  }
  clearSavedSelection()
  editingNode.value = null
}

// Composables
const { save: saveHistory, undo, redo } = useHistory({
  maxSize: props.maxHistorySize,
  editorRef,
  loadContent: (content: string) => {
    if (editorRef.value) {
      editorRef.value.innerHTML = content
      // 重新初始化 math-field 元素（与 createFormulaNode 保持一致）
      const mathFields = editorRef.value.querySelectorAll('math-field')
      mathFields.forEach((mf: any) => {
        const wrapper = mf.parentElement
        if (wrapper && wrapper.classList.contains('math-field-wrapper')) {
          mf.readOnly = true
          mf.disabled = true
          mf.removeAttribute('tabindex')
          mf.style.fontSize = '1.2em'
          mf.style.border = 'none'
          mf.style.padding = '0'
          mf.style.background = 'transparent'
          wrapper.contentEditable = 'false'
          // 在 Shadow DOM 中禁用指针事件，防止内部交互
          if (mf.shadowRoot) {
            const shadowContainer = mf.shadowRoot.querySelector('[part="container"]') as HTMLElement
            if (shadowContainer) {
              shadowContainer.style.pointerEvents = 'none'
            }
          }
        }
      })
      // 同步到 v-model，确保撤销/重做后父组件状态同步
      updateValue()
    }
  }
})

const { isEmpty, formulaCount, getHTMLContent, loadContent, updateValue, clearContent, checkLength } = useContent({
  editorRef,
  emit,
  maxLength: props.maxLength
})

const {
  editingNode,
  createFormulaNode,
  insertAtCursor,
  saveCursorPosition,
  restoreCursorPosition,
  clearSavedSelection
} = useFormula({ editorRef, isEmpty })

// 初始化
onMounted(() => {
  if (props.modelValue) {
    loadContent(props.modelValue)
  }
  saveToHistory()
})
watch(()=>props.modelValue, (newValue)=>{
  if(newValue !== undefined && newValue !== getHTMLContent()){
    // 只有在编辑器未获得焦点时（如外部重置内容），才通过 DOM 载入内容，彻底防止用户连续输入时光标跳动
    if (!isFocused.value) {
      loadContent(newValue)
      saveToHistory()
    }
  }
})

// 处理输入前事件，保存内容快照用于 maxLength 回滚
const handleBeforeInput = () => {
  if (props.maxLength && editorRef.value) {
    contentBeforeInput.value = editorRef.value.innerHTML
  }
}

// 处理输入
const handleInput = () => {
  clearSavedSelection()

  // 检查内容长度
  if (props.maxLength && editorRef.value) {
    const currentHtml = editorRef.value.innerHTML
    if (!checkLength(currentHtml)) {
      // 超过最大长度，恢复到输入前的内容
      loadContent(contentBeforeInput.value)
      emit('max-length-exceeded')
      return
    }
  }

  updateValue()
  // 文本连续输入采用防抖保存，优化性能和撤销栈，避免 50 次限制瞬满
  saveToHistoryDebounced()
}

// 格式化文本
const formatText = (command: string, value?: string) => {
  if (editorRef.value) {
    editorRef.value.focus()
  }

  if (value !== undefined) {
    document.execCommand(command, false, value)
  } else {
    document.execCommand(command, false, '')
  }

  updateValue()
  saveToHistory()

  // 重置 select 元素
  const selectElements = document.querySelectorAll('.format-select')
  selectElements.forEach((sel: any) => {
    if (sel.tagName === 'SELECT') {
      sel.value = ''
    }
  })
}

// 处理鼠标按下
const handleMouseDown = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  const wrapper = target.closest('.math-field-wrapper') as HTMLElement

  if (wrapper) {
    e.preventDefault()
    e.stopPropagation()
    editFormula(wrapper)
  }
}

// 处理键盘事件
const handleKeydown = (e: KeyboardEvent) => {
  const isModKey = e.ctrlKey || e.metaKey

  // Ctrl/Cmd+B - 粗体
  if (isModKey && e.key === 'b') {
    e.preventDefault()
    formatText('bold')
    return
  }

  // Ctrl/Cmd+I - 斜体
  if (isModKey && e.key === 'i') {
    e.preventDefault()
    formatText('italic')
    return
  }

  // Ctrl/Cmd+U - 下划线
  if (isModKey && e.key === 'u') {
    e.preventDefault()
    formatText('underline')
    return
  }

  // Ctrl/Cmd+= - 插入公式
  if (isModKey && (e.key === '=' || e.key === '+')) {
    e.preventDefault()
    insertFormula()
    return
  }

  // Backspace/Delete - 删除公式
  if (e.key === 'Backspace' || e.key === 'Delete') {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)

      // 检查光标是否在公式节点附近
      const { formulaNode, shouldDelete } = checkFormulaToDelete(range, e.key)

      if (shouldDelete && formulaNode) {
        e.preventDefault()
        formulaNode.remove()
        updateValue()
        saveToHistory()
        return
      }
    }
  }

  // Enter 键 - 允许换行
  if (e.key === 'Enter') {
    // 不阻止默认行为，允许正常换行
  }

  // Ctrl/Cmd+Z 撤销
  if (isModKey && e.key === 'z') {
    e.preventDefault()
    undo()
  }

  // Ctrl/Cmd+Y 重做
  if (isModKey && e.key === 'y') {
    e.preventDefault()
    redo()
  }
}

// 检查是否需要删除公式
const checkFormulaToDelete = (range: Range, key: string) => {
  if (!range.collapsed) {
    return { formulaNode: null, shouldDelete: false }
  }

  const { startContainer, startOffset } = range
  let adjacentElement: Element | null = null

  // 获取相邻元素
  if (key === 'Backspace') {
    // 退格键：检查光标前一个元素
    adjacentElement = getPreviousFormulaElement(startContainer, startOffset)
  } else if (key === 'Delete') {
    // Delete键：检查光标后一个元素
    adjacentElement = getNextFormulaElement(startContainer, startOffset)
  }

  if (adjacentElement?.classList.contains('math-field-wrapper')) {
    return { formulaNode: adjacentElement, shouldDelete: true }
  }

  return { formulaNode: null, shouldDelete: false }
}

// 获取光标前一个公式元素
const getPreviousFormulaElement = (node: Node, offset: number): Element | null => {
  // 1. 如果是在元素节点中，直接检查 offset - 1 的子节点
  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element
    if (offset > 0 && offset <= element.childNodes.length) {
      const prevNode = element.childNodes[offset - 1]
      if (prevNode.nodeType === Node.ELEMENT_NODE) {
        const prevEl = prevNode as Element
        if (prevEl.classList.contains('math-field-wrapper')) {
          return prevEl
        }
      }
    }
  }

  // 2. 如果是文本节点且 offset > 0，说明不在开头
  if (node.nodeType === Node.TEXT_NODE && offset > 0) {
    return null
  }

  // 3. 遍历查找前一个兄弟元素（只在编辑器内部遍历，绝不越界外溢）
  let current: Node | null = node
  while (current && current !== editorRef.value) {
    let sibling = current.previousSibling
    while (sibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE) {
        const element = sibling as Element
        if (element.classList.contains('math-field-wrapper')) {
          return element
        }
      }
      sibling = sibling.previousSibling
    }
    current = current.parentElement
  }

  return null
}

// 获取光标后一个公式元素
const getNextFormulaElement = (node: Node, offset: number): Element | null => {
  // 1. 如果是在元素节点中，直接检查 offset 的子节点
  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element
    if (offset >= 0 && offset < element.childNodes.length) {
      const nextNode = element.childNodes[offset]
      if (nextNode.nodeType === Node.ELEMENT_NODE) {
        const nextEl = nextNode as Element
        if (nextEl.classList.contains('math-field-wrapper')) {
          return nextEl
        }
      }
    }
  }

  // 2. 如果是文本节点且 offset < 长度，说明不在末尾
  const textLength = node.textContent?.length ?? 0
  if (node.nodeType === Node.TEXT_NODE && offset < textLength) {
    return null
  }

  // 3. 遍历查找后一个兄弟元素（只在编辑器内部遍历，绝不越界外溢）
  let current: Node | null = node
  while (current && current !== editorRef.value) {
    let sibling = current.nextSibling
    while (sibling) {
      if (sibling.nodeType === Node.ELEMENT_NODE) {
        const el = sibling as Element
        if (el.classList.contains('math-field-wrapper')) {
          return el
        }
      }
      sibling = sibling.nextSibling
    }
    current = current.parentElement
  }

  return null
}

// 插入公式
const insertFormula = () => {
  editingNode.value = null
  currentFormula.value = ''
  saveCursorPosition()
  // 保存插入前的内容快照，用于 maxLength 回滚
  if (props.maxLength && editorRef.value) {
    contentBeforeInput.value = editorRef.value.innerHTML
  }
  showModal.value = true

  nextTick(() => {
    const mathField = document.querySelector('.formula-modal math-field') as any
    mathField?.focus()
  })
}

// 编辑公式
const editFormula = (node: HTMLElement) => {
  editingNode.value = node
  currentFormula.value = ''

  // 保存编辑前的内容快照，用于 maxLength 回滚
  if (props.maxLength && editorRef.value) {
    contentBeforeInput.value = editorRef.value.innerHTML
  }

  nextTick(() => {
    currentFormula.value = node.dataset.latex || ''

    nextTick(() => {
      const mathField = document.querySelector('.formula-modal math-field') as any
      if (mathField) {
        mathField.value = node.dataset.latex || ''
      }
    })
  })

  showModal.value = true
}

// 确认公式
const confirmFormula = () => {
  if (!editorRef.value) return

  const latex = currentFormula.value.trim()

  // 如果 latex 为空，且正在编辑已有公式，则删除该公式
  if (!latex) {
    if (editingNode.value) {
      editingNode.value.remove()
      editingNode.value = null
    }
    showModal.value = false
    nextTick(() => {
      updateValue()
      saveToHistory()
      editorRef.value?.focus()
    })
    return
  }

  const wrapper = createFormulaNode(latex)

  if (editingNode.value) {
    editingNode.value.replaceWith(wrapper)
    // 自动将光标定位在被替换的公式节点之后，提供最平滑的接续体验
    const selection = window.getSelection()
    if (selection) {
      const range = document.createRange()
      range.setStartAfter(wrapper)
      range.setEndAfter(wrapper)
      selection.removeAllRanges()
      selection.addRange(range)
    }
  } else {
    editorRef.value.focus()
    restoreCursorPosition()
    insertAtCursor(wrapper)
  }

  clearSavedSelection()

  nextTick(() => {
    // 检查内容长度是否超限
    if (props.maxLength && editorRef.value && !checkLength(editorRef.value.innerHTML)) {
      // 恢复到输入前的内容
      loadContent(contentBeforeInput.value)
      emit('max-length-exceeded')
      showModal.value = false
      editorRef.value?.focus()
      return
    }

    showModal.value = false
    updateValue()
    saveToHistory()
    editorRef.value?.focus()
  })
}

// 保存到历史记录
const saveToHistory = () => {
  if (!editorRef.value) return
  const content = getHTMLContent()
  saveHistory(content)
  lastSaved.value = new Date().toLocaleTimeString()
}

// 清空所有内容
const clearAll = () => {
  if (!editorRef.value) return
  if (!confirm('确定要清空所有内容吗？')) return
  clearContent()
  saveToHistory()
}

// 暴露方法
defineExpose({
  insertFormula,
  clearAll,
  getContent: getHTMLContent,
  setContent: (content: string) => {
    loadContent(content)
    updateValue()
    saveToHistory()
  }
})

// ============ 图片上传相关方法 ============

/**
 * 处理图片上传按钮点击
 */
const handleImageUploadClick = () => {
  fileInputRef.value?.click()
}

/**
 * 处理文件选择
 */
const handleFileSelect = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  // 重置 input 以便可以再次选择同一文件
  target.value = ''

  try {
    const imageUrl = await uploadImage(file)
    insertImage(imageUrl)
  } catch (error) {
    console.error('图片上传失败:', error)
    alert(error instanceof Error ? error.message : '图片上传失败')
  }
}

/**
 * 处理粘贴事件
 */
const handlePaste = async (event: ClipboardEvent) => {
  const items = event.clipboardData?.items
  if (!items) return

  for (const item of Array.from(items)) {
    if (item.type.startsWith('image/')) {
      event.preventDefault()

      const file = item.getAsFile()
      if (!file) continue

      try {
        const imageUrl = await uploadImage(file)
        insertImage(imageUrl)
      } catch (error) {
        console.error('粘贴图片上传失败:', error)
        alert(error instanceof Error ? error.message : '图片上传失败')
      }
      return
    }
  }
}

/**
 * 上传图片到服务器
 */
const uploadImage = async (file: File): Promise<string> => {
  // 检查文件类型
  const acceptTypes = props.acceptImageTypes.split(',').map(t => t.trim())
  const fileType = file.type
  if (!acceptTypes.some(type => fileType.includes(type.replace('*', '')))) {
    throw new Error(`不支持的图片类型: ${fileType}`)
  }

  // 检查文件大小
  if (file.size > props.imageMaxSize) {
    const maxSizeMB = Math.round(props.imageMaxSize / (1024 * 1024))
    throw new Error(`图片大小不能超过 ${maxSizeMB}MB`)
  }

  if (!props.imageUploadUrl) {
    // 如果没有配置上传地址，使用 base64
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(file)
    })
  }

  const formData = new FormData()
  formData.append(props.imageUploadFieldName, file)

  const response = await fetch(props.imageUploadUrl, {
    method: 'POST',
    headers: props.imageUploadHeaders,
    body: formData
  })

  if (!response.ok) {
    throw new Error(`图片上传失败: ${response.status} ${response.statusText}`)
  }

  const result = await response.json()
  // 假设服务端返回 { url: "..." } 或 { data: { url: "..." } }
  return result.url || result.data?.url || result.link
}

/**
 * 创建图片节点
 */
const createImageNode = (src: string): HTMLImageElement => {
  const img = document.createElement('img')
  img.src = src
  img.alt = '图片'
  img.className = 'editor-image'
  img.contentEditable = 'false'
  return img
}

/**
 * 插入图片到编辑器
 */
const insertImage = (src: string) => {
  if (!editorRef.value) return

  // 保存插入前的内容快照
  const contentBeforeInsert = editorRef.value.innerHTML

  editorRef.value.focus()

  const img = createImageNode(src)

  // 在光标位置插入图片
  const selection = window.getSelection()
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0)
    range.deleteContents()
    range.insertNode(img)

    // 将光标移动到图片后面
    range.setStartAfter(img)
    range.setEndAfter(img)
    selection.removeAllRanges()
    selection.addRange(range)
  } else {
    editorRef.value.appendChild(img)
  }

  // 检查内容长度是否超限
  if (props.maxLength && !checkLength(editorRef.value.innerHTML)) {
    // 恢复到插入前的内容
    loadContent(contentBeforeInsert)
    emit('max-length-exceeded')
    return
  }

  updateValue()
  saveToHistory()
}
</script>

<style scoped>
.math-editor-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.math-editor {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  font-size: 16px;
  line-height: 1.8;
  outline: none;
  min-height: 300px;
  background: #ffffff;
  color: #333333;
  position: relative;
}

.math-editor:focus {
  background: #ffffff;
}

.math-editor:empty::before {
  content: attr(data-placeholder);
  color: #999999;
  pointer-events: none;
  position: absolute;
  top: 20px;
  left: 20px;
}

.math-editor :deep(*) {
  color: inherit;
}

.math-editor :deep(strong) {
  color: #000000;
  font-weight: bold;
}

.math-editor :deep(em) {
  font-style: italic;
}

.math-editor :deep(b),
.math-editor :deep(strong) {
  font-weight: bold;
}

.math-editor :deep(i),
.math-editor :deep(em),
.math-editor :deep(span[style*="font-style: italic"]),
.math-editor :deep(span[style*="font-style:italic"]) {
  font-style: italic !important;
}

.math-editor :deep(u) {
  text-decoration: underline;
}

.math-editor :deep(s),
.math-editor :deep(strike) {
  text-decoration: line-through;
}

.math-editor :deep(ul),
.math-editor :deep(ol) {
  margin: 8px 0;
  padding-left: 24px;
}

.math-editor :deep(li) {
  margin: 4px 0;
}

.math-editor :deep(blockquote) {
  border-left: 4px solid #ccc;
  margin: 8px 0;
  padding-left: 12px;
  color: #666;
}

.math-editor :deep(.math-field-wrapper) {
  display: inline-block;
  vertical-align: middle;
  margin: 0 4px;
  padding: 4px 8px;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  z-index: 1;
}

.math-editor :deep(.math-field-wrapper:hover) {
  background: #e3f2fd;
  border-color: #2196f3;
  box-shadow: 0 2px 4px rgba(33, 150, 243, 0.2);
  transform: translateY(-1px);
}

.math-editor :deep(.math-field-wrapper:active) {
  transform: translateY(0);
}

.math-editor :deep(.math-field-wrapper math-field) {
  border: none;
  background: transparent;
  padding: 0;
  min-width: unset;
  cursor: pointer;
  pointer-events: none;
}

/* 图片样式 */
.math-editor :deep(.editor-image) {
  max-width: 100%;
  height: auto;
  display: inline-block;
  margin: 8px 0;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.2s ease;
  cursor: pointer;
}

.math-editor :deep(.editor-image:hover) {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  transform: scale(1.02);
}

.help-panel {
  padding: 16px 20px;
  background: #fff3e0;
  border-top: 1px solid #ffb74d;
}

.help-panel h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  font-weight: 600;
}

.help-panel ul {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: #e65100;
}

.help-panel li {
  margin: 4px 0;
}

.help-panel kbd {
  padding: 2px 6px;
  background: #fff;
  border: 1px solid #ccc;
  border-radius: 3px;
  font-family: monospace;
  font-size: 12px;
}

@media (max-width: 768px) {
  .math-editor {
    padding: 15px;
    font-size: 15px;
  }
}
</style>

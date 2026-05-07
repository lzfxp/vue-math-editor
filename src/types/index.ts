/**
 * Vue Math Editor - Type Definitions
 */

import type { Ref } from 'vue'

// ============================================================================
// Component Props Types
// ============================================================================

export interface MathEditorProps {
  /** v-model 绑定的内容 */
  modelValue?: string
  /** 占位符文本 */
  placeholder?: string
  /** 是否显示格式化工具栏 */
  showFormatToolbar?: boolean
  /** 是否显示清空按钮 */
  showClearButton?: boolean
  /** 是否显示字号选择 */
  showFontSize?: boolean
  /** 是否显示对齐按钮 */
  showAlignment?: boolean
  /** 是否显示列表按钮 */
  showLists?: boolean
  /** 是否显示公式数量 */
  showFormulaCount?: boolean
  /** 是否显示帮助面板 */
  showHelp?: boolean
  /** 最大历史记录数量 */
  maxHistorySize?: number
  /** 内容最大长度（纯文本字符数） */
  maxLength?: number
  /** 图片上传接口地址 */
  imageUploadUrl?: string
  /** 图片上传请求头 */
  imageUploadHeaders?: Record<string, string>
  /** 图片上传字段名 */
  imageUploadFieldName?: string
  /** 图片最大大小（字节） */
  imageMaxSize?: number
  /** 允许的图片类型 */
  acceptImageTypes?: string
  /** 是否显示图片上传按钮 */
  showImageUpload?: boolean
}

export interface FormulaToolbarProps {
  /** 是否显示清空按钮 */
  showClear?: boolean
  /** 是否显示图片上传按钮 */
  showImageUpload?: boolean
}

export interface FormatToolbarProps {
  /** 是否显示字号选择 */
  showFontSize?: boolean
  /** 是否显示对齐按钮 */
  showAlignment?: boolean
  /** 是否显示列表按钮 */
  showLists?: boolean
}

export interface FormulaModalProps {
  /** 是否显示弹窗 */
  modelValue: boolean
  /** LaTeX 公式 */
  latex?: string
  /** 弹窗标题 */
  title?: string
  /** 确认按钮文本 */
  confirmText?: string
  /** 取消按钮文本 */
  cancelText?: string
}

export interface StatusBarProps {
  /** 公式数量 */
  formulaCount?: number
  /** 上次保存时间 */
  lastSaved?: string
  /** 字数 */
  wordCount?: number
  /** 是否显示公式数量 */
  showFormulaCount?: boolean
}

// ============================================================================
// Component Emits Types
// ============================================================================

export interface MathEditorEmits {
  'update:modelValue': [value: string]
  /** 内容超过最大长度时触发 */
  'max-length-exceeded': []
}

export interface FormulaToolbarEmits {
  insert: []
  undo: []
  redo: []
  clear: []
  /** 触发图片上传 */
  uploadImage: []
}

export interface FormatToolbarEmits {
  format: [command: string, value?: string]
}

export interface FormulaModalEmits {
  'update:modelValue': [value: boolean]
  'update:latex': [value: string]
  confirm: [latex: string]
  cancel: []
}

// ============================================================================
// Composable Types
// ============================================================================

export interface HistoryOptions {
  /** 最大历史记录数量 */
  maxSize?: number
  /** 编辑器引用 (可选) */
  editorRef?: Ref<HTMLDivElement | null>
  /** 加载内容的回调 */
  loadContent: (content: string) => void
}

export interface HistoryReturn {
  /** 历史记录数组 */
  history: Ref<string[]>
  /** 当前历史索引 */
  historyIndex: Ref<number>
  /** 保存到历史 */
  save: (content: string) => void
  /** 撤销 */
  undo: () => string | undefined
  /** 重做 */
  redo: () => string | undefined
  /** 是否可以撤销 */
  canUndo: () => boolean
  /** 是否可以重做 */
  canRedo: () => boolean
  /** 清空历史 */
  clear: () => void
}

export interface FormulaNode {
  element: HTMLSpanElement
  latex: string
}

export interface UseFormulaOptions {
  /** 编辑器引用 */
  editorRef: Ref<HTMLDivElement | null>
  /** 编辑器是否为空 */
  isEmpty: Ref<boolean>
}

export interface UseFormulaReturn {
  /** 当前公式 LaTeX */
  currentFormula: Ref<string>
  /** 正在编辑的节点 */
  editingNode: Ref<HTMLElement | null>
  /** 保存的光标位置 */
  savedSelection: Ref<Range | null>
  /** 创建公式节点 */
  createFormulaNode: (latex: string) => HTMLElement
  /** 在光标位置插入 */
  insertAtCursor: (node: Node) => boolean
  /** 保存光标位置 */
  saveCursorPosition: () => void
  /** 恢复光标位置 */
  restoreCursorPosition: () => void
  /** 清除保存的光标位置 */
  clearSavedSelection: () => void
  /** 编辑公式 */
  editFormula: (node: HTMLElement, callback: (latex: string) => void) => void
  /** 替换公式节点 */
  replaceFormula: (oldNode: HTMLElement, newNode: HTMLElement) => void
}

export interface UseContentOptions {
  /** 编辑器引用 */
  editorRef: Ref<HTMLDivElement | null>
  /** 触发更新事件 */
  emit: (event: 'update:modelValue', value: string) => void
  /** 内容最大长度（纯文本字符数） */
  maxLength?: number
}

export interface UseContentReturn {
  /** 编辑器是否为空 */
  isEmpty: Ref<boolean>
  /** 公式数量 */
  formulaCount: Ref<number>
  /** 获取 HTML 内容 */
  getHTMLContent: () => string
  /** 获取纯文本内容 */
  getTextContent: () => string
  /** 加载内容 */
  loadContent: (html: string) => void
  /** 更新值 */
  updateValue: () => void
  /** 清空内容 */
  clearContent: () => void
  /** 设置内容 */
  setContent: (content: string) => void
  /** 检查内容长度是否超限 */
  checkLength: (html: string) => boolean
}

export interface KeyboardShortcut {
  /** 按键 */
  key: string
  /** 是否需要 Ctrl/Cmd */
  ctrlKey?: boolean
  /** 是否需要 Shift */
  shiftKey?: boolean
  /** 是否需要 Alt */
  altKey?: boolean
  /** 处理函数 */
  handler: (e: KeyboardEvent) => void
  /** 描述 */
  description?: string
}

export interface UseKeyboardOptions {
  /** 是否启用全局快捷键 */
  global?: boolean
  /** 自定义快捷键 */
  shortcuts?: KeyboardShortcut[]
  /** 格式化文本命令 */
  formatText?: (command: string, value?: string) => void
  /** 撤销命令 */
  undo?: () => void
  /** 重做命令 */
  redo?: () => void
  /** 插入公式命令 */
  insertFormula?: () => void
}

export interface UseKeyboardReturn {
  /** 处理键盘事件 */
  handleKeydown: (e: KeyboardEvent) => void
  /** 获取快捷键帮助 */
  getShortcutHelp: () => Array<{ keys: string; description: string }>
  /** 所有快捷键 */
  shortcuts: KeyboardShortcut[]
}

// ============================================================================
// Utility Types
// ============================================================================

export type MathHTMLContent = string

export type LaTeXString = string

export interface FormulaData {
  latex: LaTeXString
  id?: string
}

import { onMounted, onUnmounted } from 'vue'

export interface KeyboardShortcut {
  key: string
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  handler: (e: KeyboardEvent) => void
  description?: string
}

export interface UseKeyboardOptions {
  /**
   * 是否启用全局快捷键（默认 false）
   */
  global?: boolean
  /**
   * 快捷键列表
   */
  shortcuts?: KeyboardShortcut[]
  /**
   * 格式化文本命令
   */
  formatText?: (command: string, value?: string) => void
  /**
   * 撤销命令
   */
  undo?: () => void
  /**
   * 重做命令
   */
  redo?: () => void
  /**
   * 插入公式命令
   */
  insertFormula?: () => void
}

/**
 * 键盘快捷键 Composable
 * @param options 配置选项
 * @returns 键盘事件处理函数
 */
export function useKeyboard(options: UseKeyboardOptions = {}) {
  const {
    global = false,
    shortcuts = [],
    formatText,
    undo,
    redo,
    insertFormula
  } = options

  /**
   * 默认快捷键配置
   */
  const defaultShortcuts: KeyboardShortcut[] = [
    // 文本格式化
    { key: 'b', ctrlKey: true, handler: () => formatText?.('bold'), description: '粗体' },
    { key: 'i', ctrlKey: true, handler: () => formatText?.('italic'), description: '斜体' },
    { key: 'u', ctrlKey: true, handler: () => formatText?.('underline'), description: '下划线' },
    // 撤销重做
    { key: 'z', ctrlKey: true, handler: () => undo?.(), description: '撤销' },
    { key: 'y', ctrlKey: true, handler: () => redo?.(), description: '重做' },
    // 插入公式
    { key: '=', ctrlKey: true, handler: () => insertFormula?.(), description: '插入公式' },
    ...shortcuts
  ]

  /**
   * 处理键盘事件
   */
  const handleKeydown = (e: KeyboardEvent) => {
    for (const shortcut of defaultShortcuts) {
      const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase()
      const ctrlMatch = shortcut.ctrlKey ? e.ctrlKey || e.metaKey : !e.ctrlKey && !e.metaKey
      const shiftMatch = shortcut.shiftKey ? e.shiftKey : !e.shiftKey
      const altMatch = shortcut.altKey ? e.altKey : !e.altKey

      if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
        e.preventDefault()
        shortcut.handler(e)
        return
      }
    }
  }

  /**
   * 处理全局键盘事件
   */
  const handleGlobalKeydown = (e: KeyboardEvent) => {
    // 只处理插入公式快捷键（Ctrl/Cmd +=）
    if ((e.ctrlKey || e.metaKey) && e.key === '=') {
      e.preventDefault()
      insertFormula?.()
    }
  }

  // 挂载和卸载事件监听
  if (global) {
    onMounted(() => {
      document.addEventListener('keydown', handleGlobalKeydown)
    })

    onUnmounted(() => {
      document.removeEventListener('keydown', handleGlobalKeydown)
    })
  }

  /**
   * 获取快捷键帮助信息
   */
  const getShortcutHelp = () => {
    return defaultShortcuts
      .filter(s => s.description)
      .map(s => {
        const keys = []
        if (s.ctrlKey) keys.push('Ctrl')
        if (s.shiftKey) keys.push('Shift')
        if (s.altKey) keys.push('Alt')
        keys.push(s.key.toUpperCase())
        return {
          keys: keys.join('+'),
          description: s.description || ''
        }
      })
  }

  return {
    handleKeydown,
    getShortcutHelp,
    shortcuts: defaultShortcuts
  }
}

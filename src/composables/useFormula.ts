import { ref, Ref, nextTick } from 'vue'

export interface FormulaNode {
  element: HTMLSpanElement
  latex: string
}

export interface UseFormulaOptions {
  editorRef: Ref<HTMLDivElement | null>
  isEmpty: Ref<boolean>
}

/**
 * 公式操作 Composable
 * @param options 配置选项
 * @returns 公式相关方法和状态
 */
export function useFormula(options: UseFormulaOptions) {
  const { editorRef, isEmpty } = options

  const currentFormula = ref('')
  const editingNode = ref<HTMLElement | null>(null)
  const savedSelection = ref<Range | null>(null)

  /**
   * 创建公式节点
   * @param latex LaTeX 公式字符串
   * @returns 公式 DOM 节点
   */
  const createFormulaNode = (latex: string): HTMLElement => {
    const wrapper = document.createElement('span')
    wrapper.className = 'math-field-wrapper'
    wrapper.dataset.latex = latex
    wrapper.contentEditable = 'false'

    const mathField = document.createElement('math-field') as any
    mathField.value = latex
    mathField.readOnly = true
    mathField.disabled = true // 禁用交互
    mathField.style.fontSize = '1.2em'
    mathField.style.border = 'none'
    mathField.style.padding = '0'
    mathField.style.background = 'transparent'

    // 移除tabindex以防止获得焦点
    mathField.removeAttribute('tabindex')

    wrapper.appendChild(mathField)

    // 在Shadow DOM中设置pointer-events: none
    nextTick(() => {
      if (mathField.shadowRoot) {
        const shadowContainer = mathField.shadowRoot.querySelector('[part="container"]') as HTMLElement
        if (shadowContainer) {
          shadowContainer.style.pointerEvents = 'none'
        }
      }
    })

    return wrapper
  }

  /**
   * 在光标位置插入节点
   * @param node 要插入的节点
   */
  const insertAtCursor = (node: Node) => {
    if (!editorRef.value) return

    // 如果编辑区为空，直接清空内容并将新节点追加到最前面，防止 Range 被破坏（离线化）
    if (isEmpty.value) {
      editorRef.value.innerHTML = ''
      editorRef.value.appendChild(node)

      // 手动建立新选区指向公式节点之后
      const selection = window.getSelection()
      if (selection) {
        const range = document.createRange()
        range.setStartAfter(node)
        range.setEndAfter(node)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      return true
    }

    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) {
      // 如果没有选区，直接追加到编辑器末尾
      editorRef.value.appendChild(node)
      return true
    }

    const range = selection.getRangeAt(0)

    // 检查选区是否在编辑器内
    if (!editorRef.value.contains(range.commonAncestorContainer)) {
      // 如果不在编辑器内，追加到末尾
      editorRef.value.appendChild(node)
      return true
    }

    range.deleteContents()
    range.insertNode(node)

    // 将光标移动到节点后面
    range.setStartAfter(node)
    range.setEndAfter(node)
    selection.removeAllRanges()
    selection.addRange(range)

    return true
  }

  /**
   * 保存当前光标位置
   */
  const saveCursorPosition = () => {
    if (editorRef.value) {
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        savedSelection.value = selection.getRangeAt(0).cloneRange()
      }
    }
  }

  /**
   * 恢复光标位置
   */
  const restoreCursorPosition = () => {
    if (savedSelection.value && editorRef.value) {
      editorRef.value.focus()
      const selection = window.getSelection()
      if (selection) {
        selection.removeAllRanges()
        selection.addRange(savedSelection.value)
      }
    }
  }

  /**
   * 清除保存的光标位置
   */
  const clearSavedSelection = () => {
    savedSelection.value = null
  }

  /**
   * 编辑公式
   * @param node 公式节点
   * @param callback 回调函数，接收 LaTeX 值
   */
  const editFormula = (node: HTMLElement, callback: (latex: string) => void) => {
    editingNode.value = node
    const latex = node.dataset.latex || ''
    currentFormula.value = latex
    callback(latex)
  }

  /**
   * 替换公式节点
   * @param oldNode 旧节点
   * @param newNode 新节点
   */
  const replaceFormula = (oldNode: HTMLElement, newNode: HTMLElement) => {
    oldNode.replaceWith(newNode)
  }

  return {
    currentFormula,
    editingNode,
    savedSelection,
    createFormulaNode,
    insertAtCursor,
    saveCursorPosition,
    restoreCursorPosition,
    clearSavedSelection,
    editFormula,
    replaceFormula
  }
}

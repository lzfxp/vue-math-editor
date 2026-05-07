import { ref, Ref } from 'vue'

export interface HistoryOptions {
  maxSize?: number
  editorRef?: Ref<HTMLDivElement | null>
  loadContent: (content: string) => void
}

/**
 * 历史记录管理 Composable
 * @param maxSize 最大历史记录数量，默认 50
 * @returns 历史记录相关方法和状态
 */
export function useHistory(options: HistoryOptions) {
  const { maxSize = 50, loadContent } = options

  const history = ref<string[]>([])
  const historyIndex = ref(-1)

  /**
   * 保存当前状态到历史记录
   * @param content 要保存的内容
   */
  const save = (content: string) => {
    // 删除当前位置之后的历史
    history.value = history.value.slice(0, historyIndex.value + 1)
    // 添加新状态
    history.value.push(content)
    historyIndex.value = history.value.length - 1
    // 限制大小
    if (history.value.length > maxSize) {
      history.value.shift()
      historyIndex.value--
    }
  }

  /**
   * 撤销操作
   */
  const undo = () => {
    if (historyIndex.value > 0) {
      historyIndex.value--
      const content = history.value[historyIndex.value]
      loadContent(content)
      return content
    }
  }

  /**
   * 重做操作
   */
  const redo = () => {
    if (historyIndex.value < history.value.length - 1) {
      historyIndex.value++
      const content = history.value[historyIndex.value]
      loadContent(content)
      return content
    }
  }

  /**
   * 是否可以撤销
   */
  const canUndo = () => historyIndex.value > 0

  /**
   * 是否可以重做
   */
  const canRedo = () => historyIndex.value < history.value.length - 1

  /**
   * 清空历史记录
   */
  const clear = () => {
    history.value = []
    historyIndex.value = -1
  }

  return {
    history,
    historyIndex,
    save,
    undo,
    redo,
    canUndo,
    canRedo,
    clear
  }
}

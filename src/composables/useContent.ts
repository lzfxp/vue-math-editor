import { Ref, computed } from 'vue'
import DOMPurify from 'dompurify'

export interface UseContentOptions {
  editorRef: Ref<HTMLDivElement | null>
  emit: (event: 'update:modelValue', value: string) => void
  maxLength?: number
}

// 允许的 HTML 标签和属性（用于 XSS 防护）
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: ['P', 'STRONG', 'EM', 'U', 'S', 'STRIKE', 'UL', 'OL', 'LI', 'SPAN', 'MATH-FIELD', 'DIV', 'BR', 'BLOCKQUOTE',
    // 表格标签
    'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'CAPTION',
    // 图片标签
    'IMG'
  ],
  ALLOWED_ATTR: ['class', 'data-latex', 'value', 'readonly', 'style', 'contenteditable', 'id', 'disabled',
    // 表格属性
    'colspan', 'rowspan', 'scope',
    // 图片属性
    'src', 'alt', 'width', 'height'
  ],
  ALLOW_DATA_ATTR: false,
  ALLOW_UNKNOWN_PROTOCOLS: false,
  SAFE_FOR_JQUERY: true
}

/**
 * 内容管理 Composable
 * @param options 配置选项
 * @returns 内容相关方法和状态
 */
export function useContent(options: UseContentOptions) {
  const { editorRef, emit, maxLength } = options

  /**
   * 检查内容长度是否超过限制
   */
  const checkLength = (html: string): boolean => {
    if (!maxLength) return true
    // 计算实际内容长度（去除 HTML 标签）
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html
    const textLength = tempDiv.textContent?.length || 0
    return textLength <= maxLength
  }

  /**
   * 获取编辑器的 HTML 内容（经过安全清理）
   */
  const getHTMLContent = (): string => {
    if (!editorRef.value) return ''

    try {
      const rawHtml = editorRef.value.innerHTML
      // 使用 DOMPurify 清理 HTML，防止 XSS 攻击
      const cleanHtml = DOMPurify.sanitize(rawHtml, SANITIZE_CONFIG)
      return cleanHtml
    } catch (error) {
      console.error('Failed to sanitize HTML content:', error)
      // 降级：返回空内容而不是可能危险的 HTML
      return ''
    }
  }

  /**
   * 获取编辑器的纯文本内容
   */
  const getTextContent = (): string => {
    if (!editorRef.value) return ''
    try {
      return editorRef.value.innerText || ''
    } catch (error) {
      console.error('Failed to get text content:', error)
      return ''
    }
  }

  /**
   * 加载 HTML 内容到编辑器（带错误处理）
   * @param html HTML 内容
   */
  const loadContent = (html: string) => {
    if (!editorRef.value) {
      console.warn('Editor ref is null, cannot load content')
      return
    }

    try {
      // 验证输入类型
      if (typeof html !== 'string') {
        console.warn('Invalid content type, expected string:', typeof html)
        html = ''
      }

      // 清理输入内容（防止从数据库加载已损坏的 HTML）
      const cleanHtml = DOMPurify.sanitize(html, SANITIZE_CONFIG)
      editorRef.value.innerHTML = cleanHtml

      // 安全地重新初始化 math-field 元素
      const mathFields = editorRef.value.querySelectorAll('math-field')
      mathFields.forEach((mf: any, index: number) => {
        try {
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
        } catch (e) {
          console.error(`Failed to initialize math-field at index ${index}:`, e)
          // 移除损坏的公式元素
          mf.remove()
        }
      })
    } catch (error) {
      console.error('Failed to load content:', error)
      // 降级：清空编辑器
      try {
        editorRef.value.innerHTML = ''
      } catch (e) {
        console.error('Failed to clear editor after load error:', e)
      }
    }
  }

  /**
   * 更新 v-model 值
   */
  const updateValue = () => {
    const content = getHTMLContent()
    emit('update:modelValue', content)
  }

  /**
   * 计算编辑器是否为空
   */
  const isEmpty = computed(() => {
    if (!editorRef.value) return true
    try {
      const content = editorRef.value.innerText?.trim() || ''
      const hasFormulas = editorRef.value.querySelectorAll('.math-field-wrapper').length > 0
      return !content && !hasFormulas
    } catch (error) {
      console.error('Failed to check if editor is empty:', error)
      return true
    }
  })

  /**
   * 计算公式数量
   */
  const formulaCount = computed(() => {
    if (!editorRef.value) return 0
    try {
      return editorRef.value.querySelectorAll('.math-field-wrapper').length
    } catch (error) {
      console.error('Failed to count formulas:', error)
      return 0
    }
  })

  /**
   * 清空编辑器内容
   */
  const clearContent = () => {
    if (!editorRef.value) return
    try {
      editorRef.value.innerHTML = ''
      updateValue()
    } catch (error) {
      console.error('Failed to clear content:', error)
    }
  }

  /**
   * 设置编辑器内容
   * @param content HTML 内容
   */
  const setContent = (content: string) => {
    loadContent(content)
    updateValue()
  }

  return {
    isEmpty,
    formulaCount,
    getHTMLContent,
    getTextContent,
    loadContent,
    updateValue,
    clearContent,
    setContent,
    checkLength
  }
}

<template>
  <Teleport to="body">
    <div class="formula-modal" v-if="modelValue" @click.self="close">
    <div class="modal-content">
      <div class="modal-header">
        <h3>{{ title }}</h3>
        <button class="close-btn" @click="close" title="关闭">×</button>
      </div>
      <div class="modal-body">
        <div class="embedded-mathtype-editor">
          <!-- 顶部工具栏 -->
          <div class="editor-toolbar">
            <div class="toolbar-left">
              <button @click="undo" class="tool-btn" title="撤销 (Ctrl+Z)">
                <span class="icon">↶</span>
              </button>
              <button @click="redo" class="tool-btn" title="重做 (Ctrl+Y)">
                <span class="icon">↷</span>
              </button>
              <div class="toolbar-divider"></div>
              <button @click="clearAll" class="tool-btn" title="清空">
                <span class="icon">🗑️</span>
              </button>
            </div>
            <div class="toolbar-right">
              <button @click="copyLatex($event)" class="tool-btn" title="复制 LaTeX">
                <span class="icon">📋</span>
              </button>
            </div>
          </div>

          <!-- 符号面板 -->
          <div class="symbols-panel">
            <!-- 分类标签 -->
            <div class="category-tabs">
              <button
                v-for="category in categories"
                :key="category.id"
                @click="activeCategory = category.id"
                :class="['category-tab', { active: activeCategory === category.id }]"
                class="tab-button"
              >
                {{ category.name }}
              </button>
            </div>

            <!-- 符号按钮网格 -->
            <div class="symbols-grid">
              <button
                v-for="symbol in currentSymbols"
                :key="symbol.latex"
                @click="insertSymbol(symbol)"
                :class="['symbol-btn', { wide: symbol.wide }]"
                :title="symbol.name"
              >
                <span v-html="symbol.display"></span>
              </button>
            </div>
          </div>

          <!-- 主编辑区域 -->
          <div class="main-editor-area">
            <div class="editor-label">
              <span>公式编辑区（可直接输入，所见即所得）</span>
              <span class="latex-hint">LaTeX: {{ latexValue || '(空)' }}</span>
            </div>

            <!-- MathLive 编辑器 - 可直接编辑 -->
            <math-field
              ref="mathFieldRef"
              v-model="latexValue"
              class="mathlive-editor"
              @input="handleInput"
              @keydown.enter.prevent="confirm"
              @keydown.esc.prevent="close"
            ></math-field>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" @click="close">{{ cancelText }}</button>
        <button class="btn btn-primary" @click="confirm">{{ confirmText }}</button>
      </div>
    </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { MathfieldElement } from 'mathlive'

// 注册 MathLive（延迟到 onMounted，避免 SSR 环境报错）
onMounted(() => {
  if (typeof customElements !== 'undefined' && !customElements.get('math-field')) {
    customElements.define('math-field', MathfieldElement)
  }
})

interface Props {
  modelValue: boolean
  latex?: string
  title?: string
  confirmText?: string
  cancelText?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  latex: '',
  title: '编辑公式',
  confirmText: '确定',
  cancelText: '取消'
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:latex': [value: string]
  'confirm': [latex: string]
  'cancel': []
}>()

const mathFieldRef = ref<InstanceType<typeof MathfieldElement> | null>(null)
const latexValue = ref(props.latex || '')
const activeCategory = ref('basic')

// 历史记录
const history = ref<string[]>([''])
const historyIndex = ref(0)

// 符号分类
const categories = [
  { id: 'basic', name: '🔢 基础' },
  { id: 'greek', name: '🇬 希腊' },
  { id: 'operator', name: '➕ 运算' },
  { id: 'calculus', name: '∫ 微积分' },
  { id: 'set', name: '∈ 集合' },
  { id: 'arrow', name: '→ 箭头' },
  { id: 'logic', name: '∧ 逻辑' },
  { id: 'functions', name: 'f(x) 函数' },
  { id: 'chemistry', name: '⚗️ 化学' }
]

// 符号数据
interface Symbol {
  latex: string
  display: string
  name: string
  wide?: boolean
}

const symbols: Record<string, Symbol[]> = {
  basic: [
    { latex: ' + ', display: '+', name: '加' },
    { latex: ' - ', display: '−', name: '减' },
    { latex: '\\times', display: '×', name: '乘' },
    { latex: '\\div', display: '÷', name: '除' },
    { latex: ' = ', display: '=', name: '等于' },
    { latex: '\\neq', display: '≠', name: '不等于' },
    { latex: '\\pm', display: '±', name: '正负' },
    { latex: '\\approx', display: '≈', name: '约等于' },
    { latex: '\\leq', display: '≤', name: '小于等于' },
    { latex: '\\geq', display: '≥', name: '大于等于' },
    { latex: '^2', display: '²', name: '平方' },
    { latex: '^3', display: '³', name: '立方' },
    { latex: '^', display: 'ⁿ', name: '上标' },
    { latex: '_', display: 'ₙ', name: '下标' },
    { latex: '\\frac{#}{#}', display: '<span class="frac-preview"><span class="num">a</span><span class="bar">/</span><span class="den">b</span></span>', name: '分数', wide: true },
    { latex: '\\sqrt{#}', display: '<span class="root-preview">√<span class="radicand">x</span></span>', name: '根号' },
    { latex: '\\sqrt[3]{#}', display: '<span class="nth-root-preview"><span class="index">3</span>√<span class="radicand">x</span></span>', name: '立方根' },
    { latex: '\\sqrt[4]{#}', display: '<span class="nth-root-preview"><span class="index">4</span>√<span class="radicand">x</span></span>', name: '四次根' },
    { latex: '\\sqrt[#]{#}', display: '<span class="nth-root-preview"><span class="index">n</span>√<span class="radicand">x</span></span>', name: 'n次根（自定义）', wide: true },
    // 新增基础符号
    { latex: '\\bar{#}', display: 'x̄', name: '平均值' },
    { latex: '\\hat{#}', display: 'x̂', name: '估计值' },
    { latex: '\\vec{#}', display: 'x⃗', name: '向量' },
    { latex: '\\dot{#}', display: 'ẋ', name: '导数点' },
    { latex: '\\ddot{#}', display: 'ẍ', name: '二阶导数' },
    { latex: '\\prime', display: '′', name: '导数撇' },
    { latex: '\\degree', display: '°', name: '度' },
    { latex: '\\angle', display: '∠', name: '角' },
    { latex: '\\parallel', display: '<svg width="12" height="16" viewBox="0 0 12 16" xmlns="http://www.w3.org/2000/svg"><line x1="3" y1="0" x2="3" y2="16" stroke="currentColor" stroke-width="2"/><line x1="9" y1="0" x2="9" y2="16" stroke="currentColor" stroke-width="2"/></svg>', name: '平行' },
    { latex: '\\perp', display: '⊥', name: '垂直' },
  ],
  greek: [
    { latex: '\\alpha', display: 'α', name: 'alpha' },
    { latex: '\\beta', display: 'β', name: 'beta' },
    { latex: '\\gamma', display: 'γ', name: 'gamma' },
    { latex: '\\delta', display: 'δ', name: 'delta' },
    { latex: '\\epsilon', display: 'ε', name: 'epsilon' },
    { latex: '\\zeta', display: 'ζ', name: 'zeta' },
    { latex: '\\eta', display: 'η', name: 'eta' },
    { latex: '\\theta', display: 'θ', name: 'theta' },
    { latex: '\\iota', display: 'ι', name: 'iota' },
    { latex: '\\kappa', display: 'κ', name: 'kappa' },
    { latex: '\\lambda', display: 'λ', name: 'lambda' },
    { latex: '\\mu', display: 'μ', name: 'mu' },
    { latex: '\\nu', display: 'ν', name: 'nu' },
    { latex: '\\xi', display: 'ξ', name: 'xi' },
    { latex: '\\omicron', display: 'ο', name: 'omicron' },
    { latex: '\\pi', display: 'π', name: 'pi' },
    { latex: '\\rho', display: 'ρ', name: 'rho' },
    { latex: '\\sigma', display: 'σ', name: 'sigma' },
    { latex: '\\tau', display: 'τ', name: 'tau' },
    { latex: '\\upsilon', display: 'υ', name: 'upsilon' },
    { latex: '\\phi', display: 'φ', name: 'phi' },
    { latex: '\\chi', display: 'χ', name: 'chi' },
    { latex: '\\psi', display: 'ψ', name: 'psi' },
    { latex: '\\omega', display: 'ω', name: 'omega' },
    { latex: '\\Gamma', display: 'Γ', name: 'Gamma' },
    { latex: '\\Delta', display: 'Δ', name: 'Delta' },
    { latex: '\\Lambda', display: 'Λ', name: 'Lambda' },
    { latex: '\\Xi', display: 'Ξ', name: 'Xi' },
    { latex: '\\Pi', display: 'Π', name: 'Pi' },
    { latex: '\\Sigma', display: 'Σ', name: 'Sigma' },
    { latex: '\\Phi', display: 'Φ', name: 'Phi' },
    { latex: '\\Psi', display: 'Ψ', name: 'Psi' },
    { latex: '\\Omega', display: 'Ω', name: 'Omega' },
  ],
  operator: [
    { latex: '<', display: '<', name: '小于' },
    { latex: '>', display: '>', name: '大于' },
    { latex: '\\cdot', display: '⋅', name: '点乘' },
    { latex: '\\ast', display: '∗', name: '星号' },
    { latex: '\\mid', display: '∣', name: '竖线' },
    { latex: '\\parallel', display: '<svg width="12" height="16" viewBox="0 0 12 16" xmlns="http://www.w3.org/2000/svg"><line x1="3" y1="0" x2="3" y2="16" stroke="currentColor" stroke-width="2"/><line x1="9" y1="0" x2="9" y2="16" stroke="currentColor" stroke-width="2"/></svg>', name: '平行' },
    { latex: '\\perp', display: '⊥', name: '垂直' },
  ],
  calculus: [
    { latex: '\\int', display: '∫', name: '积分' },
    { latex: '\\iint', display: '∬', name: '二重积分' },
    { latex: '\\iiint', display: '∭', name: '三重积分' },
    { latex: '\\oint', display: '∮', name: '环路积分' },
    { latex: '\\oiint', display: '∯', name: '闭合面积分' },
    { latex: '\\oiiint', display: '∰', name: '闭合体积分' },
    { latex: '\\sum', display: '∑', name: '求和' },
    { latex: '\\prod', display: '∏', name: '求积' },
    { latex: '\\coprod', display: '∐', name: '余求积' },
    { latex: '\\lim_{#\\to #}', display: 'lim', name: '极限' },
    { latex: '\\frac{d}{dx}', display: 'd/dx', name: '导数', wide: true },
    { latex: '\\partial', display: '∂', name: '偏导数' },
    { latex: '\\nabla', display: '∇', name: '梯度' },
    { latex: '\\nabla\\cdot', display: '∇·', name: '散度' },
    { latex: '\\nabla\\times', display: '∇×', name: '旋度' },
    { latex: '\\infty', display: '∞', name: '无穷' },
  ],
  set: [
    { latex: '\\in', display: '∈', name: '属于' },
    { latex: '\\notin', display: '∉', name: '不属于' },
    { latex: '\\subset', display: '⊂', name: '子集' },
    { latex: '\\subseteq', display: '⊆', name: '子集等于' },
    { latex: '\\supset', display: '⊃', name: '超集' },
    { latex: '\\supseteq', display: '⊇', name: '超集等于' },
    { latex: '\\cup', display: '∪', name: '并集' },
    { latex: '\\cap', display: '∩', name: '交集' },
    { latex: '\\forall', display: '∀', name: '任意' },
    { latex: '\\exists', display: '∃', name: '存在' },
    { latex: '\\emptyset', display: '∅', name: '空集' },
  ],
  arrow: [
    { latex: '\\rightarrow', display: '→', name: '右箭头' },
    { latex: '\\leftarrow', display: '←', name: '左箭头' },
    { latex: '\\leftrightarrow', display: '↔', name: '双向箭头' },
    { latex: '\\Rightarrow', display: '⇒', name: '右双箭头' },
    { latex: '\\Leftarrow', display: '⇐', name: '左双箭头' },
    { latex: '\\Leftrightarrow', display: '⇔', name: '双箭头' },
    { latex: '\\uparrow', display: '↑', name: '上箭头' },
    { latex: '\\downarrow', display: '↓', name: '下箭头' },
    { latex: '\\updownarrow', display: '↕', name: '上下箭头' },
    { latex: '\\nwarrow', display: '↖', name: '左上箭头' },
    { latex: '\\nearrow', display: '↗', name: '右上箭头' },
    { latex: '\\searrow', display: '↘', name: '右下箭头' },
    { latex: '\\swarrow', display: '↙', name: '左下箭头' },
  ],
  logic: [
    { latex: '\\land', display: '∧', name: '且' },
    { latex: '\\lor', display: '∨', name: '或' },
    { latex: '\\neg', display: '¬', name: '非' },
    { latex: '\\exists!', display: '∃!', name: '唯一存在' },
    { latex: '\\nexists', display: '∄', name: '不存在' },
  ],
  functions: [
    { latex: '\\sin', display: 'sin', name: '正弦' },
    { latex: '\\cos', display: 'cos', name: '余弦' },
    { latex: '\\tan', display: 'tan', name: '正切' },
    { latex: '\\cot', display: 'cot', name: '余切' },
    { latex: '\\sec', display: 'sec', name: '正割' },
    { latex: '\\csc', display: 'csc', name: '余割' },
    { latex: '\\arcsin', display: 'arcsin', name: '反正弦', wide: true },
    { latex: '\\arccos', display: 'arccos', name: '反余弦', wide: true },
    { latex: '\\arctan', display: 'arctan', name: '反正切', wide: true },
    { latex: '\\log', display: 'log', name: '对数' },
    { latex: '\\ln', display: 'ln', name: '自然对数' },
    { latex: '\\lg', display: 'lg', name: '常用对数' },
    { latex: '\\exp', display: 'exp', name: '指数' },
  ],
  chemistry: [
    { latex: 'H_2O', display: 'H₂O', name: '水' },
    { latex: 'O_2', display: 'O₂', name: '氧气' },
    { latex: 'CO_2', display: 'CO₂', name: '二氧化碳' },
    { latex: 'NaCl', display: 'NaCl', name: '氯化钠' },
    { latex: 'H_2SO_4', display: 'H₂SO₄', name: '硫酸' },
    { latex: 'C_6H_{12}O_6', display: 'C₆H₁₂O₆', name: '葡萄糖' },
    { latex: 'CH_4', display: 'CH₄', name: '甲烷' },
    { latex: 'NH_3', display: 'NH₃', name: '氨气' },
  ]
}

// 当前显示的符号
const currentSymbols = computed(() => symbols[activeCategory.value] || [])

// 处理输入
const handleInput = (event: any) => {
  const value = event.target?.value ?? ''
  latexValue.value = value
  saveToHistory(value)
}

// 插入符号
const insertSymbol = (symbol: Symbol) => {
  if (!mathFieldRef.value) return

  const mf = mathFieldRef.value

  // 对于上下标，使用 typedText 命令来正确处理光标位置
  if (symbol.latex === '^') {
    mf.executeCommand(['typedText', '^', { focus: true, feedback: false, simulateKeystroke: true }])
  } else if (symbol.latex === '_') {
    mf.executeCommand(['typedText', '_', { focus: true, feedback: false, simulateKeystroke: true }])
  } else {
    let latexToInsert = symbol.latex

    // 如果有选区且不是折叠状态（即真正有选中内容）
    if (!mf.selectionIsCollapsed && symbol.latex.includes('#')) {
      const selectedLatex = mf.getValue(mf.selection)

      if (symbol.latex.match(/#/g)?.length === 1) {
        latexToInsert = symbol.latex.replace('#', selectedLatex)
      } else {
        const placeholderCount = (symbol.latex.match(/#/g) || []).length
        if (placeholderCount === 2) {
          mf.executeCommand(['deleteBackward'])
          latexToInsert = symbol.latex.replace('#', selectedLatex).replace('#', '')
        } else {
          latexToInsert = symbol.latex.replace(/#/g, selectedLatex)
        }
      }
    }

    mf.executeCommand(['insert', latexToInsert])
  }

  latexValue.value = mf.value
  saveToHistory(mf.value)

  nextTick(() => {
    mf.focus()
  })
}

// 撤销
const undo = () => {
  if (historyIndex.value > 0) {
    historyIndex.value--
    const value = history.value[historyIndex.value]
    latexValue.value = value
    if (mathFieldRef.value) {
      mathFieldRef.value.value = value
    }
  }
}

// 重做
const redo = () => {
  if (historyIndex.value < history.value.length - 1) {
    historyIndex.value++
    const value = history.value[historyIndex.value]
    latexValue.value = value
    if (mathFieldRef.value) {
      mathFieldRef.value.value = value
    }
  }
}

// 清空
const clearAll = () => {
  latexValue.value = ''
  if (mathFieldRef.value) {
    mathFieldRef.value.value = ''
  }
  saveToHistory('')
}

// 复制 LaTeX
const copyLatex = async (e?: MouseEvent) => {
  try {
    await navigator.clipboard.writeText(latexValue.value)
    // 简单提示
    const btn = (e?.target as HTMLElement)?.closest('.tool-btn')
    if (btn) {
      const originalHTML = btn.innerHTML
      btn.innerHTML = '<span class="icon">✓</span>'
      setTimeout(() => {
        btn.innerHTML = originalHTML
      }, 1500)
    }
  } catch (error) {
    console.error('复制失败:', error)
  }
}

// 保存到历史记录
const saveToHistory = (value: string) => {
  if (history.value[historyIndex.value] === value) return

  history.value = history.value.slice(0, historyIndex.value + 1)
  history.value.push(value)
  historyIndex.value = history.value.length - 1

  if (history.value.length > 100) {
    history.value.shift()
    historyIndex.value--
  }
}

// 监听 latex prop 变化
watch(() => props.latex, (val) => {
  if (val !== latexValue.value) {
    latexValue.value = val || ''
    if (mathFieldRef.value) {
      mathFieldRef.value.value = val || ''
    }
  }
})

// 监听弹窗显示状态
watch(() => props.modelValue, (show) => {
  if (show) {
    latexValue.value = props.latex || ''
    nextTick(() => {
      if (mathFieldRef.value) {
        mathFieldRef.value.value = props.latex || ''
        mathFieldRef.value.focus()
      }
    })
  }
})

// 初始化
onMounted(() => {
  if (props.latex !== undefined) {
    latexValue.value = props.latex
    nextTick(() => {
      if (mathFieldRef.value) {
        mathFieldRef.value.value = props.latex || ''
      }
    })
  }
})

const close = () => {
  emit('update:modelValue', false)
  emit('cancel')
}

const confirm = () => {
  emit('update:latex', latexValue.value)
  emit('confirm', latexValue.value)
  emit('update:modelValue', false)
}

// 暴露方法
defineExpose({
  focus: () => mathFieldRef.value?.focus(),
  getValue: () => latexValue.value,
  setValue: (val: string) => {
    latexValue.value = val
    if (mathFieldRef.value) {
      mathFieldRef.value.value = val
    }
  }
})
</script>

<style scoped>
.formula-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: #fff;
  border-radius: 12px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e0e0e0;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: #f5f5f5;
  border-radius: 50%;
  cursor: pointer;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #e0e0e0;
}

.modal-body {
  padding: 0;
  overflow-y: auto;
  max-height: 60vh;
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #e0e0e0;
  justify-content: flex-end;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-secondary {
  background: #f5f5f5;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.btn-primary {
  background: #2196f3;
  color: #fff;
}

.btn-primary:hover {
  background: #1976d2;
}

/* MathType Style Editor Styles */
.embedded-mathtype-editor {
  background: white;
}

/* 工具栏 */
.editor-toolbar {
  background: #f5f5f5;
  padding: 8px 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ddd;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 6px;
  align-items: center;
}

.tool-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.tool-btn:hover {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

.tool-btn .icon {
  font-size: 16px;
  font-weight: bold;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: #ccc;
  margin: 0 6px;
}

/* 符号面板 */
.symbols-panel {
  border-bottom: 1px solid #ddd;
}

.category-tabs {
  display: flex;
  background: #fafafa;
  border-bottom: 1px solid #e5e5e5;
  overflow-x: auto;
}

.category-tab {
  flex-shrink: 0;
  padding: 10px 18px;
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  font-size: 13px;
  color: #666;
  transition: all 0.2s;
}

.category-tab:hover {
  background: rgba(102, 126, 234, 0.1);
  color: #333;
}

.category-tab.active {
  color: #667eea;
  border-bottom-color: #667eea;
  font-weight: 600;
  background: white;
}

.symbols-grid {
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(45px, 1fr));
  gap: 6px;
  background: white;
}

.symbol-btn {
  height: 38px;
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 15px;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.symbol-btn:hover {
  background: #667eea;
  color: white;
  border-color: #667eea;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(102, 126, 234, 0.3);
}

.symbol-btn:active {
  transform: translateY(0);
}

.symbol-btn.wide {
  grid-column: span 2;
}

/* 分数预览样式 */
.frac-preview {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  font-size: 12px;
}

.frac-preview .num {
  display: block;
}

.frac-preview .bar {
  display: block;
  border-bottom: 1px solid #666;
  font-size: 6px;
  line-height: 3px;
  margin: 1px 0;
}

.frac-preview .den {
  display: block;
}

/* 根号预览样式 */
.root-preview {
  display: flex;
  align-items: baseline;
  font-size: 14px;
}

.root-preview .radicand {
  border-top: 1px solid #666;
  padding-left: 2px;
}

/* n次根预览样式 */
.nth-root-preview {
  display: flex;
  align-items: baseline;
  font-size: 12px;
  position: relative;
}

.nth-root-preview .index {
  font-size: 10px;
  vertical-align: super;
  margin-right: 1px;
}

.nth-root-preview .radicand {
  border-top: 1px solid #666;
  padding-left: 2px;
}

/* 主编辑区域 */
.main-editor-area {
  padding: 20px;
  background: #fafafa;
}

.editor-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.editor-label > span:first-child {
  font-weight: 600;
  color: #333;
  font-size: 14px;
}

.latex-hint {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  color: #666;
  background: white;
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
}

/* MathLive 编辑器 */
.mathlive-editor {
  width: 100%;
  min-height: 80px;
  font-size: 26px;
  padding: 15px;
  background: white;
  border: 2px solid #ddd;
  border-radius: 8px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.mathlive-editor:focus {
  border-color: #667eea;
  outline: none;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

/* MathLive 内容样式 */
:deep(.mathlive-editor) {
  --color--placeholder: #999;
}

:deep(.ML__field) {
  min-height: 50px;
}

/* 响应式 */
@media (max-width: 768px) {
  .modal-content {
    width: 95%;
  }

  .symbols-grid {
    grid-template-columns: repeat(auto-fill, minmax(40px, 1fr));
  }

  .category-tabs {
    padding: 0;
  }

  .category-tab {
    padding: 8px 12px;
    font-size: 12px;
  }

  .mathlive-editor {
    font-size: 20px;
    padding: 10px;
  }
}
</style>

# Vue Math Editor 集成向导

> 本文档将帮助你在 Vue 3 项目中快速集成和使用 `@fengrui-tec/vue-math-editor` 组件

## 📋 目录

- [快速开始](#快速开始)
- [安装说明](#安装说明)
- [基础用法](#基础用法)
- [高级用法](#高级用法)
- [API 参考](#api-参考)
- [常见问题](#常见问题)
- [最佳实践](#最佳实践)

---

## 🚀 快速开始

### 5 分钟快速体验

```bash
# 1. 安装依赖
npm install @fengrui-tec/vue-math-editor

# 2. 在 Vue 组件中使用
```

```vue
<template>
  <MathEditor
    v-model="content"
    placeholder="开始输入..."
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('<p>欢迎使用数学编辑器！</p>')
</script>
```

---

## 📦 安装说明

### 支持的项目类型

- ✅ Vue 3.3+ 项目
- ✅ TypeScript 项目
- ✅ Vite 项目
- ✅ Webpack 5+ 项目
- ✅ 支持 `<script setup>` 语法

### 安装命令

```bash
# npm
npm install @fengrui-tec/vue-math-editor

# yarn
yarn add @fengrui-tec/vue-math-editor

# pnpm
pnpm add @fengrui-tec/vue-math-editor
```

### 依赖要求

```json
{
  "peerDependencies": {
    "vue": "^3.3.0"
  }
}
```

### 完整的依赖说明

| 依赖 | 版本 | 说明 |
|------|------|------|
| `vue` | ^3.3.0 | Vue 3 核心库 |
| `dompurify` | ^3.3.1 | HTML 清理，防止 XSS 攻击 |
| `mathlive` | ^0.100.0 | 数学公式编辑器 |

---

## 📖 基础用法

### 1. 全局注册（可选）

如果你想在任何地方直接使用 MathEditor 组件而不需要导入：

```typescript
// src/main.ts
import { createApp } from 'vue'
import App from './App.vue'
import VueMathEditor from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const app = createApp(App)
app.use(VueMathEditor)

// 现在可以在任何组件中直接使用 <MathEditor />
app.mount('#app')
```

### 2. 局部注册（推荐）

在需要使用的组件中单独导入：

```vue
<script setup lang="ts">
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'
</script>

<template>
  <MathEditor v-model="content" />
</template>
```

### 3. 基本配置

```vue
<template>
  <MathEditor
    v-model="content"
    placeholder="在此输入文字和公式..."
    :show-format-toolbar="true"
    :show-clear-button="true"
    :show-font-size="true"
    :show-alignment="true"
    :show-lists="true"
    :show-formula-count="true"
    :show-help="true"
    :max-history-size="50"
    @update:modelValue="handleChange"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')

const handleChange = (value: string) => {
  console.log('内容已更新:', value)
  // 发送到后端保存
}
</script>
```

---

## 🎓 高级用法

### 1. 使用模板引用控制编辑器

```vue
<template>
  <div>
    <MathEditor ref="editorRef" v-model="content" />
    <button @click="insertFormula">插入公式</button>
    <button @click="clearEditor">清空</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')
const editorRef = ref<InstanceType<typeof MathEditor> | null>(null)

const insertFormula = () => {
  editorRef.value?.insertFormula()
}

const clearEditor = () => {
  editorRef.value?.clearAll()
}
</script>
```

### 2. 自定义工具栏

```vue
<template>
  <MathEditor v-model="content">
    <!-- 自定义工具栏，不带清空按钮 -->
    <template #toolbar>
      <div class="my-toolbar">
        <button @click="insertFormula">📐 公式</button>
        <button @click="handleUndo">↩ 撤销</button>
        <button @click="handleRedo">↪ 重做</button>
      </div>
    </template>

    <!-- 自定义状态栏 -->
    <template #status-bar="{ formulaCount, lastSaved }">
      <div class="my-status">
        <span>公式: {{ formulaCount }}</span>
        <span>{{ lastSaved }}</span>
      </div>
    </template>
  </MathEditor>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')

const insertFormula = () => {
  // 自定义插入逻辑
}

const handleUndo = () => {
  // 自定义撤销逻辑
}

const handleRedo = () => {
  // 自定义重做逻辑
}
</script>

<style scoped>
.my-toolbar {
  display: flex;
  gap: 8px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 4px;
}

.my-status {
  padding: 8px 12px;
  background: #e8f5e9;
  color: #2e7d32;
  font-size: 14px;
}
</style>
```

### 3. 内容长度限制

```vue
<template>
  <div>
    <MathEditor
      v-model="content"
      :max-length="1000"
      @max-length-exceeded="handleLengthExceeded"
    />
    <p v-if="showWarning" class="warning">
      ⚠️ 内容超过限制（{{ maxLength }} 字符）
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')
const maxLength = 1000
const showWarning = ref(false)

const handleLengthExceeded = () => {
  showWarning.value = true
  setTimeout(() => { showWarning.value = false }, 3000)
}
</script>

<style scoped>
.warning {
  color: #d32f2f;
  font-weight: 500;
}
</style>
```

### 4. 加载和保存内容

```vue
<template>
  <div>
    <MathEditor
      ref="editorRef"
      v-model="content"
      @update:modelValue="saveContent"
    />
    <button @click="loadFromServer">从服务器加载</button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')
const editorRef = ref<InstanceType<typeof MathEditor> | null>(null)

// 保存到服务器
const saveContent = async (value: string) => {
  try {
    await fetch('/api/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: value })
    })
    console.log('保存成功')
  } catch (error) {
    console.error('保存失败:', error)
  }
}

// 从服务器加载
const loadFromServer = async () => {
  try {
    const response = await fetch('/api/content')
    const data = await response.json()
    editorRef.value?.setContent(data.content)
    content.value = data.content
  } catch (error) {
    console.error('加载失败:', error)
  }
}

onMounted(() => {
  // 页面加载时获取内容
  loadFromServer()
})
</script>
```

### 5. 使用公式编辑弹窗

```vue
<template>
  <div>
    <button @click="openFormulaModal">打开公式编辑器</button>

    <!-- 独立使用公式弹窗 -->
    <FormulaModal
      v-model="showModal"
      v-model:latex="formulaLatex"
      title="数学公式编辑器"
      @confirm="handleFormulaConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { FormulaModal } from '@fengrui-tec/vue-math-editor'

const showModal = ref(false)
const formulaLatex = ref('')

const openFormulaModal = () => {
  showModal.value = true
  formulaLatex.value = 'x^2 + y^2 = z^2'
}

const handleFormulaConfirm = (latex: string) => {
  console.log('公式确认:', latex)
  // 将公式插入到编辑器或其他处理
  showModal.value = false
}
</script>
```

---

## 📚 API 参考

### MathEditor Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `modelValue` | `string` | `''` | 编辑器内容 (HTML) |
| `placeholder` | `string` | `'在此输入文字和公式...'` | 占位符文本 |
| `showFormatToolbar` | `boolean` | `true` | 是否显示格式工具栏 |
| `showClearButton` | `boolean` | `true` | 是否显示清空按钮 |
| `showFontSize` | `boolean` | `true` | 是否显示字号选择 |
| `showAlignment` | `boolean` | `true` | 是否显示对齐按钮 |
| `showLists` | `boolean` | `true` | 是否显示列表按钮 |
| `showFormulaCount` | `boolean` | `true` | 是否显示公式数量 |
| `showHelp` | `boolean` | `true` | 是否显示帮助面板 |
| `maxHistorySize` | `number` | `50` | 最大历史记录数量 |
| `maxLength` | `number` | `undefined` | 内容最大长度（字符数） |
| `showImageUpload` | `boolean` | `true` | 是否显示图片上传按钮 |
| `imageUploadUrl` | `string` | `undefined` | 图片上传 API 接口地址（留空则默认回滚使用 Base64 嵌入） |
| `imageUploadFieldName` | `string` | `'file'` | 图片上传 FormData 文件字段名 |
| `imageUploadHeaders` | `Record<string, string>` | `{}` | 图片上传请求的自定义 HTTP 报头 |
| `imageMaxSize` | `number` | `10485760` | 允许的图片最大尺寸（字节，默认 10MB） |
| `acceptImageTypes` | `string` | `'image/jpeg,image/png,image/gif,image/webp'` | 允许的图片 MIME 类型范围（支持英文逗号分隔） |

### MathEditor Events

| 事件 | 参数 | 说明 |
|------|------|------|
| `update:modelValue` | `value: string` | 内容变化时触发 |
| `max-length-exceeded` | - | 内容超过最大长度时触发 |

### MathEditor 暴露的方法

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `insertFormula()` | - | `void` | 打开公式插入弹窗 |
| `clearAll()` | - | `void` | 清空所有内容（需确认） |
| `getContent()` | - | `string` | 获取当前 HTML 内容 |
| `setContent(content)` | `content: string` | `void` | 设置编辑器内容 |

### FormulaModal Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `modelValue` | `boolean` | `false` | 是否显示弹窗 |
| `latex` | `string` | `''` | LaTeX 公式 |
| `title` | `string` | `'编辑公式'` | 弹窗标题 |
| `confirmText` | `string` | `'确定'` | 确认按钮文本 |
| `cancelText` | `string` | `'取消'` | 取消按钮文本 |

### FormulaModal Events

| 事件 | 参数 | 说明 |
|------|------|------|
| `update:modelValue` | `value: boolean` | 弹窗显示状态变化 |
| `update:latex` | `value: string` | LaTeX 内容变化 |
| `confirm` | `latex: string` | 用户确认公式 |
| `cancel` | - | 用户取消操作 |

---

## ❓ 常见问题

### Q1: 组件不显示或样式错乱

**问题**: 组件导入后没有样式显示

**解决方案**: 确保导入了样式文件

```typescript
import '@fengrui-tec/vue-math-editor/style.css'
```

### Q2: 点击公式没有反应

**问题**: 点击已插入的公式无法打开编辑弹窗

**原因**: 这是已修复的问题。确保使用最新版本的组件包。

### Q3: 公式显示异常

**问题**: 公式显示为乱码或占位符

**解决方案**: 确保 mathlive 的字体资源正确加载。检查网络请求是否有 404 错误。

### Q4: TypeScript 类型错误

**问题**: 使用 TypeScript 时出现类型错误

**解决方案**:

```typescript
import type {
  MathEditorProps,
  FormulaModalProps,
  UseFormulaReturn,
  HistoryReturn
} from '@fengrui-tec/vue-math-editor'
```

### Q5: contenteditable 内容获取不到

**问题**: 无法获取编辑器内容

**解决方案**: 使用组件暴露的方法

```typescript
const content = editorRef.value?.getContent()
```

### Q6: 如何在外部触发公式插入

**解决方案**: 使用模板引用调用方法

```vue
<script setup lang="ts">
const editorRef = ref<InstanceType<typeof MathEditor> | null>(null)

const insertFormula = () => {
  editorRef.value?.insertFormula()
}
</script>

<template>
  <MathEditor ref="editorRef" v-model="content" />
  <button @click="insertFormula">插入公式</button>
</template>
```

### Q7: 如何自定义公式编辑器样式

**解决方案**: 使用 CSS 覆盖或自定义插槽

```vue
<style>
/* 自定义公式容器样式 */
:deep(.math-field-wrapper) {
  background: #f0f8ff;
  border-color: #2196f3;
}

/* 自定义 hover 效果 */
:deep(.math-field-wrapper:hover) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(33, 150, 243, 0.3);
}
</style>
```

---

## 💡 最佳实践

### 1. 内容安全

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')

const handleChange = (value: string) => {
  // ✅ 组件已经内置 DOMPurify 清理
  // 不需要额外的清理工作
  console.log('Content is safe:', value)
}
</script>
```

### 2. 性能优化

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')

// ✅ 使用防抖处理频繁更新
import { debounce } from 'lodash-es'

const debouncedSave = debounce((value: string) => {
  saveToServer(value)
}, 500)

watch(content, debouncedSave)

// ✅ 限制历史记录大小
</template>
  <MathEditor
    v-model="content"
    :max-history-size="30"
  />
</script>
```

### 3. 错误处理

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')
const error = ref<string | null>(null)

const handleChange = (value: string) => {
  try {
    // 处理内容
    processContent(value)
    error.value = null
  } catch (err) {
    error.value = err as string
    console.error('处理内容失败:', err)
  }
}

// 使用 try-catch 包裹组件操作
const getContent = () => {
  try {
    return editorRef.value?.getContent() || ''
  } catch (err) {
    console.error('获取内容失败:', err)
    return ''
  }
}
</script>
```

### 4. 响应式设计

```vue
<template>
  <div class="responsive-editor">
    <MathEditor
      v-model="content"
      :show-format-toolbar="isLargeScreen"
      :show-font-size="isLargeScreen"
      :show-alignment="isLargeScreen"
      :show-lists="isLargeScreen"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')

const isLargeScreen = computed(() => window.innerWidth > 768)
</script>

<style>
.responsive-editor {
  width: 100%;
  max-width: 100%;
}

@media (max-width: 768px) {
  .responsive-editor {
    font-size: 14px;
  }
}
</style>
```

### 5. 测试

```typescript
// 组件测试示例
import { mount } from '@vue/test-utils'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

describe('MathEditor', () => {
  it('renders editor', () => {
    const wrapper = mount(MathEditor, {
      props: { modelValue: '<p>Test</p>' }
    })
    expect(wrapper.find('.math-editor').exists()).toBe(true)
  })

  it('emits update event on content change', async () => {
    const wrapper = mount(MathEditor, {
      props: { modelValue: '' }
    })

    await wrapper.find('.math-editor').trigger('input', {
      target: '<p>New content</p>'
    })

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
```

---

## 🔧 配置选项

### 环境变量

无需特殊环境变量配置。组件开箱即用。

### 样式定制

组件提供了以下 CSS 变量可以自定义：

```scss
// 你可以覆盖这些变量
$primary-color: #2196f3;
$primary-hover: #1976d2;
$border-color: #e0e0e0;
$bg-light: #f8f9fa;
$text-dark: #333333;
```

### 覆盖样式

```vue
<style>
/* 覆盖编辑器背景色 */
.math-editor {
  background: #fafafa !important;
}

/* 自定义公式容器 */
:deep(.math-field-wrapper) {
  background: #e3f2fd !important;
  border-color: #2196f3 !important;
}

/* 自定义按钮样式 */
.toolbar-btn:hover {
  background: #2196f3 !important;
  color: white !important;
}
</style>
```

---

## 📞 获取帮助

- 📖 查看完整 README: [README.md](./README.md)
- 🐛 报告问题: [GitHub Issues](https://github.com/feng/vue-math-editor/issues)
- 📧 联系作者: feng

---

## 📝 更新日志

### v1.0.1 (2026-05-07)

- 🐛 **修复公式选择包裹功能失效的问题**（修正了 MathLive 的 `selectionIsCollapsed` 方法判定）
- 🐛 **修复在空编辑器中插入公式失效/报错的问题**
- 🐛 **修复在相邻公式位置时退格/删除键无法删除公式的问题**（完善对 `ELEMENT_NODE` 节点的检测与越界防御）
- ⚡ **优化打字体验，彻底消除光标突变与跳动**（优化 `modelValue` 深度监听条件保护）
- ⚡ **优化历史记录（撤销/重做）堆栈**（引入连续输入防抖，合并微小改动，并在组件销毁前同步刷入最终未决历史）
- 🔧 **修复图片上传 `acceptImageTypes` 空格解析问题**
- 🔧 **完善 Vite 配置**（追加对 `<math-field>` 标签的 `isCustomElement` 白名单选项以消除编译警告）

### v1.0.0 (2024-01-20)

- ✨ 初始发布
- 📝 富文本编辑功能
- 🔢 MathLive 公式编辑器集成
- 🎨 符号面板
- ↩️ 撤销/重做支持
- 🔒 XSS 防护
- 📏 内容长度限制
- 🖱️ 点击公式编辑功能
- 📦 完整的 TypeScript 支持

---

## 🎯 快速参考

### 导入方式

```typescript
// 完整导入
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

// 分别导入
import { MathEditor, FormulaModal } from '@fengrui-tec/vue-math-editor'

// 导入 Composables
import { useHistory, useFormula, useContent } from '@fengrui-tec/vue-math-editor'

// 导入类型
import type { MathEditorProps, FormulaModalProps } from '@fengrui-tec/vue-math-editor'
```

### 基本模板

```vue
<template>
  <MathEditor
    v-model="content"
    placeholder="在此输入..."
    @update:modelValue="save"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { MathEditor } from '@fengrui-tec/vue-math-editor'
import '@fengrui-tec/vue-math-editor/style.css'

const content = ref('')
const save = (value: string) => {
  console.log('Content:', value)
}
</script>
```

---

**最后更新**: 2026-05-07
**版本**: 1.0.1

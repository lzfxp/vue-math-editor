/**
 * Vue Math Editor
 * A Vue 3 component for rich text editing with math formula support
 */

import type { App } from 'vue'
import MathEditor from './components/MathEditor.vue'

// Bundle MathLive font assets into the library stylesheet so host apps don't
// rely on MathLive's runtime "./fonts" lookup, which often breaks after integration.
import 'mathlive/fonts.css'
import './styles/index.scss'

// Export component
export { default as MathEditor } from './components/MathEditor.vue'
export { default as FormulaToolbar } from './components/FormulaToolbar.vue'
export { default as FormatToolbar } from './components/FormatToolbar.vue'
export { default as FormulaModal } from './components/FormulaModal.vue'
export { default as StatusBar } from './components/StatusBar.vue'

// Export composables
export { useHistory } from './composables/useHistory'
export { useFormula } from './composables/useFormula'
export { useContent } from './composables/useContent'
export { useKeyboard } from './composables/useKeyboard'

// Export types
export * from './types'

// Default export for plugin installation
const VueMathEditor = {
  install(app: App) {
    app.component('MathEditor', MathEditor)
  }
}

export default VueMathEditor

// Version
export const version = '1.0.0'

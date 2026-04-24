/**
 * Global type augmentation for window.electronAPI
 * Makes the preload API available with full TypeScript support in renderer.
 */
import type { ElectronAPI } from './types'

declare global {
  interface Window {
    readonly electronAPI: ElectronAPI
  }
}

export {}

/**
 * Type declarations for CSS imports
 * Allows TypeScript to recognize side-effect CSS imports
 */

declare module '*.css' {
  const content: string
  export default content
}

declare module 'react-image-gallery/styles/css/image-gallery.css' {
  const content: string
  export default content
}
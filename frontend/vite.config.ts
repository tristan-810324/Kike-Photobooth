import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Security policy for the built site. One source for both the HTTP headers and the page's meta tag.
// Only the production build gets it: the dev server needs inline scripts for hot reload.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Google sign-in loads its script and its button frame from Google
  "script-src 'self' https://accounts.google.com",
  "frame-src https://accounts.google.com",
  "connect-src 'self' https://accounts.google.com",
  // Inline styles are used by React and GSAP; the fonts come from Google Fonts
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // Pictures from the booth (data and blob URLs) and the Google profile picture
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const PERMISSIONS_POLICY = 'camera=(self), microphone=(), geolocation=(), payment=()'

// Headers for hosts that read a _headers file (Netlify, Cloudflare Pages). Other hosts: set the same values.
const HEADERS_FILE = [
  '/*',
  `  Content-Security-Policy: ${CONTENT_SECURITY_POLICY}`,
  '  X-Frame-Options: DENY',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  `  Permissions-Policy: ${PERMISSIONS_POLICY}`,
  '  Cross-Origin-Opener-Policy: same-origin-allow-popups',
  '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
  '',
].join('\n')

function securityHeaders(): Plugin {
  // A meta tag cannot set frame-ancestors, so the headers file is the one that counts for that rule
  const metaPolicy = CONTENT_SECURITY_POLICY.replace("; frame-ancestors 'none'", '')
  return {
    name: 'kike-security-headers',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${metaPolicy}" />`)
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: HEADERS_FILE })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), securityHeaders()],
  server: {
    // Ipinapasa ang /api sa backend habang nagde-develop, kaya same-origin ang cookie (walang CORS).
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})

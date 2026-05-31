import { Activity, Download } from 'lucide-react'
import { useEffect, useState } from 'react'

// BeforeInstallPromptEvent is not included in the standard TypeScript DOM lib
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function Header() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    // Already running as a standalone PWA — no need to show install button
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setInstalled(true)
      return
    }

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault() // Prevent the mini-infobar on Android Chrome
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }

    function handleAppInstalled() {
      setInstalled(true)
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') {
      setInstallPrompt(null)
      setInstalled(true)
    }
  }

  return (
    <header
      className="relative border-b"
      style={{
        borderColor: 'var(--border-color)',
        backgroundColor: 'var(--bg-surface)',
        // Push content below the notch / Dynamic Island in PWA standalone mode
        paddingTop: 'env(safe-area-inset-top)',
      }}
    >
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Logo mark */}
          <div className="relative w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            <Activity size={18} className="text-white" />
          </div>

          <div>
            <h1 className="text-xl font-semibold tracking-tight gradient-text leading-none">
              Continuum
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Temporal Defect Change Detection
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Install App button — appears on Android Chrome when PWA criteria are met.
              Note: iOS Safari does not fire beforeinstallprompt; iOS users use
              Share → Add to Home Screen manually. */}
          {installPrompt && !installed && (
            <button
              onClick={handleInstall}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
              style={{
                background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                border: '1px solid rgba(99,102,241,0.4)',
              }}
            >
              <Download size={12} />
              Install App
            </button>
          )}

          {/* Status pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {installed ? 'Installed ✓' : 'AI-Powered Analysis'}
          </div>
        </div>
      </div>

      {/* Bottom gradient line */}
      <div className="absolute bottom-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, #6366F1 30%, #8B5CF6 70%, transparent)' }} />
    </header>
  )
}

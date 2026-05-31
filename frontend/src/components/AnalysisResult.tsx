import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus, ScanLine, MessageCircle, AlertCircle, ShieldCheck, Target } from 'lucide-react'
import type { AnalysisResult as AnalysisResultType } from '../types'

interface Props {
  result: AnalysisResultType | null
  isLoading: boolean
  error: string | null
  onStartChat: () => void
}

const statusConfig = {
  improved: {
    label: 'IMPROVED',
    Icon: TrendingUp,
    color: '#10B981',
    bg: 'rgba(16,185,129,0.1)',
    border: 'rgba(16,185,129,0.3)',
    description: 'The defect has shown signs of improvement between the two images.',
  },
  deteriorated: {
    label: 'DETERIORATED',
    Icon: TrendingDown,
    color: '#EF4444',
    bg: 'rgba(239,68,68,0.1)',
    border: 'rgba(239,68,68,0.3)',
    description: 'The defect has worsened and requires prompt attention.',
  },
  stable: {
    label: 'STABLE',
    Icon: Minus,
    color: '#F59E0B',
    bg: 'rgba(245,158,11,0.1)',
    border: 'rgba(245,158,11,0.3)',
    description: 'The defect remains largely unchanged between the two time points.',
  },
}

const verdictColors: Record<string, string> = {
  DETERIORATING: '#EF4444',
  IMPROVING:     '#10B981',
  STABLE:        '#F59E0B',
}


export default function AnalysisResult({ result, isLoading, error, onStartChat }: Props) {
  return (
    <div className="w-full">
      <AnimatePresence mode="wait">

        {/* ─── LOADING ─── */}
        {isLoading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="rounded-2xl p-8 text-center"
            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
          >
            <div
              className="relative w-full h-32 rounded-xl overflow-hidden mb-6"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              {[...Array(5)].map((_, i) => (
                <div key={i} className="absolute left-0 right-0 h-px"
                  style={{ top: `${(i + 1) * 20}%`, backgroundColor: 'rgba(99,102,241,0.1)' }} />
              ))}
              {[...Array(7)].map((_, i) => (
                <div key={i} className="absolute top-0 bottom-0 w-px"
                  style={{ left: `${(i + 1) * 12.5}%`, backgroundColor: 'rgba(99,102,241,0.1)' }} />
              ))}
              <motion.div
                className="absolute top-0 bottom-0 w-1"
                style={{ background: 'linear-gradient(180deg, transparent, #6366F1, transparent)' }}
                animate={{ x: ['-10px', '110%'] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              />
              <motion.div
                className="absolute top-0 bottom-0 w-20"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.05), transparent)' }}
                animate={{ x: ['-80px', '110%'] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}>
                  <ScanLine size={32} style={{ color: '#6366F1' }} />
                </motion.div>
              </div>
            </div>
            <p className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
              Running Full Analysis Pipeline
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Extracting 10 image metrics → Random Forest classification…
            </p>
            <div className="flex justify-center gap-1.5 mt-4">
              {[0, 1, 2].map(i => (
                <motion.div key={i} className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: '#6366F1' }}
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ─── ERROR ─── */}
        {error && !isLoading && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl p-8 text-center"
            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid rgba(239,68,68,0.3)' }}
          >
            <AlertCircle size={40} className="mx-auto mb-4" style={{ color: '#EF4444' }} />
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Analysis Failed</p>
            <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{error}</p>
          </motion.div>
        )}

        {/* ─── RESULT ─── */}
        {result && !isLoading && !error && (() => {
          const cfg = statusConfig[result.result]
          const Icon = cfg.Icon
          const verdictColor = verdictColors[result.continuum_verdict] ?? '#F59E0B'

          // Top worsening / improving factors for a quick summary
          const worseningFactors = Object.entries(result.factor_scores ?? {})
            .filter(([, fs]) => fs.direction === 'worsening')
            .map(([k]) => k.replace(/_/g, ' '))
          const improvingFactors = Object.entries(result.factor_scores ?? {})
            .filter(([, fs]) => fs.direction === 'improving')
            .map(([k]) => k.replace(/_/g, ' '))

          return (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="rounded-2xl overflow-hidden"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
            >
              {/* ── Status header ── */}
              <div className="p-5 flex flex-col gap-3"
                style={{ backgroundColor: cfg.bg, borderBottom: `1px solid ${cfg.border}` }}>

                {/* Top row: icon + label */}
                <div className="flex items-center gap-4">
                  <motion.div
                    className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: cfg.bg, border: `2px solid ${cfg.border}` }}
                    initial={{ scale: 0, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                  >
                    <Icon size={30} style={{ color: cfg.color }} />
                  </motion.div>

                  <div className="flex-1 min-w-0">
                    <motion.h2 className="text-2xl font-bold tracking-wider leading-tight" style={{ color: cfg.color }}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                      {cfg.label}
                    </motion.h2>
                    <motion.p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                      {cfg.description}
                    </motion.p>
                  </div>

                  {/* Deterioration index badge — right-aligned, compact */}
                  <motion.div
                    className="text-center flex-shrink-0"
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35 }}
                  >
                    <div className="text-2xl font-bold font-mono" style={{ color: verdictColor }}>
                      {result.deterioration_index > 0 ? '+' : ''}{result.deterioration_index}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>index</div>
                  </motion.div>
                </div>
              </div>

              <div className="p-6 flex flex-col gap-5">
                {/* ── RF Confidence bar ── */}
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span style={{ color: 'var(--text-muted)' }}>RF Model Confidence</span>
                    <span style={{ color: cfg.color }}>{(result.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-color)' }}>
                    <motion.div className="h-full rounded-full" style={{ backgroundColor: cfg.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${result.confidence * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }} />
                  </div>
                </div>

                {/* ── Key stats row ── */}
                <motion.div
                  className="grid grid-cols-3 gap-3"
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
                >
                  {/* Continuum verdict */}
                  <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <Target size={14} className="mx-auto mb-1" style={{ color: verdictColor }} />
                    <div className="text-xs font-semibold" style={{ color: verdictColor }}>
                      {result.continuum_verdict}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>algorithmic</div>
                  </div>

                  {/* Alignment confidence */}
                  <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <ShieldCheck size={14} className="mx-auto mb-1" style={{ color: 'var(--accent-primary)' }} />
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {(result.align_confidence * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>alignment</div>
                  </div>

                  {/* Analysis confidence */}
                  <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="text-xs font-semibold mb-1"
                      style={{ color: result.analysis_confidence === 'HIGH' ? '#10B981' : result.analysis_confidence === 'LOW' ? '#EF4444' : '#F59E0B' }}>
                      {result.analysis_confidence}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>confidence</div>
                  </div>
                </motion.div>

                {/* ── Top factors ── */}
                {(worseningFactors.length > 0 || improvingFactors.length > 0) && (
                  <motion.div
                    className="rounded-xl p-4 flex flex-col gap-2"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                  >
                    <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                      KEY SIGNALS
                    </p>
                    {worseningFactors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        <span className="text-xs font-medium" style={{ color: '#EF4444' }}>▲</span>
                        {worseningFactors.map(f => (
                          <span key={f} className="text-xs px-2 py-0.5 rounded-full capitalize"
                            style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                    {improvingFactors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        <span className="text-xs font-medium" style={{ color: '#10B981' }}>▼</span>
                        {improvingFactors.map(f => (
                          <span key={f} className="text-xs px-2 py-0.5 rounded-full capitalize"
                            style={{ backgroundColor: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)' }}>
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* ── Key findings preview (first 2) ── */}
                {result.findings && result.findings.length > 0 && (
                  <motion.div
                    className="rounded-xl p-4 flex flex-col gap-2"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
                  >
                    <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                      FINDINGS PREVIEW
                    </p>
                    {result.findings.slice(0, 3).map((f, i) => {
                      const isWorse = f.startsWith('▲') || f.startsWith('⚠')
                      const isGood  = f.startsWith('▼') || f.startsWith('✓')
                      const color   = isWorse ? '#EF4444' : isGood ? '#10B981' : 'var(--text-muted)'
                      return (
                        <p key={i} className="text-xs leading-snug" style={{ color }}>
                          {f}
                        </p>
                      )
                    })}
                    {result.findings.length > 3 && (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        +{result.findings.length - 3} more findings in AI consultation…
                      </p>
                    )}
                  </motion.div>
                )}

                {/* ── CTA button ── */}
                <motion.button
                  onClick={onStartChat}
                  className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
                  whileHover={{ opacity: 0.9, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <MessageCircle size={16} />
                  Begin AI Consultation
                </motion.button>
              </div>
            </motion.div>
          )
        })()}

      </AnimatePresence>
    </div>
  )
}

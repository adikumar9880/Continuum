import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ScanLine, ArrowLeft } from 'lucide-react'
import Header from '../components/Header'
import StepIndicator from '../components/StepIndicator'
import ImageUpload from '../components/ImageUpload'
import CategorySelector from '../components/CategorySelector'
import AnalysisResult from '../components/AnalysisResult'
import ChatInterface from '../components/ChatInterface'
import { analyzeImages } from '../api/client'
import type { AppStep, AnalysisResult as AnalysisResultType, ChatContext } from '../types'

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
}

export default function Home() {
  const [step, setStep] = useState<AppStep>('upload')
  const [beforeImage, setBeforeImage] = useState<File | null>(null)
  const [afterImage, setAfterImage] = useState<File | null>(null)
  const [category, setCategory] = useState<string>('crack')
  const [analysisResult, setAnalysisResult] = useState<AnalysisResultType | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [sessionId] = useState(() => crypto.randomUUID())

  const canAnalyze = beforeImage !== null && afterImage !== null && category.trim() !== ''

  async function handleAnalyze() {
    if (!canAnalyze) return
    setAnalysisError(null)
    setAnalysisResult(null)
    setIsAnalyzing(true)
    setStep('analyze')

    try {
      const result = await analyzeImages(beforeImage!, afterImage!, category)
      setAnalysisResult(result)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed. Please ensure the backend is running.'
      setAnalysisError(message)
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleStartChat() {
    setStep('chat')
  }

  function handleReset() {
    setStep('upload')
    setBeforeImage(null)
    setAfterImage(null)
    setCategory('crack')
    setAnalysisResult(null)
    setAnalysisError(null)
    setIsAnalyzing(false)
  }

  const chatContext: ChatContext | null = analysisResult
    ? {
        ...analysisResult,
        session_id: sessionId,
      }
    : null

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-base)' }}>
      <Header />

      <main
        className="flex-1 max-w-6xl w-full mx-auto px-4 pb-12"
        style={{ paddingBottom: 'max(3rem, env(safe-area-inset-bottom))' }}
      >
        <StepIndicator currentStep={step} />

        <AnimatePresence mode="wait">
          {/* ─── STEP: UPLOAD ─── */}
          {step === 'upload' && (
            <motion.div
              key="upload"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-6"
            >
              {/* Section title */}
              <div className="text-center mb-2">
                <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Upload Your Images
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Provide before and after images to detect temporal changes in the defect
                </p>
              </div>

              {/* Image upload grid */}
              <div
                className="rounded-2xl p-6"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ImageUpload label="Before" file={beforeImage} onChange={setBeforeImage} />
                  <ImageUpload label="After" file={afterImage} onChange={setAfterImage} />
                </div>
              </div>

              {/* Category selector */}
              <div
                className="rounded-2xl p-6"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
              >
                <CategorySelector value={category} onChange={setCategory} />
              </div>

              {/* Analyze button */}
              <motion.button
                onClick={handleAnalyze}
                disabled={!canAnalyze}
                className="w-full py-4 rounded-xl font-semibold text-base flex items-center justify-center gap-2 text-white"
                style={{
                  background: canAnalyze
                    ? 'linear-gradient(135deg, #6366F1, #8B5CF6)'
                    : 'var(--border-color)',
                  cursor: canAnalyze ? 'pointer' : 'not-allowed',
                  transition: 'background 0.3s',
                }}
                whileHover={canAnalyze ? { opacity: 0.9 } : {}}
                whileTap={canAnalyze ? { scale: 0.99 } : {}}
              >
                <ScanLine size={18} />
                Analyze Changes
              </motion.button>

              {!canAnalyze && (
                <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  Upload both images and select a category to continue
                </p>
              )}
            </motion.div>
          )}

          {/* ─── STEP: ANALYZE ─── */}
          {step === 'analyze' && (
            <motion.div
              key="analyze"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-6"
            >
              <div className="text-center mb-2">
                <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Analysis Results
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Category: <span style={{ color: 'var(--accent-primary)' }}>{category}</span>
                </p>
              </div>

              <AnalysisResult
                result={analysisResult}
                isLoading={isAnalyzing}
                error={analysisError}
                onStartChat={handleStartChat}
              />

              <button
                onClick={handleReset}
                className="mx-auto flex items-center gap-2 text-sm"
                style={{ color: 'var(--text-muted)' }}
              >
                <ArrowLeft size={14} />
                Start over
              </button>
            </motion.div>
          )}

          {/* ─── STEP: CHAT ─── */}
          {step === 'chat' && chatContext && (
            <motion.div
              key="chat"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-6"
            >
              <div className="text-center mb-2">
                <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  AI Consultation
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Chat with Continuum AI for detailed analysis and recommendations
                </p>
              </div>

              <ChatInterface context={chatContext} />

              <button
                onClick={handleReset}
                className="mx-auto flex items-center gap-2 text-sm"
                style={{ color: 'var(--text-muted)' }}
              >
                <ArrowLeft size={14} />
                Start new analysis
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

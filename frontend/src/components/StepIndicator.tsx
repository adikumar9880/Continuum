import { Upload, ScanLine, MessageCircle, Check } from 'lucide-react'
import { motion } from 'framer-motion'
import type { AppStep } from '../types'

interface Props {
  currentStep: AppStep
}

const steps: { id: AppStep; label: string; icon: React.ElementType }[] = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'analyze', label: 'Analyze', icon: ScanLine },
  { id: 'chat', label: 'Consult', icon: MessageCircle },
]

const stepOrder: AppStep[] = ['upload', 'analyze', 'chat']

export default function StepIndicator({ currentStep }: Props) {
  const currentIdx = stepOrder.indexOf(currentStep)

  return (
    <div className="flex items-center justify-center gap-0 py-6">
      {steps.map((step, idx) => {
        const isCompleted = idx < currentIdx
        const isActive = idx === currentIdx
        const Icon = step.icon

        return (
          <div key={step.id} className="flex items-center">
            {/* Step circle */}
            <div className="flex flex-col items-center gap-2">
              <motion.div
                className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors relative"
                animate={{
                  borderColor: isCompleted ? '#10B981' : isActive ? '#6366F1' : '#1E1E2E',
                  backgroundColor: isCompleted ? '#10B98120' : isActive ? '#6366F120' : 'transparent',
                }}
                transition={{ duration: 0.3 }}
              >
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <Check size={16} color="#10B981" />
                  </motion.div>
                ) : (
                  <Icon size={16} color={isActive ? '#6366F1' : '#64748B'} />
                )}

                {isActive && (
                  <motion.div
                    className="absolute inset-0 rounded-full border-2 border-indigo-500"
                    animate={{ scale: [1, 1.3, 1], opacity: [1, 0, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
              </motion.div>

              <span
                className="text-xs font-medium"
                style={{ color: isActive ? 'var(--text-primary)' : isCompleted ? '#10B981' : 'var(--text-muted)' }}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {idx < steps.length - 1 && (
              <div className="w-20 h-px mx-2 mb-5 relative overflow-hidden" style={{ backgroundColor: 'var(--border-color)' }}>
                <motion.div
                  className="absolute top-0 left-0 h-full"
                  style={{ background: 'linear-gradient(90deg, #6366F1, #8B5CF6)' }}
                  initial={{ width: '0%' }}
                  animate={{ width: isCompleted ? '100%' : '0%' }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Tag, ChevronDown, Pencil, ArrowLeft } from 'lucide-react'

const DEFAULT_CATEGORIES = ['crack', 'rot', 'skin lesion', 'corrosion']

interface Props {
  value: string
  onChange: (value: string) => void
}

export default function CategorySelector({ value, onChange }: Props) {
  const [isCustom, setIsCustom] = useState(false)
  const [customValue, setCustomValue] = useState('')

  function handleSelectChange(e: React.ChangeEvent<HTMLSelectElement>) {
    if (e.target.value === '__custom__') {
      setIsCustom(true)
      onChange(customValue || '')
    } else {
      onChange(e.target.value)
    }
  }

  function handleCustomChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCustomValue(e.target.value)
    onChange(e.target.value)
  }

  function handleBackToSelect() {
    setIsCustom(false)
    const defaultVal = DEFAULT_CATEGORIES[0]
    onChange(defaultVal)
    setCustomValue('')
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        <Tag size={14} style={{ color: 'var(--accent-primary)' }} />
        Defect Category
      </label>

      <AnimatePresence mode="wait">
        {!isCustom ? (
          <motion.div
            key="select"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="relative"
          >
            <select
              value={DEFAULT_CATEGORIES.includes(value) ? value : '__custom__'}
              onChange={handleSelectChange}
              className="w-full px-4 py-3 rounded-xl text-sm font-medium appearance-none cursor-pointer pr-10"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-color)' }}
            >
              {DEFAULT_CATEGORIES.map(cat => (
                <option key={cat} value={cat} style={{ backgroundColor: '#111118' }}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
              <option value="__custom__" style={{ backgroundColor: '#111118' }}>
                Custom...
              </option>
            </select>
            <ChevronDown
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="custom"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex gap-2"
          >
            <button
              onClick={handleBackToSelect}
              className="p-3 rounded-xl transition-colors"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}
            >
              <ArrowLeft size={16} />
            </button>

            <div className="relative flex-1">
              <Pencil
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--accent-primary)' }}
              />
              <input
                type="text"
                value={customValue}
                onChange={handleCustomChange}
                placeholder="Enter custom defect type..."
                autoFocus
                className="w-full pl-9 pr-4 py-3 rounded-xl text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--accent-primary)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Current value display */}
      {value && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Analyzing as: <span style={{ color: 'var(--accent-primary)' }}>{value}</span>
        </p>
      )}
    </div>
  )
}

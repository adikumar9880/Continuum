import { useCallback, useEffect, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, ImageIcon, Camera } from 'lucide-react'

interface Props {
  label: 'Before' | 'After'
  file: File | null
  onChange: (file: File | null) => void
}

export default function ImageUpload({ label, file, onChange }: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  // Detect touch device once at mount — (pointer: coarse) is true on phones/tablets
  const [mobile] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) onChange(acceptedFiles[0])
    },
    [onChange]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif'] },
    maxFiles: 1,
    onDrop,
  })

  function handleCameraCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) onChange(f)
    // Reset so the user can re-take the same image (critical on iOS)
    e.target.value = ''
  }

  const isAfter = label === 'After'
  const accentColor = isAfter ? '#6366F1' : '#F59E0B'
  const labelBg = isAfter ? 'rgba(99,102,241,0.15)' : 'rgba(245,158,11,0.15)'
  const labelBorder = isAfter ? 'rgba(99,102,241,0.4)' : 'rgba(245,158,11,0.4)'

  return (
    <div className="flex flex-col gap-2">
      {/* Label badge */}
      <div className="flex items-center gap-2">
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-md tracking-wider"
          style={{ backgroundColor: labelBg, border: `1px solid ${labelBorder}`, color: accentColor }}
        >
          {label.toUpperCase()}
        </span>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>image</span>
      </div>

      {/* Hidden camera input — capture="environment" routes directly to rear camera on mobile */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleCameraCapture}
        aria-label={`Take ${label} photo with camera`}
      />

      {/* "Take Photo" button — only shown on touch devices when no image loaded yet */}
      {mobile && !file && (
        <motion.button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
          style={{
            background: `linear-gradient(135deg, ${accentColor}DD, ${accentColor}99)`,
            color: '#fff',
            border: `1px solid ${accentColor}55`,
          }}
          whileTap={{ scale: 0.97 }}
        >
          <Camera size={16} />
          Take Photo ({label})
        </motion.button>
      )}

      {/* Drop zone — plain div holds dropzone props, motion.div handles animation */}
      <div {...getRootProps()} style={{ position: 'relative' }}>
        <motion.div
          className="relative rounded-xl cursor-pointer overflow-hidden"
          style={{
            minHeight: '240px',
            border: `2px dashed`,
            borderColor: isDragActive ? accentColor : 'var(--border-color)',
            backgroundColor: isDragActive ? `${accentColor}08` : 'var(--bg-surface)',
            transition: 'border-color 0.2s, background-color 0.2s',
          }}
          whileHover={{ scale: 1.005 }}
        >
          <input {...getInputProps()} />

          <AnimatePresence mode="wait">
            {previewUrl ? (
              <motion.div
                key="preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative w-full h-full group"
              >
                <img
                  src={previewUrl}
                  alt={`${label} image`}
                  className="w-full h-full object-cover"
                  style={{ minHeight: '240px' }}
                />
                {/* Hover/tap overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); onChange(null) }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
                    style={{ backgroundColor: 'rgba(239,68,68,0.9)' }}
                  >
                    <X size={14} />
                    Remove
                  </button>
                  <span className="text-sm text-white/70">or drop a new one</span>
                </div>

                {/* Filename badge */}
                <div
                  className="absolute bottom-2 left-2 right-2 text-xs px-2 py-1 rounded-md truncate"
                  style={{ backgroundColor: 'rgba(0,0,0,0.7)', color: 'rgba(255,255,255,0.8)' }}
                >
                  <ImageIcon size={10} className="inline mr-1" />
                  {file?.name}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
              >
                <motion.div
                  className="w-14 h-14 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${accentColor}15`, border: `1px solid ${accentColor}30` }}
                  animate={isDragActive ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 0.5, repeat: isDragActive ? Infinity : 0 }}
                >
                  <Upload size={24} style={{ color: accentColor }} />
                </motion.div>

                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {isDragActive
                      ? 'Drop it here!'
                      : mobile
                        ? 'Choose from gallery or tap above to use camera'
                        : 'Drop image or click to browse'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    PNG, JPG, WEBP up to any size
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  )
}

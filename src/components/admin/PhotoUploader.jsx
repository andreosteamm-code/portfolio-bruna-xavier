import { useState, useRef } from 'react'
import { uploadOptimizedPhoto } from '../../services/adminService'

const WATERMARK_MODES = [
  {
    id: 'corner',
    label: 'Canto discreto',
    hint: 'Inferior direito (padrão)',
  },
  {
    id: 'diagonal',
    label: 'Diagonal suave',
    hint: 'Repetida bem sutil no centro',
  },
]

export default function PhotoUploader({ category, existingCount, onUploadComplete }) {
  const inputRef = useRef(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [watermarkMode, setWatermarkMode] = useState('corner')
  const [uploads, setUploads] = useState([])
  const [isUploading, setIsUploading] = useState(false)

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (files.length === 0 || !category) return

    const selectedMode = watermarkMode
    const batchItems = files.map((file, idx) => ({
      localId: `${Date.now()}-${idx}-${file.name}`,
      file,
      name: file.name,
      progress: 0,
      stage: 'Na fila...',
      status: 'pending',
      error: null,
    }))

    setUploads((prev) => [...batchItems, ...prev])
    setIsUploading(true)

    let currentOrder = existingCount
    let anySuccess = false

    for (let i = 0; i < batchItems.length; i++) {
      const item = batchItems[i]

      setUploads((prev) =>
        prev.map((u) =>
          u.localId === item.localId
            ? { ...u, status: 'uploading', progress: 5, stage: 'Validando arquivo...' }
            : u
        )
      )

      try {
        currentOrder += 1
        const isFirstPhotoInCategory = existingCount === 0 && i === 0

        await uploadOptimizedPhoto({
          file: item.file,
          category,
          displayOrder: currentOrder,
          isCover: isFirstPhotoInCategory,
          watermarkMode: selectedMode,
          onProgress: (progress, stage) => {
            setUploads((prev) =>
              prev.map((u) =>
                u.localId === item.localId ? { ...u, progress, stage } : u
              )
            )
          },
        })

        anySuccess = true
        setUploads((prev) =>
          prev.map((u) =>
            u.localId === item.localId
              ? { ...u, status: 'done', progress: 100, stage: 'Enviado em WebP' }
              : u
          )
        )
      } catch (err) {
        setUploads((prev) =>
          prev.map((u) =>
            u.localId === item.localId
              ? {
                  ...u,
                  status: 'error',
                  progress: 0,
                  stage: 'Erro no envio',
                  error: err?.message || 'Falha ao enviar arquivo.',
                }
              : u
          )
        )
      }
    }

    setIsUploading(false)
    if (anySuccess) {
      await onUploadComplete?.()
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  const clearFinished = () => {
    setUploads((prev) => prev.filter((u) => u.status === 'uploading' || u.status === 'pending'))
  }

  return (
    <section className="space-y-4">
      <div className="bg-[#FDFBF7] border border-[#3D2E27]/12 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27]">
            Marca d’água permanente (BRUNA XAVIER)
          </p>
          <p className="mt-0.5 text-[11px] text-[#7D675B]">
            Gravada nos pixels da foto principal (1600px · WebP · opacidade 22%)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 shrink-0">
          {WATERMARK_MODES.map((mode) => {
            const active = watermarkMode === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                disabled={isUploading}
                onClick={() => setWatermarkMode(mode.id)}
                title={mode.hint}
                className={`cursor-pointer px-3.5 py-2 border text-left transition-colors disabled:opacity-60 ${
                  active
                    ? 'border-[#3D2E27] bg-[#3D2E27] text-[#FDFBF7]'
                    : 'border-[#3D2E27]/20 bg-[#FAF5EE] text-[#5A463B] hover:border-[#3D2E27]/50 hover:text-[#3D2E27]'
                }`}
              >
                <span className="block font-sans text-[10px] tracking-[0.16em] uppercase leading-tight">
                  {mode.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
        }}
        className={`cursor-pointer border border-dashed transition-all px-5 py-8 sm:px-6 sm:py-9 text-center ${
          isDragOver
            ? 'border-[#B87B5E] bg-[#F4CBB2]/20'
            : 'border-[#3D2E27]/25 bg-[#FDFBF7]/80 hover:border-[#3D2E27]/55 hover:bg-[#FDFBF7]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />

        <p className="font-serif italic text-2xl text-[#3D2E27]">
          Arraste ou toque para enviar para {category?.name}
        </p>
        <p className="mt-2 font-sans text-[11px] tracking-[0.16em] uppercase text-[#5A463B]">
          Selecione uma ou várias imagens do computador ou celular
        </p>
        <p className="mt-2 font-sans text-xs text-[#7D675B]">
          WebP automático: foto principal 1600px com marca d’água + miniatura nítida 800px
        </p>
      </div>

      {uploads.length > 0 && (
        <div className="bg-[#FDFBF7] border border-[#3D2E27]/12 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#5A463B]">
              Fila de Upload ({uploads.length})
            </span>
            {!isUploading && (
              <button
                type="button"
                onClick={clearFinished}
                className="cursor-pointer font-sans text-[10px] tracking-[0.2em] uppercase text-[#7D675B] hover:text-[#3D2E27]"
              >
                Limpar lista
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {uploads.map((item) => (
              <div
                key={item.localId}
                className="border border-[#3D2E27]/10 bg-[#FAF5EE]/60 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-[#3D2E27]">{item.name}</span>
                  <span
                    className={`shrink-0 text-[10px] uppercase tracking-[0.15em] ${
                      item.status === 'error'
                        ? 'text-[#9E3B2B]'
                        : item.status === 'done'
                          ? 'text-[#4B6B4F]'
                          : 'text-[#5A463B]'
                    }`}
                  >
                    {item.status === 'uploading' ? `${item.progress}%` : item.stage}
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full bg-[#EFE4D6] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.status === 'error'
                        ? 'bg-[#9E3B2B]'
                        : item.status === 'done'
                          ? 'bg-[#6A8A6E]'
                          : 'bg-[#B87B5E]'
                    }`}
                    style={{ width: `${item.status === 'error' ? 100 : item.progress}%` }}
                  />
                </div>

                {item.error && (
                  <p className="mt-1.5 text-[11px] text-[#9E3B2B]">{item.error}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
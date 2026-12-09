import { useState, useMemo } from 'react'

function StarIcon({ filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5 shrink-0"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.7}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
      />
    </svg>
  )
}

function EyeIcon({ active = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
      />
      <circle
        cx="12"
        cy="12"
        r="3"
        fill={active ? 'currentColor' : 'none'}
      />
    </svg>
  )
}

export default function PhotoGrid({
  photos,
  onReorder,
  onSetCover,
  onToggleHomeShowcase,
  onUpdateTitle,
  onDelete,
  busyPhotoId,
}) {
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')

  const { showcaseCount, coverCount } = useMemo(() => {
    if (!photos || photos.length === 0) {
      return { showcaseCount: 0, coverCount: 0 }
    }
    const covers = photos.filter((p) => Boolean(p.is_cover)).length
    const showcase = photos.filter(
      (p) => Boolean(p.is_cover || p.show_on_home)
    ).length
    return { showcaseCount: showcase, coverCount: covers }
  }, [photos])

  const handleDropOnCard = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null)
      setDragOverId(null)
      return
    }

    const fromIndex = photos.findIndex((p) => p.id === draggedId)
    const toIndex = photos.findIndex((p) => p.id === targetId)
    if (fromIndex === -1 || toIndex === -1) return

    const reordered = [...photos]
    const [moved] = reordered.splice(fromIndex, 1)
    reordered.splice(toIndex, 0, moved)

    setDraggedId(null)
    setDragOverId(null)
    onReorder(reordered)
  }

  const handleStepMove = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= photos.length) return

    const reordered = [...photos]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)
    onReorder(reordered)
  }

  const startEditing = (photo) => {
    setEditingId(photo.id)
    setEditingValue(photo.title || '')
  }

  const commitTitle = async (photo) => {
    setEditingId(null)
    if (editingValue.trim() !== (photo.title || '').trim()) {
      await onUpdateTitle(photo.id, editingValue)
    }
  }

  if (!photos || photos.length === 0) {
    return (
      <div className="border border-[#E8E6E1] bg-[#FFFFFF] px-6 py-14 text-center">
        <p className="font-serif italic text-2xl text-[#181715]">
          Nenhuma foto enviada nesta categoria ainda
        </p>
        <p className="mt-2 font-sans text-xs text-[#5C5954]">
          Envie as primeiras fotografias acima para exibi-las na vitrine da Home e na galeria desta categoria.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Barra de status da vitrine + instruções */}
      <div className="flex flex-col gap-2.5 border border-[#E8E6E1] bg-[#FFFFFF] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#181715]">
          <span className="font-medium">
            Vitrine da Home: {showcaseCount}/4 selecionadas
          </span>
          <span className="text-[#5C5954]">
            ({coverCount} {coverCount === 1 ? 'capa' : 'capas'})
          </span>
          {showcaseCount < 4 && (
            <span className="text-[11px] text-[#5C5954]">
              — espaços livres são preenchidos automaticamente pelas próximas fotos
            </span>
          )}
        </div>

        <span className="shrink-0 font-sans text-[10px] uppercase tracking-[0.2em] text-[#5C5954]">
          {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
        </span>
      </div>

      <p className="text-[11px] text-[#5C5954]">
        Arraste os cards ou use as setas para reordenar as fotos desta categoria.
      </p>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {photos.map((photo, index) => {
          const isBusy = busyPhotoId === photo.id
          const isDragOver = dragOverId === photo.id && draggedId !== photo.id
          const isCover = Boolean(photo.is_cover)
          const isOnHome = Boolean(photo.is_cover || photo.show_on_home)

          return (
            <article
              key={photo.id}
              draggable
              onDragStart={(e) => {
                setDraggedId(photo.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                e.preventDefault()
                if (dragOverId !== photo.id) setDragOverId(photo.id)
              }}
              onDragLeave={() => {
                if (dragOverId === photo.id) setDragOverId(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                handleDropOnCard(photo.id)
              }}
              onDragEnd={() => {
                setDraggedId(null)
                setDragOverId(null)
              }}
              className={`group flex flex-col border bg-[#FFFFFF] transition-all ${
                isDragOver
                  ? 'scale-[1.01] border-[#181715] ring-2 ring-[#181715]/20'
                  : 'border-[#E8E6E1] hover:border-[#181715]/35'
              } ${draggedId === photo.id ? 'opacity-45' : 'opacity-100'}`}
            >
              {/* Miniatura 3:4 */}
              <div className="relative aspect-[3/4] cursor-grab overflow-hidden bg-[#EFECE7] active:cursor-grabbing">
                <img
                  src={photo.thumb_url || photo.url}
                  alt={photo.title || 'Foto do portfólio'}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />

                <span className="absolute left-2 top-2 bg-[#FFFFFF]/92 px-2 py-0.5 font-sans text-[10px] tracking-[0.16em] text-[#181715] backdrop-blur-sm">
                  {String(index + 1).padStart(2, '0')}
                </span>

                {isCover ? (
                  <span className="absolute right-2 top-2 bg-[#181715] px-2 py-0.5 font-sans text-[9px] font-medium uppercase tracking-[0.14em] text-[#FAF9F7]">
                    CAPA • 1ª NA HOME
                  </span>
                ) : isOnHome ? (
                  <span className="absolute right-2 top-2 border border-[#181715]/20 bg-[#FFFFFF]/95 px-2 py-0.5 font-sans text-[9px] font-medium uppercase tracking-[0.14em] text-[#181715]">
                    NA HOME
                  </span>
                ) : null}

                {/* Controles de ordem */}
                <div className="absolute bottom-2 right-2 flex gap-1 opacity-100 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    disabled={index === 0 || isBusy}
                    onClick={() => handleStepMove(index, -1)}
                    title="Mover para esquerda"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center bg-[#FFFFFF]/92 text-xs text-[#181715] transition-colors hover:bg-[#181715] hover:text-[#FAF9F7] disabled:opacity-35 sm:h-7 sm:w-7"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={index === photos.length - 1 || isBusy}
                    onClick={() => handleStepMove(index, 1)}
                    title="Mover para direita"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center bg-[#FFFFFF]/92 text-xs text-[#181715] transition-colors hover:bg-[#181715] hover:text-[#FAF9F7] disabled:opacity-35 sm:h-7 sm:w-7"
                  >
                    →
                  </button>
                </div>
              </div>

              {/* Legenda + Ações */}
              <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                {editingId === photo.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={() => commitTitle(photo)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTitle(photo)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    className="w-full border border-[#181715]/30 bg-[#FAF9F7] px-2 py-1 text-xs text-[#181715] focus:border-[#181715] focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => startEditing(photo)}
                    title="Clique para editar a legenda"
                    className="cursor-text truncate text-left font-serif text-base italic text-[#181715] transition-colors hover:text-[#4A4742]"
                  >
                    {photo.title || 'Sem legenda'}
                  </button>
                )}

                <div className="space-y-2 border-t border-[#E8E6E1] pt-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isCover || isBusy}
                      onClick={() => onSetCover(photo)}
                      title={
                        isCover
                          ? 'Esta foto já é a capa (1ª na vitrine da Home)'
                          : 'Definir como capa e 1ª foto na Home'
                      }
                      className={`inline-flex items-center justify-center gap-1 border px-2 py-1.5 font-sans text-[10px] uppercase tracking-[0.12em] transition-colors ${
                        isCover
                          ? 'cursor-default border-[#181715] bg-[#181715] text-[#FAF9F7]'
                          : 'cursor-pointer border-[#E8E6E1] bg-[#FAF9F7] text-[#4A4742] hover:border-[#181715] hover:text-[#181715] disabled:opacity-45'
                      }`}
                    >
                      <StarIcon filled={isCover} />
                      <span>Capa</span>
                    </button>

                    <button
                      type="button"
                      disabled={isCover || isBusy}
                      onClick={() => onToggleHomeShowcase?.(photo, !isOnHome)}
                      title={
                        isCover
                          ? 'A foto de capa sempre aparece em 1º lugar na vitrine da Home'
                          : isOnHome
                            ? 'Remover da vitrine de 4 fotos da Home'
                            : 'Exibir na vitrine de 4 fotos da Home'
                      }
                      className={`inline-flex items-center justify-center gap-1 border px-2 py-1.5 font-sans text-[10px] uppercase tracking-[0.12em] transition-colors ${
                        isCover
                          ? 'cursor-not-allowed border-[#E8E6E1] bg-[#EFECE7] text-[#5C5954] opacity-75'
                          : isOnHome
                            ? 'cursor-pointer border-[#181715] bg-[#FAF9F7] font-medium text-[#181715] hover:bg-[#181715] hover:text-[#FAF9F7] disabled:opacity-45'
                            : 'cursor-pointer border-[#E8E6E1] bg-[#FFFFFF] text-[#4A4742] hover:border-[#181715] hover:text-[#181715] disabled:opacity-45'
                      }`}
                    >
                      <EyeIcon active={isOnHome} />
                      <span>Vitrine</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[10px] text-[#5C5954]">
                      {isCover
                        ? 'Fixa em 1º na Home'
                        : isOnHome
                          ? 'Ativa na vitrine'
                          : 'Apenas na categoria'}
                    </span>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDelete(photo)}
                      className="cursor-pointer font-sans text-[10px] uppercase tracking-[0.14em] text-[#9E3B2B]/80 transition-colors hover:text-[#9E3B2B] disabled:opacity-40"
                    >
                      {isBusy ? '...' : 'Excluir'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
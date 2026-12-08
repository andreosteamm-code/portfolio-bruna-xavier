import { useState } from 'react'

export default function PhotoGrid({
  photos,
  onReorder,
  onSetCover,
  onUpdateTitle,
  onDelete,
  busyPhotoId,
}) {
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')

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
      <div className="border border-[#3D2E27]/12 bg-[#FDFBF7]/75 px-6 py-14 text-center">
        <p className="font-serif italic text-2xl text-[#3D2E27]">
          Nenhuma foto enviada nesta categoria ainda
        </p>
        <p className="mt-2 font-sans text-xs text-[#5A463B]">
          Enquanto estiver vazia, o livro 3D exibirá os placeholders elegantes como fallback.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A463B]">
        <span>Arraste os cards ou use as setas para reordenar as páginas</span>
        <span className="shrink-0 uppercase tracking-[0.2em]">
          {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {photos.map((photo, index) => {
          const isBusy = busyPhotoId === photo.id
          const isDragOver = dragOverId === photo.id && draggedId !== photo.id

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
              className={`group bg-[#FDFBF7] border transition-all flex flex-col ${
                isDragOver
                  ? 'border-[#B87B5E] ring-2 ring-[#B87B5E]/40 scale-[1.01]'
                  : 'border-[#3D2E27]/12 hover:border-[#3D2E27]/35'
              } ${draggedId === photo.id ? 'opacity-45' : 'opacity-100'}`}
            >
              {/* Miniatura 3:4 */}
              <div className="relative aspect-[3/4] bg-[#EFE4D6] overflow-hidden cursor-grab active:cursor-grabbing">
                <img
                  src={photo.thumb_url || photo.url}
                  alt={photo.title || 'Foto do portfólio'}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />

                <span className="absolute top-2.5 left-2.5 bg-[#FDFBF7]/90 backdrop-blur-sm px-2 py-0.5 font-sans text-[10px] tracking-[0.18em] text-[#3D2E27]">
                  {String(index + 1).padStart(2, '0')}
                </span>

                {photo.is_cover && (
                  <span className="absolute top-2.5 right-2.5 bg-[#3D2E27] text-[#FDFBF7] px-2 py-0.5 font-sans text-[9px] tracking-[0.2em] uppercase">
                    Capa
                  </span>
                )}

                {/* Controles de ordem: sempre visíveis no celular e no hover no desktop */}
                <div className="absolute bottom-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    disabled={index === 0 || isBusy}
                    onClick={() => handleStepMove(index, -1)}
                    title="Mover para esquerda"
                    className="cursor-pointer w-8 h-8 sm:w-7 sm:h-7 bg-[#FDFBF7]/92 text-[#3D2E27] hover:bg-[#3D2E27] hover:text-[#FDFBF7] disabled:opacity-35 text-xs flex items-center justify-center transition-colors"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={index === photos.length - 1 || isBusy}
                    onClick={() => handleStepMove(index, 1)}
                    title="Mover para direita"
                    className="cursor-pointer w-8 h-8 sm:w-7 sm:h-7 bg-[#FDFBF7]/92 text-[#3D2E27] hover:bg-[#3D2E27] hover:text-[#FDFBF7] disabled:opacity-35 text-xs flex items-center justify-center transition-colors"
                  >
                    →
                  </button>
                </div>
              </div>

              {/* Legenda + Ações */}
              <div className="p-3 flex flex-col gap-2.5 flex-1 justify-between">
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
                    className="w-full bg-[#FAF5EE] border border-[#3D2E27]/30 px-2 py-1 text-xs text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => startEditing(photo)}
                    title="Clique para editar a legenda"
                    className="cursor-text text-left font-serif italic text-base text-[#3D2E27] truncate hover:text-[#B87B5E] transition-colors"
                  >
                    {photo.title || 'Sem legenda'}
                  </button>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3D2E27]/10">
                  <button
                    type="button"
                    disabled={photo.is_cover || isBusy}
                    onClick={() => onSetCover(photo)}
                    className={`cursor-pointer font-sans text-[10px] tracking-[0.14em] uppercase transition-colors ${
                      photo.is_cover
                        ? 'text-[#B87B5E] font-medium cursor-default'
                        : 'text-[#5A463B] hover:text-[#3D2E27]'
                    }`}
                  >
                    {photo.is_cover ? '★ Capa' : 'Definir capa'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDelete(photo)}
                    className="cursor-pointer font-sans text-[10px] tracking-[0.14em] uppercase text-[#9E3B2B]/80 hover:text-[#9E3B2B] disabled:opacity-40 transition-colors"
                  >
                    {isBusy ? '...' : 'Excluir'}
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
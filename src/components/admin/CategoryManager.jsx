import { useState } from 'react'
import { createCategory, updateCategory, deleteCategory } from '../../services/adminService'
import { slugify } from '../../utils/formatters'

export default function CategoryManager({ categories, onRefresh, onNotify }) {
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', slug: '', display_order: 1 })
  const [savingId, setSavingId] = useState(null)

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return

    setCreating(true)
    try {
      await createCategory({
        name: newName,
        slug: newSlug || slugify(newName),
        display_order: categories.length + 1,
      })
      setNewName('')
      setNewSlug('')
      await onRefresh()
      onNotify?.('Categoria criada com sucesso.')
    } catch (err) {
      onNotify?.(err?.message || 'Erro ao criar categoria.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const startEdit = (cat) => {
    setEditingId(cat.id)
    setEditForm({
      name: cat.name,
      slug: cat.slug,
      display_order: cat.display_order,
    })
  }

  const handleSaveEdit = async (id) => {
    setSavingId(id)
    try {
      await updateCategory(id, editForm)
      setEditingId(null)
      await onRefresh()
      onNotify?.('Categoria atualizada.')
    } catch (err) {
      onNotify?.(err?.message || 'Erro ao atualizar categoria.', 'error')
    } finally {
      setSavingId(null)
    }
  }

  const handleDelete = async (cat) => {
    const confirmed = window.confirm(
      `Excluir a categoria "${cat.name}"? Todas as fotos dentro dela também serão removidas do Storage e do banco.`
    )
    if (!confirmed) return

    setSavingId(cat.id)
    try {
      await deleteCategory(cat.id)
      await onRefresh()
      onNotify?.(`Categoria "${cat.name}" removida.`)
    } catch (err) {
      onNotify?.(err?.message || 'Erro ao excluir categoria.', 'error')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="font-serif text-3xl font-light text-[#181715]">
          Gerenciar Categorias
        </h2>
        <p className="mt-1 text-xs text-[#5C5954]">
          As categorias aparecem automaticamente na barra de filtros e nos blocos da página inicial.
        </p>
      </div>

      {/* Formulário de nova categoria */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 border border-[#E8E6E1] bg-[#FFFFFF] p-5 sm:p-6"
      >
        <p className="font-sans text-[10px] uppercase tracking-[0.26em] text-[#5C5954]">
          Nova Categoria
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[10px] uppercase tracking-[0.2em] text-[#5C5954]">
              Nome
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                setNewSlug(slugify(e.target.value))
              }}
              placeholder="Ex: Gestantes"
              className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] uppercase tracking-[0.2em] text-[#5C5954]">
              Slug (URL / identificador)
            </label>
            <input
              type="text"
              value={newSlug}
              onChange={(e) => setNewSlug(slugify(e.target.value))}
              placeholder="gestantes"
              className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="cursor-pointer border border-[#181715] bg-[#181715] px-6 py-2.5 font-sans text-[10px] uppercase tracking-[0.24em] text-[#FAF9F7] transition-colors hover:bg-[#4A4742] disabled:opacity-50"
        >
          {creating ? 'Criando...' : 'Adicionar Categoria'}
        </button>
      </form>

      {/* Listagem e edição das categorias */}
      <div className="divide-y divide-[#E8E6E1] border border-[#E8E6E1] bg-[#FFFFFF]">
        {categories.map((cat) => {
          const isEditing = editingId === cat.id
          const isSaving = savingId === cat.id

          return (
            <div
              key={cat.id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-6"
            >
              {isEditing ? (
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, name: e.target.value }))
                    }
                    className="border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editForm.slug}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, slug: slugify(e.target.value) }))
                    }
                    className="border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={editForm.display_order}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        display_order: Number(e.target.value),
                      }))
                    }
                    className="border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex-1">
                  <p className="font-serif text-xl text-[#181715]">{cat.name}</p>
                  <p className="font-sans text-[11px] text-[#5C5954]">
                    slug: <span className="text-[#4A4742]">{cat.slug}</span> · ordem:{' '}
                    <span className="text-[#4A4742]">{cat.display_order}</span>
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveEdit(cat.id)}
                      className="cursor-pointer bg-[#181715] px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#FAF9F7]"
                    >
                      {isSaving ? 'Salvando...' : 'Salvar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="cursor-pointer text-[10px] uppercase tracking-[0.2em] text-[#5C5954]"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="cursor-pointer text-[10px] uppercase tracking-[0.2em] text-[#4A4742] hover:text-[#181715]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleDelete(cat)}
                      className="cursor-pointer text-[10px] uppercase tracking-[0.2em] text-[#9E3B2B]/80 hover:text-[#9E3B2B]"
                    >
                      Excluir
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
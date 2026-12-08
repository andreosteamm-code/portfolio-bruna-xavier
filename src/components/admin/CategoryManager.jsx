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
        <h2 className="font-serif font-light text-3xl text-[#3D2E27]">Gerenciar Categorias</h2>
        <p className="mt-1 text-xs text-[#5A463B]">
          As categorias aparecem automaticamente no menu em cascata da Home e nos setores do livro 3D.
        </p>
      </div>

      {/* Formulário de nova categoria */}
      <form
        onSubmit={handleCreate}
        className="bg-[#FDFBF7] border border-[#3D2E27]/12 p-5 sm:p-6 space-y-4"
      >
        <p className="font-sans text-[10px] tracking-[0.26em] uppercase text-[#5A463B]">
          Nova Categoria
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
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
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-3.5 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
              Slug (URL / identificador)
            </label>
            <input
              type="text"
              value={newSlug}
              onChange={(e) => setNewSlug(slugify(e.target.value))}
              placeholder="gestantes"
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-3.5 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="cursor-pointer border border-[#3D2E27] bg-[#3D2E27] text-[#FDFBF7] px-6 py-2.5 font-sans text-[10px] tracking-[0.24em] uppercase hover:bg-[#5A463B] disabled:opacity-50 transition-colors"
        >
          {creating ? 'Criando...' : 'Adicionar Categoria'}
        </button>
      </form>

      {/* Listagem e edição das categorias */}
      <div className="bg-[#FDFBF7] border border-[#3D2E27]/12 divide-y divide-[#3D2E27]/10">
        {categories.map((cat) => {
          const isEditing = editingId === cat.id
          const isSaving = savingId === cat.id

          return (
            <div key={cat.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-4">
              {isEditing ? (
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    className="bg-[#FAF5EE] border border-[#3D2E27]/25 px-3 py-2 text-sm text-[#3D2E27]"
                  />
                  <input
                    type="text"
                    value={editForm.slug}
                    onChange={(e) => setEditForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                    className="bg-[#FAF5EE] border border-[#3D2E27]/25 px-3 py-2 text-sm text-[#3D2E27]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={editForm.display_order}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, display_order: Number(e.target.value) }))
                    }
                    className="bg-[#FAF5EE] border border-[#3D2E27]/25 px-3 py-2 text-sm text-[#3D2E27]"
                  />
                </div>
              ) : (
                <div className="flex-1">
                  <p className="font-serif text-xl text-[#3D2E27]">{cat.name}</p>
                  <p className="font-sans text-[11px] text-[#7D675B]">
                    slug: <span className="text-[#5A463B]">{cat.slug}</span> · ordem:{' '}
                    <span className="text-[#5A463B]">{cat.display_order}</span>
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
                      className="cursor-pointer bg-[#3D2E27] text-[#FDFBF7] px-3.5 py-1.5 text-[10px] tracking-[0.2em] uppercase"
                    >
                      {isSaving ? 'Salvando...' : 'Salvar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#5A463B]"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#5A463B] hover:text-[#3D2E27]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleDelete(cat)}
                      className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#9E3B2B]/80 hover:text-[#9E3B2B]"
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
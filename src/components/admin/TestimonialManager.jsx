import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteTestimonial,
  getAllTestimonials,
  toggleTestimonialApproval,
  updateTestimonial,
} from '../../services/adminService';

const MAX_NAME_LENGTH = 60;
const MAX_QUOTE_LENGTH = 400;

function formatDateBR(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function TestimonialManager({ onPendingCountChange }) {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'approved'

  const [copiedLink, setCopiedLink] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    author_name: '',
    context: '',
    quote: '',
  });

  const syncPendingCount = useCallback(
    (list) => {
      if (typeof onPendingCountChange === 'function') {
        const count = list.filter((item) => !item.is_approved).length;
        onPendingCountChange(count);
      }
    },
    [onPendingCountChange]
  );

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllTestimonials();
      setTestimonials(data);
      syncPendingCount(data);
    } catch (err) {
      setError(
        err?.message ||
          'Erro ao carregar depoimentos. Verifique se a tabela testimonials já foi criada no Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }, [syncPendingCount]);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const counts = useMemo(() => {
    const pending = testimonials.filter((item) => !item.is_approved).length;
    const approved = testimonials.length - pending;
    return {
      all: testimonials.length,
      pending,
      approved,
    };
  }, [testimonials]);

  const filteredList = useMemo(() => {
    if (filter === 'pending') {
      return testimonials.filter((item) => !item.is_approved);
    }
    if (filter === 'approved') {
      return testimonials.filter((item) => item.is_approved);
    }
    return testimonials;
  }, [testimonials, filter]);

  const handleCopyReviewLink = async () => {
    const url = `${window.location.origin}/avaliar`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setError(`Não foi possível copiar automaticamente. Link: ${url}`);
    }
  };

  const handleToggleApproval = async (item) => {
    if (busyId) return;
    setBusyId(item.id);
    setError('');

    try {
      const nextStatus = !item.is_approved;
      const updated = await toggleTestimonialApproval(item.id, nextStatus);

      setTestimonials((prev) => {
        const nextList = prev
          .map((t) => (t.id === item.id ? { ...t, ...updated } : t))
          .sort((a, b) => {
            if (a.is_approved !== b.is_approved) {
              return Number(a.is_approved) - Number(b.is_approved);
            }
            return new Date(b.created_at) - new Date(a.created_at);
          });
        syncPendingCount(nextList);
        return nextList;
      });
    } catch (err) {
      setError(err?.message || 'Erro ao atualizar status do depoimento.');
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (item) => {
    setConfirmDeleteId(null);
    setEditingId(item.id);
    setEditForm({
      author_name: item.author_name || '',
      context: item.context || '',
      quote: item.quote || '',
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({ author_name: '', context: '', quote: '' });
  };

  const handleSaveEdit = async (id) => {
    if (busyId) return;

    const cleanName = editForm.author_name.trim();
    const cleanContext = editForm.context.trim();
    const cleanQuote = editForm.quote.trim();

    if (!cleanName || !cleanQuote) {
      setError('Nome e depoimento não podem ficar vazios.');
      return;
    }

    setBusyId(id);
    setError('');

    try {
      const updated = await updateTestimonial(id, {
        author_name: cleanName.slice(0, MAX_NAME_LENGTH),
        context: cleanContext || 'Ensaio',
        quote: cleanQuote.slice(0, MAX_QUOTE_LENGTH),
      });

      setTestimonials((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...updated } : t))
      );
      cancelEditing();
    } catch (err) {
      setError(err?.message || 'Erro ao salvar edição do depoimento.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (busyId) return;
    setBusyId(id);
    setError('');

    try {
      await deleteTestimonial(id);
      setTestimonials((prev) => {
        const nextList = prev.filter((t) => t.id !== id);
        syncPendingCount(nextList);
        return nextList;
      });
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err?.message || 'Erro ao excluir depoimento.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="space-y-6 text-[#181715]"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      {/* Cabeçalho da aba + Botão copiar link */}
      <div className="flex flex-col gap-4 border-b border-[#E8E6E1] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#5C5954]">
            Moderação em 1 clique
          </p>
          <h2
            className="mt-1 text-[28px] font-normal leading-none text-[#181715]"
            style={{ fontFamily: "'Cormorant Garamond', serif" }}
          >
            Depoimentos de Clientes
          </h2>
        </div>

        <button
          type="button"
          onClick={handleCopyReviewLink}
          className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors duration-200 ${
            copiedLink
              ? 'border-[#181715] bg-[#181715] text-[#FAF9F7]'
              : 'border-[#181715]/40 bg-[#FFFFFF] text-[#181715] hover:border-[#181715] hover:bg-[#181715] hover:text-[#FAF9F7]'
          }`}
        >
          {copiedLink ? (
            <>
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 12.75l6 6 9-13.5"
                />
              </svg>
              <span>Link copiado!</span>
            </>
          ) : (
            <>
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
                />
              </svg>
              <span>Copiar link de avaliação</span>
            </>
          )}
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'Todos', count: counts.all },
            { id: 'pending', label: 'Pendentes', count: counts.pending },
            { id: 'approved', label: 'Publicados', count: counts.approved },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'border-[#181715] bg-[#181715] text-[#FAF9F7]'
                    : 'border-[#E8E6E1] bg-[#FFFFFF] text-[#4A4742] hover:border-[#181715]/40 hover:text-[#181715]'
                }`}
              >
                {tab.label}{' '}
                <span className="ml-1 tabular-nums opacity-75">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadTestimonials}
          disabled={loading}
          className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5954] underline-offset-4 hover:text-[#181715] hover:underline disabled:opacity-50"
        >
          Atualizar lista
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-800"
        >
          {error}
        </div>
      )}

      {/* Lista de depoimentos */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse border border-[#E8E6E1] bg-[#EFECE7]/60"
            />
          ))}
        </div>
      ) : filteredList.length === 0 ? (
        <div className="border border-[#E8E6E1] bg-[#FFFFFF] px-6 py-14 text-center">
          <p className="text-[13px] text-[#4A4742]">
            {filter === 'pending'
              ? 'Nenhum depoimento aguardando aprovação.'
              : filter === 'approved'
                ? 'Nenhum depoimento publicado ainda.'
                : 'Nenhum depoimento recebido ainda. Clique em "Copiar link de avaliação" e envie para suas clientes no WhatsApp.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredList.map((item) => {
            const isEditing = editingId === item.id;
            const isBusy = busyId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;

            return (
              <article
                key={item.id}
                className="border border-[#E8E6E1] bg-[#FFFFFF] p-5 transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#4A4742]">
                          Nome ({editForm.author_name.length}/{MAX_NAME_LENGTH})
                        </label>
                        <input
                          type="text"
                          maxLength={MAX_NAME_LENGTH}
                          value={editForm.author_name}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              author_name: e.target.value,
                            }))
                          }
                          className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-[13px] text-[#181715] focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#4A4742]">
                          Tipo de ensaio
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={editForm.context}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              context: e.target.value,
                            }))
                          }
                          className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-[13px] text-[#181715] focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#4A4742]">
                        Depoimento ({editForm.quote.length}/{MAX_QUOTE_LENGTH})
                      </label>
                      <textarea
                        rows={4}
                        maxLength={MAX_QUOTE_LENGTH}
                        value={editForm.quote}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            quote: e.target.value,
                          }))
                        }
                        className="w-full resize-none border border-[#E8E6E1] bg-[#FAF9F7] px-3 py-2 text-[13px] leading-relaxed text-[#181715] focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        disabled={isBusy}
                        className="cursor-pointer border border-[#E8E6E1] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#4A4742] hover:border-[#181715] hover:text-[#181715]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item.id)}
                        disabled={isBusy}
                        className="cursor-pointer border border-[#181715] bg-[#181715] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#FAF9F7] hover:bg-[#4A4742] disabled:opacity-50"
                      >
                        {isBusy ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Topo do card: status + metadados */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] ${
                            item.is_approved
                              ? 'bg-[#181715] text-[#FAF9F7]'
                              : 'bg-[#EFECE7] text-[#4A4742]'
                          }`}
                        >
                          {item.is_approved ? 'Publicado' : 'Pendente'}
                        </span>
                        <span className="text-[12px] font-medium text-[#181715]">
                          {item.author_name}
                        </span>
                        <span className="text-[11px] text-[#5C5954]">
                          • {item.context}
                        </span>
                      </div>

                      <span className="text-[11px] text-[#5C5954]">
                        {formatDateBR(item.created_at)}
                      </span>
                    </div>

                    {/* Texto do depoimento */}
                    <p
                      className="mt-4 text-[19px] font-normal italic leading-relaxed text-[#181715]"
                      style={{ fontFamily: "'Cormorant Garamond', serif" }}
                    >
                      “{item.quote}”
                    </p>

                    {/* Ações em 1 clique */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E6E1] pt-4">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleApproval(item)}
                        className={`cursor-pointer border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
                          item.is_approved
                            ? 'border-[#E8E6E1] bg-[#FAF9F7] text-[#4A4742] hover:border-[#181715] hover:text-[#181715]'
                            : 'border-[#181715] bg-[#181715] text-[#FAF9F7] hover:bg-[#4A4742]'
                        }`}
                      >
                        {isBusy
                          ? 'Atualizando...'
                          : item.is_approved
                            ? 'Ocultar da Home'
                            : 'Aprovar e publicar'}
                      </button>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEditing(item)}
                          className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.14em] text-[#4A4742] transition-colors hover:text-[#181715] disabled:opacity-50"
                        >
                          Editar
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(item.id)}
                              className="cursor-pointer border border-red-700 bg-red-700 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-white hover:bg-red-800 disabled:opacity-50"
                            >
                              {isBusy ? 'Excluindo...' : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer text-[10px] font-medium uppercase tracking-[0.14em] text-[#5C5954] hover:text-[#181715]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.14em] text-red-700/80 transition-colors hover:text-red-800 disabled:opacity-50"
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
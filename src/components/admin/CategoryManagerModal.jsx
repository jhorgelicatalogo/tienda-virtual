import { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from '../../services/catalogService';

export default function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  onCategoriesChanged,
}) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setErrorMsg('');

    try {
      await createCategory({
        name: newName.trim(),
        sort_order: categories.length + 1,
      });
      setNewName('');
      await onCategoriesChanged();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo crear la categoría.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editingName.trim()) return;
    setBusyId(id);
    setErrorMsg('');

    try {
      await updateCategory(id, { name: editingName.trim() });
      setEditingId(null);
      setEditingName('');
      await onCategoriesChanged();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo actualizar la categoría.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (cat) => {
    setBusyId(cat.id);
    setErrorMsg('');
    try {
      await deleteCategory(cat.id);
      await onCategoriesChanged();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo eliminar la categoría.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86vh] w-full flex-col rounded-t-3xl border border-dusty-border bg-ivory shadow-2xl sm:max-w-md sm:rounded-3xl"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-dusty-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-dusty-border bg-cream">
              <Tag className="h-4 w-4 text-rose-gold" />
            </div>
            <div>
              <h2 id="category-modal-title" className="font-serif text-lg font-bold text-charcoal">
                Categorías
              </h2>
              <p className="text-xs text-taupe">Crea, renombra o elimina secciones</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestor de categorías"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal hover:bg-dusty-border/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Crear nueva categoría */}
        <form onSubmit={handleCreate} className="border-b border-dusty-border/70 p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej. Perfumes, Brochas, Cejas..."
              className="h-11 flex-1 rounded-2xl border border-dusty-border bg-cream/70 px-3.5 text-sm text-charcoal placeholder:text-taupe/70 focus:border-rose-gold focus:bg-ivory focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating || !newName.trim()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-rose-gold px-4 text-xs font-bold text-white transition hover:bg-rose-gold-hover disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Crear
            </button>
          </div>
          {errorMsg && (
            <p className="mt-2 text-xs font-medium text-soldrose-text">{errorMsg}</p>
          )}
        </form>

        {/* Lista de categorías */}
        <div className="flex-1 space-y-2 overflow-y-auto p-4 pb-safe">
          {categories.length === 0 ? (
            <p className="py-8 text-center text-xs text-taupe">
              Aún no tienes categorías creadas.
            </p>
          ) : (
            categories.map((cat) => {
              const isEditing = editingId === cat.id;
              const isBusy = busyId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-dusty-border bg-cream/65 px-3.5 py-2.5"
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      autoFocus
                      className="h-9 flex-1 rounded-xl border border-rose-gold bg-ivory px-3 text-sm text-charcoal focus:outline-none"
                    />
                  ) : (
                    <span className="truncate text-sm font-semibold text-charcoal">
                      {cat.name}
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveEdit(cat.id)}
                          aria-label="Guardar nombre"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-bg text-sage-text"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingName('');
                          }}
                          aria-label="Cancelar edición"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-ivory text-taupe"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditingName(cat.name);
                          }}
                          aria-label={`Editar ${cat.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-ivory text-charcoal border border-dusty-border/70 hover:border-rose-gold"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(cat)}
                          aria-label={`Eliminar ${cat.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-soldrose-bg text-soldrose-text hover:opacity-85 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCT_STATUSES } from '../../config/store';
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  deleteProductImage,
  updateProduct,
  uploadProductImage,
} from '../../services/catalogService';
import { formatBs, formatBytes } from '../../utils/formatters';
import { compressProductImage } from '../../utils/imageCompressor';

const INITIAL_FORM = {
  name: '',
  category_id: '',
  description: '',
  cost_price: '',
  retail_price: '',
  wholesale_price: '',
  stock: '1',
  sold_count: '0',
  status: 'Disponible',
};

export default function ProductFormModal({
  isOpen,
  onClose,
  productToEdit,
  categories = [],
  onSaved,
  onCategoriesChanged,
}) {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [noCostPrice, setNoCostPrice] = useState(false);
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);
  const [deletingCat, setDeletingCat] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);

  const [previewUrl, setPreviewUrl] = useState('');
  const [imageSource, setImageSource] = useState('file');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [compressedFile, setCompressedFile] = useState(null);
  const [compressionStats, setCompressionStats] = useState(null);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [actionStep, setActionStep] = useState('idle'); // 'idle' | 'compressing' | 'uploading' | 'saving'
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setActionStep('idle');
    setCompressedFile(null);
    setCompressionStats(null);
    setCompressionProgress(0);
    setUploadProgress(0);
    setImagePreviewError(false);
    setShowNewCatInput(false);
    setNewCatName('');

    if (productToEdit) {
      const hasCost =
        productToEdit.cost_price !== undefined &&
        productToEdit.cost_price !== null &&
        productToEdit.cost_price !== '';
      setNoCostPrice(!hasCost);
      setForm({
        name: productToEdit.name || '',
        category_id: productToEdit.category_id || '',
        description: productToEdit.description || '',
        cost_price: hasCost ? String(productToEdit.cost_price) : '',
        retail_price:
          productToEdit.retail_price !== undefined && productToEdit.retail_price !== null
            ? String(productToEdit.retail_price)
            : '',
        wholesale_price:
          productToEdit.wholesale_price !== undefined && productToEdit.wholesale_price !== null
            ? String(productToEdit.wholesale_price)
            : '',
        stock: String(productToEdit.stock ?? 0),
        sold_count: String(productToEdit.sold_count ?? 0),
        status: productToEdit.status || 'Disponible',
      });
      setPreviewUrl(productToEdit.image_url || '');
      setImageUrlInput(productToEdit.image_path ? '' : productToEdit.image_url || '');
      setImageSource(productToEdit.image_path ? 'file' : 'url');
    } else {
      setNoCostPrice(false);
      setForm({
        ...INITIAL_FORM,
        category_id: categories[0]?.id || '',
      });
      setPreviewUrl('');
      setImageUrlInput('');
      setImageSource('file');
    }
  }, [isOpen, productToEdit, categories]);

  // Limpiar ObjectURL al desmontar o cambiar preview
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const handleImageSelect = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setErrorMsg('');
    setImageSource('file');
    setImageUrlInput('');
    setImagePreviewError(false);
    setIsCompressing(true);
    setActionStep('compressing');
    setCompressionProgress(5);
    setCompressionStats(null);

    try {
      const result = await compressProductImage(rawFile, (pct) => {
        setCompressionProgress(pct);
      });

      const localUrl = URL.createObjectURL(result.file);
      setPreviewUrl(localUrl);
      setImagePreviewError(false);
      setCompressedFile(result.file);
      setCompressionStats({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
        reductionPercent: result.reductionPercent,
      });
    } catch (err) {
      console.error('Error al comprimir imagen:', err);
      setErrorMsg(err?.message || 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setIsCompressing(false);
      setActionStep('idle');
    }
  };

  // Crear categoría al vuelo dentro del formulario
  const handleCreateCategory = async (e) => {
    e?.preventDefault();
    const clean = newCatName.trim();
    if (!clean) return;
    setCreatingCat(true);
    setErrorMsg('');
    try {
      const created = await createCategory({
        name: clean,
        sort_order: categories.length + 1,
      });
      setNewCatName('');
      setShowNewCatInput(false);
      if (onCategoriesChanged) {
        await onCategoriesChanged();
      }
      if (created?.id) {
        setForm((f) => ({ ...f, category_id: created.id }));
      }
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo crear la categoría.');
    } finally {
      setCreatingCat(false);
    }
  };

  // Eliminar la categoría seleccionada
  const handleDeleteSelectedCategory = async () => {
    if (!form.category_id) return;
    const targetCat = categories.find((c) => c.id === form.category_id);
    const catName = targetCat ? `"${targetCat.name}"` : 'esta categoría';
    if (
      !window.confirm(
        `¿Estás seguro de eliminar la categoría ${catName}? Los productos asociados quedarán sin categoría.`
      )
    ) {
      return;
    }
    setDeletingCat(true);
    setErrorMsg('');
    try {
      await deleteCategory(form.category_id);
      setForm((f) => ({ ...f, category_id: '' }));
      if (onCategoriesChanged) {
        await onCategoriesChanged();
      }
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo eliminar la categoría.');
    } finally {
      setDeletingCat(false);
    }
  };

  // Eliminar producto directamente desde el modal de edición
  const handleDeleteProduct = async () => {
    if (!productToEdit) return;
    if (
      !window.confirm(
        `¿Estás seguro de eliminar "${productToEdit.name}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setDeletingProduct(true);
    setErrorMsg('');
    try {
      await deleteProduct(productToEdit);
      await onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo eliminar el producto.');
    } finally {
      setDeletingProduct(false);
    }
  };

  // Cálculo automático de margen de ganancia (manejando costo opcional)
  const hasCost =
    !noCostPrice && form.cost_price !== '' && form.cost_price !== null;
  const costNum = hasCost ? Number(form.cost_price) : null;
  const retailNum = Number(form.retail_price || 0);
  const wholesaleNum = form.wholesale_price ? Number(form.wholesale_price) : null;
  const retailProfit = costNum !== null ? retailNum - costNum : null;
  const retailMarginPct =
    costNum !== null && retailNum > 0
      ? Math.round((retailProfit / retailNum) * 100)
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isCompressing) return;

    if (!form.name.trim()) {
      setErrorMsg('Escribe el nombre del producto.');
      return;
    }
    if (!form.retail_price || Number(form.retail_price) < 0) {
      setErrorMsg('Ingresa un precio de venta por menor válido.');
      return;
    }
    if (imageSource === 'url' && imageUrlInput.trim()) {
      try {
        const parsedUrl = new URL(imageUrlInput.trim());
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error();
      } catch {
        setErrorMsg('Ingresa una URL de imagen válida que empiece con https:// o http://.');
        return;
      }
      if (imagePreviewError) {
        setErrorMsg('No se pudo abrir esa imagen. Revisa la URL o prueba con otro enlace.');
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg('');
    setUploadProgress(0);

    let imageUrl = imageSource === 'url' ? imageUrlInput.trim() || null : productToEdit?.image_url || null;
    let imagePath = imageSource === 'url' ? null : productToEdit?.image_path || null;
    const oldImagePath = productToEdit?.image_path || null;

    try {
      if (compressedFile) {
        setActionStep('uploading');
        const uploaded = await uploadProductImage(compressedFile, (pct) => {
          setUploadProgress(pct);
        });
        imageUrl = uploaded.imageUrl;
        imagePath = uploaded.imagePath;
      }

      setActionStep('saving');
      const parsedStock = Math.max(0, parseInt(form.stock || '0', 10));
      const parsedSold = Math.max(0, parseInt(form.sold_count || '0', 10));
      const finalStatus = parsedStock === 0 ? 'Vendido' : form.status;

      const payload = {
        name: form.name.trim(),
        category_id: form.category_id || null,
        description: form.description.trim(),
        cost_price: hasCost ? costNum : null,
        retail_price: Number(form.retail_price || 0),
        wholesale_price:
          form.wholesale_price !== '' ? Number(form.wholesale_price) : null,
        stock: parsedStock,
        sold_count: parsedSold,
        status: finalStatus,
        image_url: imageUrl,
        image_path: imagePath,
      };

      if (productToEdit) {
        await updateProduct(productToEdit.id, payload);
        if (oldImagePath && oldImagePath !== imagePath) {
          await deleteProductImage(oldImagePath).catch(() => {});
        }
      } else {
        await createProduct(payload);
      }

      await onSaved();
      onClose();
    } catch (err) {
      console.error('Error guardando producto:', err);
      setErrorMsg(err?.message || 'No se pudo guardar el producto.');
    } finally {
      setSubmitting(false);
      setActionStep('idle');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[93vh] w-full flex-col rounded-t-3xl border border-dusty-border bg-ivory shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-dusty-border px-5 py-4">
          <h2 id="product-form-title" className="font-serif text-lg font-bold text-charcoal">
            {productToEdit ? 'Editar Producto' : 'Nuevo Producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal hover:bg-dusty-border/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 pb-safe">
          {/* Imagen: archivo desde galería/dispositivo o enlace directo */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-charcoal">
              Imagen del producto
            </label>

            <div className="mb-3 grid grid-cols-2 gap-2 rounded-2xl bg-cream p-1">
              <button
                type="button"
                onClick={() => {
                  setImageSource('file');
                  setImageUrlInput('');
                  setImagePreviewError(false);
                  setPreviewUrl(
                    productToEdit?.image_path
                      ? productToEdit.image_url || ''
                      : compressedFile
                      ? previewUrl
                      : ''
                  );
                }}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
                  imageSource === 'file'
                    ? 'bg-white text-rose-gold-hover shadow-sm'
                    : 'text-taupe'
                }`}
              >
                <ImagePlus className="h-4 w-4" /> Galería o archivos
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageSource('url');
                  setCompressedFile(null);
                  setCompressionStats(null);
                  setImageUrlInput(
                    productToEdit?.image_path ? '' : imageUrlInput || productToEdit?.image_url || ''
                  );
                  setPreviewUrl(
                    productToEdit?.image_path ? '' : imageUrlInput || productToEdit?.image_url || ''
                  );
                  setImagePreviewError(false);
                }}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
                  imageSource === 'url'
                    ? 'bg-white text-rose-gold-hover shadow-sm'
                    : 'text-taupe'
                }`}
              >
                <Link2 className="h-4 w-4" /> URL de imagen
              </button>
            </div>

            {imageSource === 'url' ? (
              <div className="space-y-2">
                <input
                  type="url"
                  inputMode="url"
                  value={imageUrlInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setImageUrlInput(value);
                    setPreviewUrl(value.trim());
                    setImagePreviewError(false);
                    setErrorMsg('');
                  }}
                  placeholder="https://sitio.com/imagen-producto.jpg"
                  className="h-12 w-full rounded-2xl border border-dusty-border bg-white px-4 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
                />
                <p className="text-[11px] text-taupe">Pega un enlace directo a una imagen pública (JPG, PNG o WebP).</p>
              </div>
            ) : (
              <label
                onClick={() => fileInputRef.current?.click()}
                className="group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-dusty-border bg-cream/70 p-4 text-center transition hover:border-rose-gold active:scale-[0.99]"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    handleImageSelect(e);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />

                {previewUrl ? (
                  <div className="flex w-full items-center gap-4">
                    <img
                      src={previewUrl}
                      alt="Vista previa"
                      className="h-24 w-24 shrink-0 rounded-2xl object-cover border border-dusty-border"
                      onError={() => setImagePreviewError(true)}
                      onLoad={() => setImagePreviewError(false)}
                    />
                    <div className="flex-1 text-left">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory px-3 py-1.5 text-xs font-bold text-rose-gold-hover border border-dusty-border">
                        <Camera className="h-3.5 w-3.5" />
                        Cambiar foto
                      </span>
                      {compressionStats && (
                        <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-sage-text">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Optimizada: {formatBytes(compressionStats.originalSize)} →{' '}
                          {formatBytes(compressionStats.compressedSize)} (
                          -{compressionStats.reductionPercent}%)
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ivory border border-dusty-border text-rose-gold">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-charcoal">
                      Toca para tomar foto o elegir de galería
                    </p>
                    <p className="mt-0.5 text-[11px] text-taupe">
                      Se comprime automáticamente a máx. 800px WebP/JPEG ligero
                    </p>
                  </div>
                )}
              </label>
            )}

            {imageSource === 'url' && previewUrl && (
              <div className="mt-3 flex items-center gap-4 rounded-2xl border border-dusty-border bg-cream/70 p-3">
                {imagePreviewError ? (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-soldrose-bg text-center text-[10px] font-semibold text-soldrose-text">
                    No se pudo cargar
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt="Vista previa del enlace"
                    onError={() => setImagePreviewError(true)}
                    onLoad={() => setImagePreviewError(false)}
                    className="h-20 w-20 shrink-0 rounded-xl border border-dusty-border object-cover"
                  />
                )}
                <p className="min-w-0 break-all text-xs text-taupe">Vista previa del enlace de imagen</p>
              </div>
            )}

            {/* Barra de progreso de compresión */}
            {isCompressing && (
              <div className="mt-2.5 space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-taupe">
                  <span>Optimizando foto para carga rápida...</span>
                  <span>{compressionProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-cream border border-dusty-border">
                  <div
                    className="h-full bg-rose-gold transition-all duration-150"
                    style={{ width: `${compressionProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Barra de progreso real de subida a Supabase / Storage */}
            {submitting && compressedFile && (
              <div className="mt-2.5 space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-rose-gold-hover">
                  <span>Subiendo imagen a la nube...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-cream border border-dusty-border">
                  <div
                    className="h-full bg-rose-gold transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Nombre */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-charcoal">
              Nombre del producto *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ej. Gloss Hidratante Rose Glow"
              className="h-12 w-full rounded-2xl border border-dusty-border bg-cream/60 px-4 text-sm text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
            />
          </div>

          {/* Categoría (con creación y eliminación inline) y Estado */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-charcoal">
                Categoría
              </label>
              <button
                type="button"
                onClick={() => setShowNewCatInput((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-gold hover:text-rose-gold-hover transition"
              >
                <Plus className="h-3.5 w-3.5" />
                {showNewCatInput ? 'Cerrar' : '+ Nueva categoría'}
              </button>
            </div>

            {/* Input inline para crear nueva categoría en el acto */}
            {showNewCatInput && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-gold/40 bg-white p-2 shadow-sm">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nombre de la nueva categoría..."
                  className="h-9 flex-1 rounded-xl border border-dusty-border bg-cream/50 px-3 text-xs text-charcoal focus:border-rose-gold focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateCategory();
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={creatingCat || !newCatName.trim()}
                  onClick={handleCreateCategory}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-rose-gold px-3 text-xs font-bold text-white hover:bg-rose-gold-hover disabled:opacity-50"
                >
                  {creatingCat ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  Crear
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="relative flex items-center">
                <select
                  value={form.category_id}
                  onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                  className="h-12 w-full rounded-2xl border border-dusty-border bg-cream/60 pl-3 pr-9 text-sm text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
                >
                  <option value="">Sin categoría</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {form.category_id && (
                  <button
                    type="button"
                    disabled={deletingCat}
                    onClick={handleDeleteSelectedCategory}
                    title="Eliminar esta categoría"
                    className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg text-soldrose-text hover:bg-soldrose-bg"
                  >
                    {deletingCat ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>

              <div>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  className="h-12 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3 text-sm text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
                >
                  {PRODUCT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-charcoal">
              Descripción corta
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Tono, beneficios, contenido neto o modo de uso..."
              className="w-full rounded-2xl border border-dusty-border bg-cream/60 p-3.5 text-sm text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
            />
          </div>

          {/* Precios en Bolivianos (Costo opcional si no se conoce) */}
          <div className="rounded-3xl border border-dusty-border bg-cream/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-charcoal">
                Precios en Bolivianos (Bs.)
              </span>
              <Sparkles className="h-4 w-4 text-rose-gold" />
            </div>

            {/* Checkbox para no colocar costo si no se conoce */}
            <div className="flex items-center justify-between rounded-xl bg-ivory/80 px-3 py-2 border border-dusty-border/60">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-charcoal font-medium">
                <input
                  type="checkbox"
                  checked={noCostPrice}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setNoCostPrice(checked);
                    if (checked) {
                      setForm((f) => ({ ...f, cost_price: '' }));
                    }
                  }}
                  className="h-4 w-4 rounded border-dusty-border text-rose-gold focus:ring-rose-gold"
                />
                <span>No sé el costo con cuánto se adquirió (determinar solo precio de venta)</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-taupe">
                  Costo (privado)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  disabled={noCostPrice}
                  value={form.cost_price}
                  onChange={(e) => setForm((f) => ({ ...f, cost_price: e.target.value }))}
                  placeholder={noCostPrice ? 'Sin costo' : '0'}
                  className="h-11 w-full rounded-xl border border-dusty-border bg-ivory px-3 text-sm font-semibold text-charcoal focus:border-rose-gold focus:outline-none disabled:bg-cream/70 disabled:text-taupe/50 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-charcoal">
                  Por menor *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  inputMode="decimal"
                  value={form.retail_price}
                  onChange={(e) => setForm((f) => ({ ...f, retail_price: e.target.value }))}
                  placeholder="0"
                  className="h-11 w-full rounded-xl border border-dusty-border bg-ivory px-3 text-sm font-bold text-charcoal focus:border-rose-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-taupe">
                  Por mayor (opc.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={form.wholesale_price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, wholesale_price: e.target.value }))
                  }
                  placeholder="Opcional"
                  className="h-11 w-full rounded-xl border border-dusty-border bg-ivory px-3 text-sm font-semibold text-charcoal focus:border-rose-gold focus:outline-none"
                />
              </div>
            </div>

            {/* Margen calculado en vivo */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ivory px-3.5 py-2.5 text-xs border border-dusty-border/70">
              <span className="font-medium text-taupe">Margen de ganancia estimado:</span>
              {hasCost ? (
                <span
                  className={`font-bold ${
                    retailProfit >= 0 ? 'text-sage-text' : 'text-soldrose-text'
                  }`}
                >
                  +{formatBs(retailProfit)} ({retailMarginPct}%)
                </span>
              ) : (
                <span className="font-semibold text-taupe italic">
                  Sin costo registrado (solo venta directa)
                </span>
              )}
              {hasCost && wholesaleNum !== null && wholesaleNum > 0 && (
                <span className="w-full text-[11px] text-taupe">
                  Margen por mayor: {formatBs(wholesaleNum - costNum)} por unidad
                </span>
              )}
            </div>
          </div>

          {/* Inventario */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Stock en almacén
              </label>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                className="h-12 w-full rounded-2xl border border-dusty-border bg-cream/60 px-4 text-sm font-bold text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Unidades vendidas
              </label>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={form.sold_count}
                onChange={(e) => setForm((f) => ({ ...f, sold_count: e.target.value }))}
                className="h-12 w-full rounded-2xl border border-dusty-border bg-cream/60 px-4 text-sm font-bold text-charcoal focus:border-rose-gold focus:bg-ivory focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-2xl border border-soldrose-border bg-soldrose-bg px-4 py-3 text-xs font-medium text-soldrose-text">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || isCompressing || deletingProduct}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-gold px-5 py-3 text-sm font-bold text-white shadow-boutique transition hover:bg-rose-gold-hover active:scale-[0.98] disabled:opacity-60"
          >
            {(submitting || isCompressing) && <Loader2 className="h-4 w-4 animate-spin" />}
            {isCompressing || actionStep === 'compressing'
              ? 'Optimizando foto...'
              : actionStep === 'uploading'
              ? 'Subiendo imagen...'
              : actionStep === 'saving' || submitting
              ? 'Guardando producto...'
              : productToEdit
              ? 'Guardar Cambios'
              : 'Publicar Producto'}
          </button>

          {/* Botón para eliminar el producto si se está editando */}
          {productToEdit && (
            <button
              type="button"
              disabled={submitting || deletingProduct}
              onClick={handleDeleteProduct}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-soldrose-border bg-soldrose-bg px-4 py-2.5 text-xs font-bold text-soldrose-text transition hover:bg-rose-100 disabled:opacity-50"
            >
              {deletingProduct ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Eliminar este producto
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

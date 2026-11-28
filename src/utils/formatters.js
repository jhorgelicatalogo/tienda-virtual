import { STORE_CONFIG } from '../config/store';

/**
 * Formatea un monto numérico en Bolivianos (Bs.)
 */
export function formatBs(amount, alwaysDecimals = false, fallback = null) {
  if (amount === null || amount === undefined || amount === '') {
    if (fallback !== null) return fallback;
    return `${STORE_CONFIG.currencySymbol} 0.00`;
  }
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return fallback !== null ? fallback : `${STORE_CONFIG.currencySymbol} 0.00`;
  return `${STORE_CONFIG.currencySymbol} ${numeric.toLocaleString('es-BO', {
    minimumFractionDigits: alwaysDecimals ? 2 : numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formatea fecha y hora legible en español (YYYY-MM-DD HH:mm)
 */
export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

/**
 * Genera un slug URL-safe a partir de un texto (ej. nombre de categoría)
 */
export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Construye el enlace de WhatsApp (wa.me) con un mensaje prellenado
 */
export function buildWhatsAppUrl(message) {
  const fullNumber = `${STORE_CONFIG.whatsappCountryCode}${STORE_CONFIG.whatsappNumber}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Genera el mensaje formateado para un solo producto (Por Unidad o Por Mayor)
 */
export function buildSingleProductWhatsAppMessage(
  product,
  quantity = 1,
  mode = 'unidad'
) {
  const isWholesale = mode === 'mayor';
  const hasWholesale =
    product.wholesale_price !== null &&
    product.wholesale_price !== undefined &&
    Number(product.wholesale_price) > 0;

  const unitPrice =
    isWholesale && hasWholesale
      ? Number(product.wholesale_price)
      : Number(product.retail_price || 0);

  const priceText =
    isWholesale && !hasWholesale
      ? `${formatBs(product.retail_price)} (precio por mayor a consultar)`
      : formatBs(unitPrice);

  return [
    `Hola ${STORE_CONFIG.name}! ✨ Me interesa pedir este producto de su catálogo:`,
    `Producto: ${product.name}`,
    `Modalidad: ${isWholesale ? 'Por mayor' : 'Por unidad'}`,
    `Cantidad: ${quantity}`,
    `Precio: ${priceText}`,
  ].join('\n');
}

/**
 * Formatea bytes a texto legible (KB / MB)
 */
export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

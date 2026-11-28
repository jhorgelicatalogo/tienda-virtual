import { STORE_CONFIG } from '../config/store';
import {
  API_BASE_URL,
  isMysqlMode,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { slugify } from '../utils/formatters';
import { getMysqlToken } from './authService';

const PUBLIC_PRODUCT_COLUMNS =
  'id, name, description, category_id, image_url, image_path, retail_price, wholesale_price, stock, sold_count, status, created_at, updated_at, categories:categorias(id, name, slug)';

const ADMIN_PRODUCT_COLUMNS =
  'id, name, description, category_id, image_url, image_path, cost_price, retail_price, wholesale_price, stock, sold_count, status, created_at, updated_at, categories:categorias(id, name, slug)';

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase no está configurado. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env.'
    );
  }
}

async function mysqlRequest(endpoint, options = {}) {
  const token = getMysqlToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'No se pudo conectar al servidor local (MySQL/XAMPP). Ejecuta "npm run dev:xampp" e inicia MySQL en XAMPP.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Error del servidor local (HTTP ${res.status}).`);
  }
  return data;
}

// ============================================================================
// CATEGORÍAS (tabla: categorias)
// ============================================================================

export async function fetchCategories() {
  if (isMysqlMode) {
    return mysqlRequest('/categories');
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('categorias')
    .select('id, name, slug, sort_order, created_at')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createCategory({ name, sort_order = 0 }) {
  if (isMysqlMode) {
    return mysqlRequest('/categories', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), sort_order }),
    });
  }

  assertSupabase();
  const cleanName = name.trim();
  const slug = slugify(cleanName);
  const { data, error } = await supabase
    .from('categorias')
    .insert([{ name: cleanName, slug, sort_order }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCategory(id, { name, sort_order }) {
  if (isMysqlMode) {
    return mysqlRequest(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: name?.trim(), sort_order }),
    });
  }

  assertSupabase();
  const payload = {};
  if (name !== undefined) {
    payload.name = name.trim();
    payload.slug = slugify(name);
  }
  if (sort_order !== undefined) {
    payload.sort_order = sort_order;
  }

  const { data, error } = await supabase
    .from('categorias')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCategory(id) {
  if (isMysqlMode) {
    await mysqlRequest(`/categories/${id}`, { method: 'DELETE' });
    return;
  }

  assertSupabase();
  const { error } = await supabase.from('categorias').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// PRODUCTOS (tabla: productos)
// ============================================================================

export async function fetchPublicProducts() {
  if (isMysqlMode) {
    return mysqlRequest('/products');
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('productos')
    .select(PUBLIC_PRODUCT_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchAdminProducts() {
  if (isMysqlMode) {
    return mysqlRequest('/admin/products');
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('productos')
    .select(ADMIN_PRODUCT_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createProduct(productPayload) {
  if (isMysqlMode) {
    return mysqlRequest('/products', {
      method: 'POST',
      body: JSON.stringify(productPayload),
    });
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('productos')
    .insert([productPayload])
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(id, productPayload) {
  if (isMysqlMode) {
    return mysqlRequest(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productPayload),
    });
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('productos')
    .update(productPayload)
    .eq('id', id)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function quickUpdateStatus(id, status) {
  if (isMysqlMode) {
    return mysqlRequest(`/products/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('productos')
    .update({ status })
    .eq('id', id)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function quickSaleProduct(product, options = {}) {
  if (isMysqlMode) {
    const res = await mysqlRequest(`/products/${product.id}/sale`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
    return res.product || res;
  }

  assertSupabase();
  const qty = Math.max(1, Number(options.quantity || 1));
  const currentStock = Math.max(0, Number(product.stock || 0));
  if (currentStock < qty) {
    throw new Error('No hay suficiente stock disponible para registrar esa venta.');
  }

  const nextStock = currentStock - qty;
  const nextSold = Math.max(0, Number(product.sold_count || 0)) + qty;
  const nextStatus = nextStock === 0 || options.markAsSold ? 'Vendido' : product.status;

  const { data, error } = await supabase
    .from('productos')
    .update({
      stock: nextStock,
      sold_count: nextSold,
      status: nextStatus,
    })
    .eq('id', product.id)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error) throw error;

  const listPrice = Number(product.retail_price || 0) * qty;
  const salePrice =
    options.sale_price !== undefined ? Number(options.sale_price) : listPrice;
  const totalCost = Number(product.cost_price || 0) * qty;

  await supabase.from('historial_ventas').insert([
    {
      product_id: product.id,
      product_name: product.name,
      customer_name: options.customer_name?.trim() || 'Venta directa',
      quantity: qty,
      cost_price: totalCost,
      list_price: listPrice,
      sale_price: salePrice,
      discount_amount: Math.max(0, listPrice - salePrice),
      deposit_amount: 0,
      net_profit: salePrice - totalCost,
      included_in_dashboard: true,
      notes: options.notes?.trim() || 'Venta registrada desde panel de control',
    },
  ]);

  return data;
}

export async function deleteProduct(productInput) {
  const product =
    typeof productInput === 'object' && productInput !== null
      ? productInput
      : { id: productInput };

  if (isMysqlMode) {
    await mysqlRequest(`/products/${product.id}`, { method: 'DELETE' });
    return;
  }

  assertSupabase();
  const { error } = await supabase.from('productos').delete().eq('id', product.id);
  if (error) throw error;

  if (product.image_path) {
    await deleteProductImage(product.image_path).catch((err) => {
      console.warn('No se pudo eliminar la imagen del storage:', err);
    });
  }
}

// ============================================================================
// RESERVAS & ANTICIPOS (tabla: reservas, sin límite de días)
// ============================================================================

export async function fetchReservations() {
  if (isMysqlMode) {
    return mysqlRequest('/admin/reservations');
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('reservas')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createReservation(payload) {
  if (isMysqlMode) {
    return mysqlRequest('/admin/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  assertSupabase();
  if (payload.product_id) {
    await supabase
      .from('productos')
      .update({ status: 'Reservado' })
      .eq('id', payload.product_id);
  }

  const { data, error } = await supabase
    .from('reservas')
    .insert([
      {
        product_id: payload.product_id || null,
        product_name: payload.product_name,
        customer_name: payload.customer_name.trim(),
        customer_phone: payload.customer_phone?.trim() || '',
        quantity: Math.max(1, Number(payload.quantity || 1)),
        agreed_price: Math.max(0, Number(payload.agreed_price || 0)),
        deposit_amount: Math.max(0, Number(payload.deposit_amount || 0)),
        status: 'Activa',
        notes: payload.notes?.trim() || '',
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function completeReservation(reservation, { final_sale_price, notes }) {
  if (isMysqlMode) {
    return mysqlRequest(`/admin/reservations/${reservation.id}/complete`, {
      method: 'POST',
      body: JSON.stringify({ final_sale_price, notes }),
    });
  }

  assertSupabase();
  const finalPrice =
    final_sale_price !== undefined
      ? Math.max(0, Number(final_sale_price))
      : Number(reservation.agreed_price || 0);
  const qty = Math.max(1, Number(reservation.quantity || 1));

  let totalCost = 0;
  if (reservation.product_id) {
    const { data: prod } = await supabase
      .from('productos')
      .select('id, cost_price, stock, sold_count')
      .eq('id', reservation.product_id)
      .single();

    if (prod) {
      totalCost = Number(prod.cost_price || 0) * qty;
      const nextStock = Math.max(0, Number(prod.stock || 0) - qty);
      const nextSold = Number(prod.sold_count || 0) + qty;
      await supabase
        .from('productos')
        .update({
          stock: nextStock,
          sold_count: nextSold,
          status: nextStock === 0 ? 'Vendido' : 'Disponible',
        })
        .eq('id', prod.id);
    }
  }

  const { data: updatedRes, error: resErr } = await supabase
    .from('reservas')
    .update({ status: 'Completada' })
    .eq('id', reservation.id)
    .select()
    .single();

  if (resErr) throw resErr;

  const { data: createdSale, error: saleErr } = await supabase
    .from('historial_ventas')
    .insert([
      {
        product_id: reservation.product_id,
        reservation_id: reservation.id,
        product_name: reservation.product_name,
        customer_name: reservation.customer_name,
        quantity: qty,
        cost_price: totalCost,
        list_price: Number(reservation.agreed_price || 0),
        sale_price: finalPrice,
        discount_amount: Math.max(0, Number(reservation.agreed_price || 0) - finalPrice),
        deposit_amount: Number(reservation.deposit_amount || 0),
        net_profit: finalPrice - totalCost,
        included_in_dashboard: true,
        notes: notes?.trim() || reservation.notes || 'Venta cerrada desde reserva',
      },
    ])
    .select()
    .single();

  if (saleErr) throw saleErr;
  return { reservation: updatedRes, sale: createdSale };
}

export async function cancelReservation(reservation) {
  if (isMysqlMode) {
    return mysqlRequest(`/admin/reservations/${reservation.id}/cancel`, {
      method: 'POST',
    });
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('reservas')
    .update({ status: 'Cancelada' })
    .eq('id', reservation.id)
    .select()
    .single();

  if (error) throw error;

  if (reservation.product_id) {
    await supabase
      .from('productos')
      .update({ status: 'Disponible' })
      .eq('id', reservation.product_id)
      .eq('status', 'Reservado')
      .gt('stock', 0);
  }

  return data;
}

export async function deleteReservation(id) {
  if (isMysqlMode) {
    await mysqlRequest(`/admin/reservations/${id}`, { method: 'DELETE' });
    return;
  }

  assertSupabase();
  const { error } = await supabase.from('reservas').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// HISTORIAL DE VENTAS & CONTABILIDAD (tabla: historial_ventas)
// ============================================================================

export async function fetchSalesHistory() {
  if (isMysqlMode) {
    return mysqlRequest('/admin/sales');
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('historial_ventas')
    .select('*')
    .order('sold_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createManualSale(payload) {
  if (isMysqlMode) {
    return mysqlRequest('/admin/sales', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  assertSupabase();
  const qty = Math.max(1, Number(payload.quantity || 1));
  let resolvedName = payload.product_name?.trim() || '';
  let totalCost = Number(payload.cost_price || 0);
  let resolvedListPrice = Number(payload.list_price || payload.sale_price || 0);

  if (payload.product_id) {
    const { data: prod } = await supabase
      .from('productos')
      .select('id, name, cost_price, retail_price, stock, sold_count, status')
      .eq('id', payload.product_id)
      .single();

    if (prod) {
      resolvedName = prod.name;
      totalCost = Number(prod.cost_price || 0) * qty;
      resolvedListPrice = Number(prod.retail_price || 0) * qty;
      const nextStock = Math.max(0, Number(prod.stock || 0) - qty);
      const nextSold = Number(prod.sold_count || 0) + qty;
      await supabase
        .from('productos')
        .update({
          stock: nextStock,
          sold_count: nextSold,
          status: nextStock === 0 ? 'Vendido' : prod.status,
        })
        .eq('id', prod.id);
    }
  }

  const finalSalePrice = Math.max(0, Number(payload.sale_price || 0));
  const { data, error } = await supabase
    .from('historial_ventas')
    .insert([
      {
        product_id: payload.product_id || null,
        product_name: resolvedName,
        customer_name: payload.customer_name?.trim() || 'Venta directa',
        quantity: qty,
        cost_price: totalCost,
        list_price: resolvedListPrice,
        sale_price: finalSalePrice,
        discount_amount: Math.max(0, resolvedListPrice - finalSalePrice),
        deposit_amount: 0,
        net_profit: finalSalePrice - totalCost,
        included_in_dashboard: true,
        notes: payload.notes?.trim() || 'Venta registrada desde panel de control',
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleSaleIncluded(id, included) {
  if (isMysqlMode) {
    return mysqlRequest(`/admin/sales/${id}/toggle-dashboard`, {
      method: 'PATCH',
      body: JSON.stringify({ included_in_dashboard: included }),
    });
  }

  assertSupabase();
  const { data, error } = await supabase
    .from('historial_ventas')
    .update({ included_in_dashboard: included })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteSaleRecord(id) {
  if (isMysqlMode) {
    await mysqlRequest(`/admin/sales/${id}`, { method: 'DELETE' });
    return;
  }

  assertSupabase();
  const { error } = await supabase.from('historial_ventas').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// STORAGE / SUBIDA DE IMÁGENES CON PROGRESO REAL
// ============================================================================

export async function uploadProductImage(compressedFile, onUploadProgress) {
  if (isMysqlMode) {
    const token = getMysqlToken();
    if (!token) {
      throw new Error('Tu sesión expiró. Inicia sesión nuevamente para subir imágenes.');
    }

    const formData = new FormData();
    formData.append('file', compressedFile, compressedFile.name);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}/upload`, true);
      xhr.timeout = 45000;
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && typeof onUploadProgress === 'function') {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onUploadProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof onUploadProgress === 'function') onUploadProgress(100);
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error('Respuesta inválida al subir la imagen.'));
          }
        } else {
          let message = `Error al subir imagen (HTTP ${xhr.status}).`;
          try {
            const parsed = JSON.parse(xhr.responseText);
            if (parsed?.error) message = parsed.error;
          } catch {
            // Mantener mensaje base
          }
          reject(new Error(message));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Error de red al subir la imagen al servidor local.'));
      };

      xhr.ontimeout = () => {
        reject(new Error('La subida tardó demasiado. Intenta nuevamente.'));
      };

      xhr.send(formData);
    });
  }

  assertSupabase();

  const extension = compressedFile.name?.split('.').pop() || 'jpg';
  const uniqueId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const filePath = `products/${uniqueId}.${extension}`;
  const bucket = STORE_CONFIG.storageBucket || 'product-images';

  if (typeof onUploadProgress === 'function') {
    onUploadProgress(25);
  }

  try {
    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(filePath, compressedFile, {
        contentType: compressedFile.type || 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      });

    if (uploadErr) {
      throw uploadErr;
    }

    if (typeof onUploadProgress === 'function') {
      onUploadProgress(100);
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return {
      imageUrl: publicUrlData?.publicUrl || '',
      imagePath: filePath,
    };
  } catch (err) {
    console.error('Error al subir imagen a Supabase Storage:', err);
    throw new Error(
      err?.message || 'Error de red al subir la imagen. Verifica tu conexión móvil.'
    );
  }
}

export async function deleteProductImage(imagePath) {
  if (!imagePath) return;

  if (isMysqlMode) {
    await mysqlRequest('/upload', {
      method: 'DELETE',
      body: JSON.stringify({ imagePath }),
    });
    return;
  }

  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.storage
    .from(STORE_CONFIG.storageBucket)
    .remove([imagePath]);
  if (error) throw error;
}

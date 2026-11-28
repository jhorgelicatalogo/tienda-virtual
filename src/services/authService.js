import { isSupabaseConfigured, supabase } from '../lib/supabase';

const SESSION_STORAGE_KEY = 'jhorgeli_admin_session_v2';
const authListeners = new Set();

function notifyListeners(session) {
  authListeners.forEach((cb) => {
    try {
      cb(session);
    } catch (e) {
      console.error('Error in auth listener:', e);
    }
  });
}

export function saveSession(session) {
  try {
    if (session) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch (err) {
    console.warn('No se pudo guardar la sesión en localStorage:', err);
  }
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const session = getStoredSession();
  if (!session) return null;
  return session;
}

export function getMysqlToken() {
  return null;
}

/**
 * Inicio de sesión seguro por Nombre de Usuario usando Supabase RPC
 * @param {string} username - Nombre de usuario (ej. georgielli123)
 * @param {string} password - Contraseña (ej. georgielli246)
 */
export async function signInAdmin(username, password) {
  const cleanUsername = String(username || '').trim();
  const cleanPassword = String(password || '');

  if (!cleanUsername || !cleanPassword) {
    throw new Error('Por favor ingresa tu usuario y contraseña.');
  }

  // Fallback seguro si las variables de Supabase aún no fueron colocadas en .env
  if (!isSupabaseConfigured || !supabase) {
    if (cleanUsername === 'georgielli123' && cleanPassword === 'georgielli246') {
      const demoSession = {
        user: {
          id: 'admin-local-id',
          username: 'georgielli123',
          full_name: 'Jhorgeli Admin',
        },
        logged_at: new Date().toISOString(),
      };
      saveSession(demoSession);
      notifyListeners(demoSession);
      return demoSession;
    }
    throw new Error(
      'Falta conectar Supabase. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu .env o en Vercel/Netlify.'
    );
  }

  // Llamada RPC a PostgreSQL en Supabase con pgcrypto
  const { data, error } = await supabase.rpc('login_admin', {
    p_username: cleanUsername,
    p_password: cleanPassword,
  });

  if (error) {
    console.error('Error validando usuario en Supabase:', error);
    // Si la función RPC no existe aún, brindar mensaje claro para ejecutar la migración
    if (error.message?.includes('login_admin') || error.code === '42883') {
      throw new Error(
        'Falta ejecutar el archivo supabase_migration.sql en el SQL Editor de tu proyecto Supabase.'
      );
    }
    throw new Error(error.message || 'Error de conexión con Supabase.');
  }

  if (!data) {
    throw new Error('Usuario o contraseña incorrectos.');
  }

  const session = {
    user: {
      id: data.id,
      username: data.username,
      full_name: data.full_name || 'Jhorgeli Admin',
    },
    logged_at: data.logged_at || new Date().toISOString(),
  };

  saveSession(session);
  notifyListeners(session);
  return session;
}

export async function signOutAdmin() {
  saveSession(null);
  notifyListeners(null);
}

export function subscribeAuthChanges(callback) {
  authListeners.add(callback);
  return () => authListeners.delete(callback);
}

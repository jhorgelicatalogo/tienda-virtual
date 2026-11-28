import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Sparkles, User } from 'lucide-react';
import { STORE_CONFIG } from '../../config/store';
import { isSupabaseConfigured } from '../../lib/supabase';
import { signInAdmin } from '../../services/authService';

export default function AdminLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const session = await signInAdmin(username, password);
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(session);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Usuario o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory px-4 py-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-taupe hover:text-rose-gold transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al catálogo
        </Link>

        <div className="rounded-3xl border border-dusty-border bg-cream/80 p-6 shadow-boutique sm:p-7">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dusty-border bg-ivory shadow-sm">
              <Sparkles className="h-5 w-5 text-rose-gold" />
            </div>
            <h1 className="mt-3 font-serif text-2xl font-bold tracking-[0.12em] text-charcoal">
              {STORE_CONFIG.name}
            </h1>
            <p className="mt-1 text-xs font-medium text-taupe">
              Panel de Administración Móvil
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mt-5 rounded-2xl border border-ambercream-border bg-ambercream-bg p-3.5 text-xs text-ambercream-text">
              <p className="font-bold">Modo Configuración Inicial</p>
              <p className="mt-1 leading-relaxed">
                Conecta tu proyecto de Supabase en las variables de entorno para sincronizar en la nube.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Usuario
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ingresa tu usuario"
                  className="h-12 w-full rounded-2xl border border-dusty-border bg-ivory pl-4 pr-10 text-sm text-charcoal shadow-sm transition placeholder:text-taupe/60 focus:border-rose-gold focus:outline-none focus:ring-2 focus:ring-rose-gold/20"
                />
                <User className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-charcoal">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="h-12 w-full rounded-2xl border border-dusty-border bg-ivory pl-4 pr-11 text-sm text-charcoal shadow-sm transition placeholder:text-taupe/60 focus:border-rose-gold focus:outline-none focus:ring-2 focus:ring-rose-gold/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-taupe hover:text-charcoal"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-2xl border border-soldrose-border bg-soldrose-bg px-3.5 py-2.5 text-xs font-medium text-soldrose-text">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-gold px-4 py-3 text-sm font-bold text-white shadow-boutique transition hover:bg-rose-gold-hover active:scale-[0.98] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './login-themes.css';

const readSavedTheme = (): 'esmeralda' | 'obsidiana' | 'aurora' => {
  try {
    const rawTheme = (localStorage.getItem('vendra_theme') || localStorage.getItem('theme') || '').toLowerCase();
    if (rawTheme === 'obsidiana' || rawTheme === 'aurora' || rawTheme === 'esmeralda') {
      return rawTheme;
    }
  } catch {
    // ignora acesso restrito ao localStorage
  }
  return 'esmeralda';
};

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<'esmeralda' | 'obsidiana' | 'aurora'>('esmeralda');
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setTheme(readSavedTheme());
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const success = await login(email.trim(), password);
      if (!success) {
        setError('Credenciais inválidas. Tente novamente.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Ocorreu um erro. Tente novamente.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={'vendra-login theme-' + theme}>
      <div className="login-pattern" aria-hidden="true">
        <svg viewBox="0 0 1440 840" preserveAspectRatio="xMidYMid slice">
          {theme === 'esmeralda' && <g>
            {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx="720" cy="420" rx={375 + i * 72} ry={220 + i * 35} transform="rotate(-20 720 420)" />)}
          </g>}
          {theme === 'obsidiana' && <g>
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-160 + i * 55} 840 L${350 + i * 70} 0 M${900 + i * 55} 840 L${1410 + i * 70} 0`} />)}
          </g>}
          {theme === 'aurora' && <g>
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M-80 ${160 + i * 72} C300 ${20 + i * 68} 430 ${600 + i * 34} 720 ${420 + i * 44} S1160 ${-80 + i * 72} 1520 ${180 + i * 60}`} />)}
          </g>}
        </svg>
      </div>
      <div className="login-center">
        <div className="login-center-brand" aria-label="Vendra">
          <svg viewBox="0 0 68 68" aria-hidden="true"><rect x="1" y="1" width="66" height="66" rx="20" />
            <path d="M11 20h13l10 23 11-23h13L39 57H28zM45 10h15l-5 6H41z" />
          </svg>
          <strong>Vendra</strong>
        </div>
        <div className="login-center-heading">
          <h1>Acesse sua loja</h1>
          <p>Gestão comercial em um só lugar.</p>
        </div>
        <form className="login-center-form" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              required
              autoComplete="username"
            />
          </div>
          <div>
            <label htmlFor="login-password">Senha</label>
            <div className="login-password-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Sua senha"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
              >
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="M3 3l18 18" />}
                </svg>
              </button>
            </div>
          </div>
          {error && <p role="alert" className="login-center-error">{error}</p>}
          <button type="submit" className="login-center-submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar na loja'} <span aria-hidden="true">→</span>
          </button>
        </form>
      </div>
      <footer className="login-center-footer"><span /> Vendra · Gestão comercial · <a href="/termos">Termos de Uso</a> · <a href="/privacidade">Privacidade</a></footer>
    </main>
  );
};
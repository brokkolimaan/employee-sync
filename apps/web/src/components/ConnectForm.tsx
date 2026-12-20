import { useState } from 'react';
import { connectPlatform } from '../api/client';

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export function ConnectForm({ onConnected }: { onConnected: () => void }) {
  const [baseUrl, setBaseUrl] = useState('https://platform.example.com');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [insecure, setInsecure] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);

  function validate() {
    const errs: Record<string, string> = {};
    if (!/^https?:\/\//i.test(baseUrl)) errs.baseUrl = 'Укажите протокол: http:// или https://';
    if (!username.includes('@')) errs.username = 'Введите логин в формате email';
    if (!password) errs.password = 'Введите пароль';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true); setError(''); setOk(false);
    try {
      await connectPlatform({ baseUrl, username, password, insecure });
      setOk(true); onConnected();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card card-narrow">
      <h2 style={{ textAlign: 'center', marginBottom: 16 }}>Подключение к платформе</h2>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <label htmlFor="baseUrl">
          <div style={{ marginBottom: 4, color: 'var(--text-muted)' }}>Адрес платформы</div>
          <input id="baseUrl" style={{ width: '100%' }} value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://platform.example.com" />
          {fieldErrors.baseUrl && <div className="field-error">{fieldErrors.baseUrl}</div>}
        </label>
        <label htmlFor="username">
          <div style={{ marginBottom: 4, color: 'var(--text-muted)' }}>Логин</div>
          <input id="username" style={{ width: '100%' }} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="testadmin@example.com" />
          {fieldErrors.username && <div className="field-error">{fieldErrors.username}</div>}
        </label>
        <label htmlFor="password">
          <div style={{ marginBottom: 4, color: 'var(--text-muted)' }}>Пароль</div>
          <div className="input-with-icon">
            <input id="password" style={{ width: '100%' }} type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="icon-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}>
              <EyeIcon open={showPassword} />
            </button>
          </div>
          {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={insecure} onChange={(e) => setInsecure(e.target.checked)} />
          <span>Игнорировать самоподписанный сертификат</span>
        </label>
        <button className="btn-primary" disabled={loading}>
          {loading ? 'Подключение…' : 'Подключиться'}
        </button>
      </form>
      {error && <div className="status-error" role="status" style={{ marginTop: 12, textAlign: 'center' }}>{error}</div>}
      {ok && <div className="status-ok" role="status" style={{ marginTop: 12, textAlign: 'center' }}>Подключено</div>}
    </div>
  );
}
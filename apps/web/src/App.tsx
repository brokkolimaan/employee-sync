import { useState, useEffect } from 'react';
import { ConnectForm } from './components/ConnectForm';
import { FileUpload } from './components/FileUpload';
import { DiffTable } from './components/DiffTable';
import { MappingTable } from './components/MappingTable';
import { fetchMapping, runMatch, runSync } from './api/client';

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

export default function App() {
  const [connected, setConnected] = useState(false);
  const [mapping, setMapping] = useState<any[]>([]);
  const [matchResult, setMatchResult] = useState<any>(null);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  async function refreshMapping() {
    setLoading(true);
    try { setMapping(await fetchMapping()); } finally { setLoading(false); }
  }

  async function handleMatch() {
    setLoading(true);
    try { setMatchResult(await runMatch(file)); setSyncResult(null); } finally { setLoading(false); }
  }

  async function handleSync() {
    setLoading(true);
    try { setSyncResult(await runSync(file)); await refreshMapping(); } finally { setLoading(false); }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 560, margin: '0 auto 24px' }}>
        <h1>Employee Sync Connector</h1>
        <button
          className="btn-secondary"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label="Переключить тему"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}
        >
          {theme === 'light' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>
      <ConnectForm onConnected={() => setConnected(true)} />
      {connected && (
        <>
          <FileUpload onFileSelected={setFile} />
          <div className="card">
            <h2>Синхронизация</h2>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn-secondary" onClick={handleMatch} disabled={loading || !file}>
                {loading ? 'Проверка…' : 'Проверить изменения'}
              </button>
              <button className="btn-primary" onClick={handleSync} disabled={loading || !file}>
                {loading ? 'Синхронизация…' : 'Применить изменения'}
              </button>
            </div>
            {matchResult && (
              <div role="status" style={{ marginTop: 12, display: 'grid', gap: 4 }}>
                <div>Найдено в системе: {matchResult.matched}</div>
                <div>Будет обновлено: {matchResult.updated}</div>
                <div>Новых: {matchResult.new}</div>
                <div>Отсутствуют в файле: {matchResult.missing}</div>
                <div>Конфликты: {matchResult.conflicts}</div>
              </div>
            )}
            {syncResult && (
              <div role="status" style={{ marginTop: 12, display: 'grid', gap: 4 }}>
                <div className="status-ok">Обновлено: {syncResult.updated}</div>
                <div>Новых: {syncResult.new}</div>
                {syncResult.errors.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div className="status-error" style={{ fontWeight: 500 }}>
                      Ошибок: {syncResult.errors.length}
                    </div>
                    <ul style={{ margin: '4px 0 0 16px', padding: 0, color: 'var(--danger)', fontSize: 12 }}>
                      {syncResult.errors.map((e: any, i: number) => (
                        <li key={i}>
                          <strong>{e.externalKey}</strong>: {e.error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          {matchResult?.results && <DiffTable results={matchResult.results} />}
          <MappingTable rows={mapping} />
          <button className="btn-secondary" onClick={refreshMapping} disabled={loading} style={{ marginTop: 8 }}>
            Обновить соответствия
          </button>
        </>
      )}
    </div>
  );
}
import { useState, useRef } from 'react';

export function FileUpload({ onFileSelected }: { onFileSelected: (file: File | null) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(f: File | null) {
    if (!f) return;
    if (!/\.(xlsx|xls)$/i.test(f.name)) {
      setStatus('error');
      setError('Файл должен быть .xlsx или .xls');
      return;
    }
    setFile(f);
    setStatus('uploading');
    setError('');
    onFileSelected(f);
    setTimeout(() => {
      setStatus('done');
    }, 300);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  }

  return (
    <div className="card">
      <h2>Загрузка нового Excel</h2>
      <div
        role="button"
        tabIndex={0}
        aria-label="Загрузить файл Excel"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        style={{
          marginTop: 12,
          border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 12,
          padding: 32,
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'rgba(37, 99, 235, 0.05)' : 'transparent',
          transition: 'border-color 0.15s, background 0.15s',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
        {status === 'uploading' ? (
          <div>
            <div className="spinner" style={{ margin: '0 auto 8px' }} />
            <div>Загрузка…</div>
          </div>
        ) : file ? (
          <div>
            <div style={{ fontWeight: 500 }}>{file.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
              {status === 'done' ? 'Файл загружен' : 'Нажмите, чтобы заменить файл'}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontWeight: 500 }}>Перетащите файл сюда</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
              или нажмите для выбора (.xlsx, .xls)
            </div>
          </div>
        )}
      </div>
      {error && <div className="status-error" role="status" style={{ marginTop: 8 }}>{error}</div>}
    </div>
  );
}
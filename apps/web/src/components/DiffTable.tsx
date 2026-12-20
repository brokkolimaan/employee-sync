interface Change { field: string; oldValue: string; newValue: string; }
interface MatchResult {
  status: 'matched' | 'new' | 'missing' | 'conflict';
  externalKey?: string;
  internalId?: number;
  changes?: Change[];
  employee?: any;
  reason?: string;
}

const FIELD_LABELS: Record<string, string> = {
  email: 'Email',
  fullName: 'ФИО',
  position: 'Должность',
  department: 'Отдел',
  group: 'Группа риска',
  language: 'Язык',
  marks: 'Метки',
  manager: 'Руководитель',
};

export function DiffTable({ results }: { results: MatchResult[] }) {
  if (!results.length) return null;

  return (
    <div className="card">
      <h2>Изменения</h2>
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table aria-label="Изменения сотрудников">
          <thead>
            <tr>
              <th scope="col">Статус</th>
              <th scope="col">Код физлица</th>
              <th scope="col">Поле</th>
              <th scope="col">Было</th>
              <th scope="col">Стало</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              if (r.status === 'matched') {
                if (!r.changes?.length) {
                  return (
                    <tr key={i}>
                      <td><span className="badge badge-added">Без изменений</span></td>
                      <td>{r.externalKey}</td><td>—</td><td>—</td><td>—</td>
                    </tr>
                  );
                }
                return r.changes.map((c, j) => (
                  <tr key={`${i}-${j}`}>
                    <td>{j === 0 ? <span className="badge badge-changed">Изменён</span> : ''}</td>
                    <td>{j === 0 ? r.externalKey : ''}</td>
                    <td>{FIELD_LABELS[c.field] ?? c.field}</td>
                    <td><span className="old-value">{c.oldValue || '—'}</span></td>
                    <td><span className="new-value">{c.newValue || '—'}</span></td>
                  </tr>
                ));
              }
              if (r.status === 'new') {
                return (
                  <tr key={i}>
                    <td><span className="badge badge-added">Новый</span></td>
                    <td>{r.employee?.externalKey}</td><td>—</td><td>—</td><td>{r.employee?.email}</td>
                  </tr>
                );
              }
              if (r.status === 'missing') {
                return (
                  <tr key={i}>
                    <td><span className="badge badge-missing">Отсутствует</span></td>
                    <td>{r.externalKey}</td><td>—</td><td>—</td><td>—</td>
                  </tr>
                );
              }
              if (r.status === 'conflict') {
                return (
                  <tr key={i}>
                    <td><span className="badge badge-conflict">Конфликт</span></td>
                    <td>{r.externalKey}</td><td colSpan={3}>{r.reason}</td>
                  </tr>
                );
              }
              return null;
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
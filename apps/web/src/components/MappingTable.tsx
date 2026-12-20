interface MappingRow {
  external_key: string;
  internal_id: number;
  last_email: string;
  last_sync: string;
}

export function MappingTable({ rows }: { rows: MappingRow[] }) {
  if (!rows.length) return null;
  return (
    <div className="card">
      <h2>Соответствие кодов физлиц внутренним ID</h2>
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table aria-label="Соответствие кодов физлиц внутренним ID">
          <thead>
            <tr>
              <th scope="col">Код физлица</th>
              <th scope="col">Внутренний ID</th>
              <th scope="col">Последний email</th>
              <th scope="col">Последний синк</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.external_key}>
                <td>{r.external_key}</td>
                <td>{r.internal_id}</td>
                <td>{r.last_email}</td>
                <td>{new Date(r.last_sync).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
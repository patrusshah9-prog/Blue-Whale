export interface AdminTableColumn<T> {
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export interface AdminTableColumn<T> {
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export default function AdminTable<T extends { id: string }>({
  columns,
  rows,
  emptyMessage = "No records found.",
}: {
  columns: AdminTableColumn<T>[];
  rows: T[];
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="card w-full max-w-full py-12 text-center text-sm text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="card w-full max-w-full min-w-0 overflow-hidden">
      <div className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain">
        <table className="min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-base-600 text-gray-400">
              {columns.map((col) => (
                <th
                  key={col.header}
                  className={
                    "whitespace-nowrap px-4 py-3 font-medium " +
                    (col.className ?? "")
                  }
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-base-700/60 last:border-0 hover:bg-base-700/30"
              >
                {columns.map((col) => (
                  <td
                    key={col.header}
                    className={
                      "whitespace-nowrap px-4 py-3 align-middle text-gray-200 " +
                      (col.className ?? "")
                    }
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

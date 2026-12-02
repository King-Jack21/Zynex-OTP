import type { ReactNode } from "react";

export interface AdminColumn<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

interface AdminTableProps<T extends object> {
  columns: AdminColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText?: string;
}

export default function AdminTable<T extends object>({ columns, rows, rowKey, emptyText = "Belum ada data." }: AdminTableProps<T>) {
  return (
    <div className="overflow-x-auto neo-table">
      <table className="w-full min-w-[640px]">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="neo-th">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="neo-td text-center font-bold py-8">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={rowKey(row)} className={idx % 2 === 0 ? "bg-white hover:bg-biru_muda/30" : "bg-krem_foto hover:bg-biru_muda/30"}>
                {columns.map((col) => (
                  <td key={col.key} className={`neo-td ${col.className ?? ""}`}>
                    {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "-")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export interface DatasetInfo { id: number; name: string; jumlah: number; updated_at: string }
export interface HistoryItem { id: number; filename: string; total: number; kanwil: number; pusat: number; created_at: string }
export interface Notice { kind: 'ok' | 'error' | 'info'; text: string }
/** Permintaan konfirmasi sebelum aksi yang tidak bisa dibatalkan */
export interface Confirm { title: string; text: string; okLabel: string; danger?: boolean; onOk: () => void | Promise<void> }

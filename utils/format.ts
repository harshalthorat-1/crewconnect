import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { FulfillmentRecord } from '@/types/crewconnect';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function pluralizeRole(role: string, count: number): string {
  if (count === 1) return role;
  if (role.toLowerCase().endsWith('staff')) return role;
  if (role.toLowerCase().endsWith('s')) return `${role}es`;
  return `${role}s`;
}

export function formatRequiredDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) return 'Immediate';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

export function formatCompactDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatHistoryStatement(
  record: FulfillmentRecord,
  viewerCompanyId: string | undefined,
  requesterName: string,
  supplierName: string
): string {
  const roleLabel = pluralizeRole(record.designationName, record.quantity);
  if (viewerCompanyId && viewerCompanyId === record.requesterCompanyId) {
    return `Received ${record.quantity} ${roleLabel} from ${supplierName}.`;
  }
  if (viewerCompanyId && viewerCompanyId === record.supplierCompanyId) {
    return `Shared ${record.quantity} ${roleLabel} with ${requesterName}.`;
  }
  return `${supplierName} shared ${record.quantity} ${roleLabel} with ${requesterName}.`;
}

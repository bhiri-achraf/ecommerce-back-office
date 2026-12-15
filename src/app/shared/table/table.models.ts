import { HttpParams } from '@angular/common/http';
import { IconName } from '../icon/icon.component';

/** One page of a list, as the backend sends it (PageResponse in Spring). */
export interface Page<T> {
  items: T[];
  page: number; // from 0
  size: number;
  totalItems: number;
  totalPages: number;
}

/** What every paged request sends, on top of its own filters. */
export interface PageQuery {
  page: number;
  size: number;
  sort: string | null; // "label,asc"
  search: string;
}

export interface SortState {
  key: string;
  dir: 'asc' | 'desc';
}

export interface TableColumn {
  key: string; // matches <ng-template appCell="key">
  label: string;
  sortable?: boolean;
  align?: 'start' | 'end';
  /** extra classes on the th and every td, e.g. 'max-lg:hidden' to drop it on small screens */
  class?: string;
  /** leave the column out, e.g. "Status" when the status filter already says it */
  hidden?: boolean;
}

export type StatTone = 'pink' | 'blue' | 'green' | 'violet' | 'amber';

export interface StatCard {
  label: string;
  value: number | string | null | undefined; // null/undefined: still loading
  icon: IconName;
  tone: StatTone;
  hint?: string;
}

/** {search: '', status: null, page: 0} -> ?page=0 : empty values are not sent */
export function toParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

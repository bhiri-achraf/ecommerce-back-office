import { Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, of, switchMap } from 'rxjs';

/**
 * The numbers for the stat cards: loaded once, then again after each change made in the table
 * (a delete, an approve…). null while loading or when the request failed.
 * Call it in a field of a component.
 */
export function statsFor<S>(
  table: { changes: Signal<number> },
  load: () => Observable<S>,
): Signal<S | null> {
  return toSignal(
    toObservable(table.changes).pipe(switchMap(() => load().pipe(catchError(() => of(null))))),
    { initialValue: null },
  );
}

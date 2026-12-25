import { useContext } from 'react';
import { stableContext } from '@/lib/stable-context';

/** Only library shells, View controls and List menus subscribe to Minimal.
 * Ordinary cards keep their existing data/preferences subscription and change via CSS. */
export const LibraryMinimalContext = stableContext<boolean | undefined>('workspace.libraryMinimal', undefined);
export function useLibraryMinimal(fallback?: boolean) {
  return useContext(LibraryMinimalContext) ?? fallback ?? false;
}
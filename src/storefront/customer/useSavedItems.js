import React from 'react';
import {vfToggleSavedId} from './saved-items.js';

// Routed pages share the session's saved list. Standalone previews use their own sample list.
export function useSavedItems(getStore, previewIds = []) {
  const [localIds, setLocalIds] = React.useState(previewIds);
  // Event handlers may run again before React commits the change.
  const latestLocalIds = React.useRef(previewIds);
  const store = getStore();
  return {
    ids: store ? store.saved : localIds,
    readIds() {
      const currentStore = getStore();
      return currentStore ? currentStore.saved : latestLocalIds.current;
    },
    toggle(id) {
      const currentStore = getStore();
      if (currentStore) {
        currentStore.toggleSave(id);
        return;
      }
      const next = vfToggleSavedId(latestLocalIds.current, id);
      latestLocalIds.current = next;
      setLocalIds(next);
    }
  };
}

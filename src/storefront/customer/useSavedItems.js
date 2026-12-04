import React from 'react';
import {vfToggleSavedId} from './saved-items.js';

// Routed pages share the session's saved list. Standalone previews use their own sample list.
export function useSavedItems(store, previewIds = []) {
  const [localIds, setLocalIds] = React.useState(previewIds);
  // Event handlers may run again before React commits the change.
  const latestLocalIds = React.useRef(previewIds);
  return {
    ids: store ? store.saved : localIds,
    readIds() {
      return store ? store.saved : latestLocalIds.current;
    },
    toggle(id) {
      if (store) {
        store.toggleSave(id);
        return;
      }
      const next = vfToggleSavedId(latestLocalIds.current, id);
      latestLocalIds.current = next;
      setLocalIds(next);
    }
  };
}

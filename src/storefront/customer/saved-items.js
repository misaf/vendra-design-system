export function vfToggleSavedId(ids, id) {
  return ids.includes(id) ? ids.filter(saved => saved !== id) : [...ids, id];
}

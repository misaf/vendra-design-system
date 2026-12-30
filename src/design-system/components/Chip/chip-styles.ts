// A single binary state does not need the variant runtime in this small standalone control.
const base =
  'ag-chip tw:component:inline-flex tw:component:items-center tw:component:gap-2 tw:component:h-control-sm tw:component:px-4 tw:component:rounded-control tw:component:border-hair tw:component:border-solid tw:component:font-body tw:component:text-sm tw:component:cursor-pointer tw:component:whitespace-nowrap tw:component:shrink-0';
const selectedClasses =
  'ag-chip--selected tw:component:bg-surface-strong tw:component:border-surface-strong tw:component:text-on-strong';
const outlinedClasses =
  'tw:component:bg-transparent tw:component:text-body tw:component:border-input';

export function chipClasses(selected: boolean, className = '') {
  return `${base} ${selected ? selectedClasses : outlinedClasses} ${className}`.trim();
}

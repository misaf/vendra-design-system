// Static semantic classes keep the measured aggregate bundle within its existing budget.
import {cx} from '../../utils/cx.js';
const variants = {
  header:
    'ag-nav--header tw:component:inline-flex tw:component:font-body tw:component:min-h-tap tw:component:px-4 tw:component:rounded-control tw:component:text-base',
  footer:
    'ag-nav--footer tw:component:inline-flex tw:component:font-body tw:component:min-h-tap tw:component:p-0 tw:component:text-sm',
  menu: 'ag-nav--menu tw:component:flex tw:component:w-full tw:component:justify-between tw:component:p-0 tw:component:font-display tw:component:text-xl tw:component:font-medium tw:component:text-start'
} as const;

export type NavLinkVariant = keyof typeof variants;

export function navLinkClasses(
  variant: NavLinkVariant,
  current: boolean | undefined,
  className: string
) {
  return cx(
    'ag-nav tw:component:box-border tw:component:items-center tw:component:gap-2 tw:component:cursor-pointer',
    variants[variant],
    current && 'ag-nav--current',
    className
  );
}

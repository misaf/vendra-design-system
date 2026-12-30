import {tv} from 'tailwind-variants/lite';

export const quantityStyles = tv({
  base: 'ag-qty tw:component:inline-flex tw:component:items-center tw:component:border-hair tw:component:border-solid tw:component:border-input tw:component:rounded-control tw:component:font-body',
  variants: {
    size: {
      sm: 'ag-qty--sm tw:component:h-[calc(var(--control-h-sm)-2px)]',
      md: 'tw:component:h-tap'
    }
  },
  defaultVariants: {size: 'md'}
});

export const quantityButton =
  'tw:component:h-full tw:component:bg-transparent tw:component:grid tw:component:place-items-center tw:component:cursor-pointer tw:component:text-body tw:component:rounded-control';
export const quantityValue =
  'ag-qty__val tw:component:p-0 tw:component:bg-transparent tw:component:text-center tw:component:text-inherit';

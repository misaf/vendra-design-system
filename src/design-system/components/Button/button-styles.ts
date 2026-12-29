import {tv} from 'tailwind-variants/lite';

export const buttonVariants = tv({
  base: 'ag-btn tw:component:box-border tw:component:inline-flex tw:component:items-center tw:component:justify-center tw:component:gap-2 tw:component:font-body tw:component:font-medium tw:component:tracking-button tw:component:border-solid tw:component:border-hair tw:component:rounded-control tw:component:cursor-pointer tw:component:whitespace-nowrap tw:component:no-underline tw:component:[text-transform:var(--button-case)]',
  variants: {
    variant: {
      primary:
        'ag-btn--primary tw:component:border-transparent tw:component:bg-action tw:component:text-on-action tw:component:control-hover:bg-action-hover tw:component:control-pressed:bg-action-press',
      secondary:
        'ag-btn--secondary tw:component:bg-transparent tw:component:text-body tw:component:border-strong tw:component:control-hover:bg-surface-strong tw:component:control-hover:border-surface-strong tw:component:control-hover:text-on-strong',
      soft: 'ag-btn--soft tw:component:border-transparent tw:component:bg-accent-soft tw:component:text-on-soft tw:component:control-hover:bg-accent-soft-hover',
      ghost:
        'ag-btn--ghost tw:component:border-transparent tw:component:bg-transparent tw:component:text-body tw:component:control-hover:bg-surface-hover'
    },
    size: {
      sm: 'ag-btn--sm tw:component:h-control-sm tw:component:px-4 tw:component:text-sm',
      md: 'ag-btn--md tw:component:h-control-md tw:component:px-5 tw:component:text-base',
      lg: 'ag-btn--lg tw:component:h-control-lg tw:component:px-6 tw:component:text-md'
    },
    block: {true: 'ag-btn--block tw:component:w-full'},
    loading: {true: 'ag-btn--loading tw:component:relative'},
    disabledLink: {true: 'ag-btn--disabled tw:component:pointer-events-none'}
  },
  defaultVariants: {variant: 'primary', size: 'md'}
});

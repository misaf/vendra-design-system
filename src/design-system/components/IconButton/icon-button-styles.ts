import {tv} from 'tailwind-variants/lite';

export const iconButtonVariants = tv({
  base: 'ag-iconbtn tw:component:box-border tw:component:inline-grid tw:component:place-items-center tw:component:rounded-pill tw:component:border-solid tw:component:border-hair tw:component:cursor-pointer tw:component:p-0 tw:component:relative tw:component:no-underline',
  variants: {
    variant: {
      ghost: 'ag-iconbtn--ghost tw:component:bg-transparent',
      secondary: 'ag-iconbtn--secondary tw:component:bg-transparent',
      raised: 'ag-iconbtn--raised tw:component:bg-raised tw:component:shadow-sm'
    },
    size: {
      sm: 'ag-iconbtn--sm tw:component:size-control-xs',
      md: 'ag-iconbtn--md tw:component:size-tap',
      lg: 'ag-iconbtn--lg tw:component:size-control-icon-lg'
    },
    inverse: {true: 'ag-iconbtn--inverse'},
    active: {true: 'ag-iconbtn--active'},
    tone: {
      normal: 'tw:component:text-body',
      inverse: 'tw:component:text-on-inverse',
      active: 'tw:component:text-accent'
    },
    edge: {
      normal: 'tw:component:border-transparent',
      secondary: 'tw:component:border-subtle tw:component:control-hover:border-strong',
      inverse: 'tw:component:border-inverse-edge tw:component:control-hover:border-inverse-quiet'
    },
    hover: {
      normal: 'tw:component:control-hover:bg-surface-hover',
      raised: 'tw:component:control-hover:bg-sunken',
      inverse: 'tw:component:control-hover:bg-inverse-hover'
    },
    disabledLink: {true: 'tw:component:pointer-events-none'}
  },
  defaultVariants: {variant: 'ghost', size: 'md', tone: 'normal', edge: 'normal', hover: 'normal'}
});

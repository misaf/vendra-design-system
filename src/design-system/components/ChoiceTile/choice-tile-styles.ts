import {tv} from 'tailwind-variants/lite';

export const choiceTileStyles = tv({
  slots: {
    base: 'ag-choice tw:component:flex tw:component:flex-col tw:component:items-start tw:component:justify-center tw:component:gap-[2px] tw:component:box-border tw:component:py-2 tw:component:border-hair tw:component:border-solid tw:component:border-input tw:component:rounded-md tw:component:bg-card tw:component:text-body tw:component:font-body tw:component:text-start tw:component:leading-[normal] tw:component:cursor-pointer',
    label: 'ag-choice__label tw:component:font-medium tw:component:tabular-nums',
    description: 'ag-choice__desc tw:component:text-xs tw:component:text-quiet'
  },
  variants: {
    size: {
      sm: {
        base: 'ag-choice--sm tw:component:min-h-tap tw:component:px-3',
        label: 'tw:component:text-sm'
      },
      md: {
        base: 'ag-choice--md tw:component:min-h-control-lg tw:component:px-4',
        label: 'tw:component:text-base'
      }
    }
  },
  defaultVariants: {size: 'md'}
});

import {
  PlacesMap,
  type PlacesMapProps
} from '../../src/design-system/components/PlacesMap/PlacesMap.tsx';
import {
  LocationPicker,
  type LocationPickerProps
} from '../../src/storefront/delivery/components/LocationPicker/LocationPicker.tsx';
import {
  TrustSeal,
  type TrustSealProps
} from '../../src/storefront/shell/components/TrustSeal/TrustSeal.tsx';
import {
  Accordion,
  Dialog,
  Tooltip,
  Alert,
  EmptyState,
  ErrorBoundary,
  ErrorSummary,
  OfflineNotice,
  Toast,
  ToastQueue,
  ToastRegion,
  Picture,
  ArchFrame,
  Carousel,
  Gallery,
  Lightbox,
  Price,
  Meter,
  AnnouncementBar,
  BottomTabBar
} from '../../src/design-system/index.js';
import {Tabs} from '../../src/design-system/components/Tabs/Tabs.tsx';
import {Stepper} from '../../src/design-system/components/Stepper/Stepper.tsx';
import {SectionHeader} from '../../src/design-system/components/SectionHeader/SectionHeader.tsx';
import {Breadcrumb} from '../../src/design-system/components/Breadcrumb/Breadcrumb.tsx';
import {
  LanguageSwitch,
  type LanguageSwitchProps
} from '../../src/storefront/shell/components/LanguageSwitch/LanguageSwitch.tsx';
import type {
  AnnouncementBarProps,
  BottomTabBarProps,
  BottomTabItem,
  PriceProps,
  MeterProps,
  Photo,
  SnapScrollerHandle,
  SnapScrollerState,
  SnapScrollerProps,
  GalleryProps,
  LightboxProps,
  LightboxItem,
  PictureProps,
  ArchFrameProps,
  ToastContent,
  ToastProps,
  ToastRegionProps,
  AccordionProps,
  AccordionItem,
  DialogProps,
  TooltipProps,
  AlertProps,
  EmptyStateProps,
  ErrorBoundaryProps,
  ErrorSummaryProps,
  OfflineNoticeProps,
  BadgeProps,
  IconProps,
  VendraProviderProps,
  BreadcrumbItem,
  BreadcrumbProps,
  CardProps,
  ChipProps,
  DetailListProps,
  DetailListRow,
  MenuListProps,
  LiveRegionProps,
  LoadMoreProps,
  NavLinkProps,
  PaginationProps,
  SectionHeaderProps,
  TabItem,
  TabsProps,
  StepperProps,
  StepperStep,
  SkeletonProps,
  SpinnerProps,
  SkipLinkProps
} from '../../src/design-system/index.js';
import {SkipLink} from '../../src/design-system/components/SkipLink/SkipLink.tsx';
import {LiveRegion} from '../../src/design-system/components/LiveRegion/LiveRegion.tsx';
import {
  Pagination,
  paginationRange
} from '../../src/design-system/components/Pagination/Pagination.tsx';
import {LoadMore} from '../../src/design-system/components/LoadMore/LoadMore.tsx';
import {Badge} from '../../src/design-system/components/Badge/Badge.tsx';
import {Card} from '../../src/design-system/components/Card/Card.tsx';
import {NavLink} from '../../src/design-system/components/NavLink/NavLink.tsx';
import {MenuList} from '../../src/design-system/components/MenuList/MenuList.tsx';
import {DetailList} from '../../src/design-system/components/DetailList/DetailList.tsx';
import {Skeleton} from '../../src/design-system/components/Skeleton/Skeleton.tsx';
import {Spinner} from '../../src/design-system/components/Spinner/Spinner.tsx';
import {Chip} from '../../src/design-system/components/Chip/Chip.tsx';
import {
  RangeSlider,
  type RangeSliderProps
} from '../../src/design-system/components/RangeSlider/RangeSlider.tsx';
import {
  QuantityInput,
  type QuantityStepperProps
} from '../../src/design-system/components/QuantityInput/QuantityInput.tsx';
import {
  FilterBar,
  type FilterBarProps
} from '../../src/storefront/catalog/shop/components/FilterBar/FilterBar.tsx';
import {ResendCode} from '../../src/storefront/customer/sign-in/components/ResendCode/ResendCode.tsx';
import {
  DatePicker,
  type YearlyDate
} from '../../src/design-system/components/DatePicker/DatePicker.tsx';
import {Select, type SelectOption} from '../../src/design-system/components/Select/Select.tsx';
import {Switch} from '../../src/design-system/components/Switch/Switch.tsx';
import {ChoiceGroup} from '../../src/design-system/components/ChoiceGroup/ChoiceGroup.tsx';
import {ChoiceTile} from '../../src/design-system/components/ChoiceTile/ChoiceTile.tsx';
import {Checkbox} from '../../src/design-system/components/Checkbox/Checkbox.tsx';
import {Radio} from '../../src/design-system/components/Radio/Radio.tsx';
import {RadioGroup} from '../../src/design-system/components/RadioGroup/RadioGroup.tsx';
import {Input} from '../../src/design-system/components/Input/Input.tsx';
import {SearchField} from '../../src/design-system/components/SearchField/SearchField.tsx';
import {PhoneInput} from '../../src/design-system/components/PhoneInput/PhoneInput.tsx';
import {FieldMessage} from '../../src/design-system/components/Field/Field.tsx';
import {createRef} from 'react';
import {IconButton} from '../../src/design-system/components/IconButton/IconButton.tsx';
import {Button} from '../../src/design-system/components/Button/Button.tsx';
import {ProductCard} from '../../src/storefront/catalog/components/ProductCard/ProductCard.tsx';
import {Icon} from '../../src/design-system/components/Icon/Icon.tsx';
import {VendraProvider} from '../../src/design-system/components/VendraProvider/VendraProvider.tsx';
import {commerce, type Totals} from '../../src/design-system/gallery/commerce-adapter.js';

export const App = () => (
  <VendraProvider locale="fa-IR">
    <Button>خرید</Button>
    <ProductCard name="VF-9FA2KE" price="۲٬۲۰۰٬۰۰۰ تومان" />
  </VendraProvider>
);

// @ts-expect-error Invalid component variants must remain rejected by the native definition.
export const invalid = <Button variant="unknown" />;
// @ts-expect-error Unknown icon-button size is rejected by inferred variants.
export const invalidIcon = <IconButton icon="heart" label="Save" size="tiny" />;
// @ts-expect-error IconButton requires an accessible label.
export const missingLabel = <IconButton icon="heart" />;
export const typedActions = (
  <>
    <Button
      ref={createRef<HTMLButtonElement>()}
      type="submit"
      form="form"
      loading
      aria-describedby="status"
    >
      Send
    </Button>
    <IconButton
      ref={createRef<HTMLAnchorElement>()}
      href="/shop"
      icon="bag"
      label="Bag"
      disabled
      className="custom"
    />
  </>
);

declare const totals: Totals;
const labels = {
  sub: 'Subtotal',
  discount: 'Discount',
  fee: 'Delivery',
  free: 'Free',
  total: 'Total'
};
commerce.summaryRows(
  totals,
  '',
  {...labels, balanceDiscount: 'Balance discount · {percent}%'},
  String
);
// @ts-expect-error Summary callers must supply localized balance discount wording.
commerce.summaryRows(totals, '', labels, String);

export const typedFields = (
  <>
    <Input
      ref={createRef<HTMLInputElement>()}
      name="email"
      type="email"
      onChange={value => value.toUpperCase()}
    />
    <Input ref={createRef<HTMLTextAreaElement>()} multiline rows={4} label="Message" />
    <SearchField ref={createRef<HTMLInputElement>()} onSubmit={value => value.trim()} />
    <PhoneInput
      ref={createRef<HTMLInputElement>()}
      onChange={(typed, parsed) => `${typed} ${parsed.number} ${parsed.mobile}`}
    />
    <FieldMessage id="error" ref={createRef<HTMLSpanElement>()} error>
      Required
    </FieldMessage>
  </>
);
// @ts-expect-error Text fields accept string values.
export const invalidField = <Input value={23} />;
// @ts-expect-error Phone input only renders a native input.
export const invalidPhone = <PhoneInput multiline />;
// @ts-expect-error Search keeps the search input type.
export const invalidSearch = <SearchField type="email" />;

export const typedSelection = (
  <>
    <Checkbox
      ref={createRef<HTMLInputElement>()}
      checked
      name="consent"
      value={1}
      onChange={checked => checked.valueOf()}
    />
    <RadioGroup
      ref={createRef<HTMLFieldSetElement>()}
      legend="Choice"
      value={null}
      onChange={value => value.trim()}
    >
      <Radio ref={createRef<HTMLInputElement>()} value="one" label="One" />
    </RadioGroup>
  </>
);
// @ts-expect-error Radio values are strings.
export const invalidRadio = <Radio value={7} />;
// @ts-expect-error Group values must be string or null.
export const invalidRadioGroup = <RadioGroup value={7}>{null}</RadioGroup>;
// @ts-expect-error Checkbox change callbacks receive boolean state.
export const invalidCheckbox = <Checkbox onChange={(value: string) => value.trim()} />;

export const typedChoices = (
  <ChoiceGroup
    ref={createRef<HTMLFieldSetElement>()}
    legend="Size"
    columns={2}
    value={null}
    onChange={value => value.trim()}
  >
    <ChoiceTile ref={createRef<HTMLInputElement>()} label="Small" value="small" size="sm" />
    <ChoiceTile label="Large" value="large" />
  </ChoiceGroup>
);
// @ts-expect-error Only the supported tile size variants are accepted.
export const invalidChoiceSize = <ChoiceTile label="Small" value="small" size="xs" />;
// @ts-expect-error Choice tiles require labels.
export const missingChoiceLabel = <ChoiceTile value="small" />;
// @ts-expect-error Grid columns are numeric.
export const invalidChoiceColumns = <ChoiceGroup columns="3">{null}</ChoiceGroup>;

export const typedSwitch = (
  <Switch
    ref={createRef<HTMLInputElement>()}
    checked
    name="stock"
    value={1}
    onChange={checked => checked.valueOf()}
  />
);
// @ts-expect-error Switch change callbacks receive boolean state.
export const invalidSwitch = <Switch onChange={(value: string) => value.trim()} />;

export const typedSelectOption: SelectOption = {value: 'city', label: 'City', disabled: false};
export const typedSelect = (
  <Select
    ref={createRef<HTMLButtonElement>()}
    options={['Tehran', typedSelectOption]}
    value=""
    name="city"
    autoComplete="address-level2"
    onChange={value => value.trim()}
  />
);
// @ts-expect-error Select values must be strings.
export const invalidSelect = <Select options={[{value: 1, label: 'One'}]} />;
// @ts-expect-error Select exposes a single string-selected value.
export const invalidSelectValue = <Select options={['One']} value={['One']} />;

export const recurringDate: YearlyDate = {cal: 'j', m: 12, d: 29};
export const typedDatePicker = (
  <DatePicker
    ref={createRef<HTMLFieldSetElement>()}
    value="2026-10-08"
    onChange={value => (typeof value === 'string' ? value.trim() : value.m)}
    calendar="g"
    onCalendarChange={value => value.toUpperCase()}
  />
);
export const typedYearlyDatePicker = <DatePicker yearly value={recurringDate} />;
// @ts-expect-error Calendar must be Gregorian or Jalali.
export const invalidCalendar = <DatePicker calendar="h" />;
// @ts-expect-error Date values must be ISO strings or yearly date objects.
export const invalidDateValue = <DatePicker value={42} />;

export const typedResendCode = (
  <ResendCode
    ref={createRef<HTMLDivElement>()}
    seconds={90}
    resendLabel="Resend"
    onResend={() => {}}
  />
);
// @ts-expect-error Countdown duration is a number of seconds.
export const invalidResendCode = <ResendCode seconds="90" />;

export const quantityProps: QuantityStepperProps = {
  size: 'sm',
  value: 2,
  onChange: value => value.toFixed(),
  ref: createRef<HTMLInputElement>()
};
export const typedQuantity = <QuantityInput {...quantityProps} />;
// @ts-expect-error Only the supported quantity size variants are accepted.
export const invalidQuantitySize = <QuantityInput size="lg" />;
// @ts-expect-error Quantity values must be numeric.
export const invalidQuantityValue = <QuantityInput value="2" />;

export const rangeProps: RangeSliderProps = {
  value: [20, 80],
  min: 0,
  max: 100,
  onChange: value => (Array.isArray(value) ? value[0].toFixed() : value.toFixed()),
  ref: createRef<HTMLDivElement>()
};
export const typedRange = <RangeSlider {...rangeProps} />;
export const typedSingle = (
  <RangeSlider range={false} defaultValue={5} formatValue={value => value.toFixed()} />
);
// @ts-expect-error A range accepts exactly two numeric endpoints.
export const invalidRangeValue = <RangeSlider value={[1, 2, 3]} />;
// @ts-expect-error Slider values are numeric.
export const invalidSingleValue = <RangeSlider range={false} value="5" />;

export const filterBarProps: FilterBarProps = {
  ref: createRef<HTMLDivElement>(),
  filters: [{id: 'stock', label: 'In stock', onRemove() {}}],
  onClearAll() {},
  clearAllLabel: 'Reset'
};
export const typedFilterBar = <FilterBar {...filterBarProps} />;
// @ts-expect-error Each active filter requires a removal callback.
export const invalidFilterBar = <FilterBar filters={[{label: 'Stock'}]} />;
// @ts-expect-error Filter labels are strings.
export const invalidFilterLabel = <FilterBar filters={[{label: 1, onRemove() {}}]} />;

export const chipProps: ChipProps = {
  selected: true,
  ref: createRef<HTMLButtonElement>(),
  onClick() {}
};
export const typedChip = <Chip {...chipProps} aria-describedby="filter-hint" data-test="chip" />;
// @ts-expect-error Selection is boolean.
export const invalidChipSelection = <Chip selected="true" />;
// @ts-expect-error The ref targets a button.
export const invalidChipRef = <Chip ref={createRef<HTMLDivElement>()} />;

export const badgeProps: BadgeProps = {
  tone: 'success',
  ref: createRef<HTMLSpanElement>(),
  'data-status': 'ready'
};
export const typedBadge = <Badge {...badgeProps} aria-describedby="status-hint" />;
// @ts-expect-error Unknown badge tones remain rejected.
export const invalidBadge = <Badge tone="unknown" />;

export const cardProps: CardProps = {
  variant: 'raised',
  padding: '1rem',
  ref: createRef<HTMLDivElement>(),
  'data-test': 'card'
};
export const typedCard = <Card {...cardProps} aria-describedby="card-description" />;
// @ts-expect-error Unknown surface variants are rejected.
export const invalidCardVariant = <Card variant="unknown" />;
// @ts-expect-error Padding is a CSS length or number.
export const invalidCardPadding = <Card padding={true} />;

export const detailRow: DetailListRow = {icon: 'truck', label: <span>Delivery</span>, value: 42};
export const detailListProps: DetailListProps = {
  rows: [detailRow, null, false],
  ref: createRef<HTMLDListElement>(),
  'data-test': 'details'
};
export const typedDetailList = (
  <DetailList {...detailListProps} aria-describedby="details-description" />
);
// @ts-expect-error Each nonempty row requires a value.
export const invalidDetailRow = <DetailList rows={[{label: 'Missing value'}]} />;
// @ts-expect-error Empty rows are false or null.
export const invalidDetailList = <DetailList rows={[true]} />;

export const skeletonProps: SkeletonProps = {
  shape: 'circle',
  width: '2rem',
  height: 32,
  ref: createRef<HTMLElement>(),
  'data-test': 'skeleton'
};
export const typedSkeleton = <Skeleton {...skeletonProps} />;
// @ts-expect-error Unknown placeholder shapes remain rejected.
export const invalidSkeletonShape = <Skeleton shape="unknown" />;
// @ts-expect-error Dynamic dimensions are CSS lengths or numbers.
export const invalidSkeletonDimension = <Skeleton width={true} />;

export const spinnerProps: SpinnerProps = {
  size: 16,
  decorative: true,
  ref: createRef<HTMLSpanElement>(),
  'data-test': 'spinner'
};
export const typedSpinner = <Spinner {...spinnerProps} />;
// @ts-expect-error Spinner size is numeric.
export const invalidSpinnerSize = <Spinner size="large" />;
// @ts-expect-error Decorative mode is boolean.
export const invalidSpinnerDecorative = <Spinner decorative="true" />;

export const languageSwitchProps: LanguageSwitchProps = {
  value: 'fa',
  options: [{id: 'fa', label: 'فا'}],
  onChange: id => id.toUpperCase(),
  'data-test': 'locale'
};
export const typedLanguageSwitch = <LanguageSwitch {...languageSwitchProps} />;
// @ts-expect-error locale ids must be strings
export const invalidLanguageSwitch = <LanguageSwitch options={[{id: 1, label: 'FA'}]} />;

export const menuListProps: MenuListProps = {
  title: <em>Account</em>,
  label: 'Account pages',
  children: [
    <a key="orders" href="#orders">
      Orders
    </a>,
    null,
    false
  ],
  ref: createRef<HTMLElement>(),
  'data-test': 'menu'
};
export const typedMenuList = <MenuList {...menuListProps} aria-describedby="menu-description" />;
// @ts-expect-error Menu labels are strings.
export const invalidMenuLabel = <MenuList label={1}>Orders</MenuList>;

export const navLinkProps: NavLinkProps = {
  variant: 'menu',
  current: true,
  href: '/shop',
  children: 'Shop',
  ref: createRef<HTMLAnchorElement>(),
  'data-test': 'nav-link'
};
export const typedNavLink = <NavLink {...navLinkProps} aria-describedby="nav-description" />;
export const typedNavAction = (
  <NavLink ref={createRef<HTMLButtonElement>()} onClick={event => event.preventDefault()}>
    Open
  </NavLink>
);
// @ts-expect-error Unknown navigation styles are rejected.
export const invalidNavVariant = <NavLink variant="unknown">Shop</NavLink>;
// @ts-expect-error Current-page state is boolean.
export const invalidNavCurrent = <NavLink current="true">Shop</NavLink>;

export const skipLinkProps: SkipLinkProps = {
  children: 'Skip to content',
  href: '#main',
  ref: createRef<HTMLAnchorElement>(),
  onClick: event => event.currentTarget.focus(),
  'data-test': 'skip'
};
export const typedSkipLink = <SkipLink {...skipLinkProps} aria-describedby="description" />;
// @ts-expect-error SkipLink requires a localized label.
export const invalidSkipLink = <SkipLink href="#main" />;
// @ts-expect-error SkipLink forwards a native anchor ref.
export const invalidSkipLinkRef = <SkipLink ref={createRef<HTMLButtonElement>()}>Skip</SkipLink>;

export const liveRegionProps: LiveRegionProps = {
  politeness: 'assertive',
  atomic: false,
  ref: createRef<HTMLDivElement>(),
  'aria-relevant': 'additions text',
  'data-test': 'live-region'
};
export const typedLiveRegion = <LiveRegion {...liveRegionProps} />;
// @ts-expect-error LiveRegion only supports polite or assertive announcements.
export const invalidPoliteness = <LiveRegion politeness="off" />;
// @ts-expect-error Atomic announcements use a boolean.
export const invalidAtomic = <LiveRegion atomic="true" />;
// @ts-expect-error LiveRegion forwards a native div ref.
export const invalidLiveRegionRef = <LiveRegion ref={createRef<HTMLAnchorElement>()} />;

export const loadMoreProps: LoadMoreProps = {
  shown: 4,
  total: 6,
  status: <span>Showing 4 of 6</span>,
  label: 'Show more',
  href: '?page=2',
  onClick: event => event.preventDefault(),
  ref: createRef<HTMLDivElement>(),
  'data-test': 'paging'
};
export const typedLoadMore = <LoadMore {...loadMoreProps} />;
// @ts-expect-error LoadMore counts are numeric.
export const invalidLoadMoreCount = <LoadMore {...loadMoreProps} shown="4" />;
export const invalidLoadMoreRef = (
  // @ts-expect-error LoadMore uses a native div ref.
  <LoadMore {...loadMoreProps} ref={createRef<HTMLAnchorElement>()} />
);

export const paginationProps: PaginationProps = {
  page: 1,
  pageCount: 9,
  href: page => `?page=${page}`,
  onChange: page => page.toFixed(),
  ref: createRef<HTMLElement>(),
  'data-test': 'pagination'
};
export const typedPagination = <Pagination {...paginationProps} />;
export const typedPaginationRange: (number | null)[] = paginationRange(5, 10, 2);
// @ts-expect-error Pagination counts are numeric.
export const invalidPaginationCount = <Pagination {...paginationProps} pageCount="9" />;
export const invalidPaginationCallback = (
  // @ts-expect-error Pagination callbacks receive the page number.
  <Pagination {...paginationProps} onChange={(page: string) => page} />
);

export const breadcrumbItem: BreadcrumbItem = {
  label: <span>Shop</span>,
  href: '/shop',
  onClick: event => event.preventDefault()
};
export const breadcrumbProps: BreadcrumbProps = {
  items: [breadcrumbItem, {label: 'Current'}],
  ref: createRef<HTMLElement>(),
  'data-test': 'breadcrumb'
};
export const typedBreadcrumb = <Breadcrumb {...breadcrumbProps} />;
// @ts-expect-error Breadcrumb hrefs are URLs.
export const invalidBreadcrumbHref = <Breadcrumb items={[{label: 'Shop', href: 3}]} />;
export const invalidBreadcrumbCallback = (
  // @ts-expect-error Breadcrumb callbacks receive mouse events.
  <Breadcrumb items={[{label: 'Shop', onClick: (event: string) => event}]} />
);

export const sectionHeaderProps: SectionHeaderProps = {
  title: <span>New</span>,
  accent: 'arrivals',
  level: 'h3',
  action: <Button href="/shop">Shop</Button>,
  ref: createRef<HTMLDivElement>(),
  onNext: () => {},
  'data-test': 'section-header'
};
export const typedSectionHeader = <SectionHeader {...sectionHeaderProps} />;
// @ts-expect-error SectionHeader supports h1 through h3.
export const invalidSectionHeaderLevel = <SectionHeader title="New" level="h4" />;
// @ts-expect-error SectionHeader requires a title.
export const invalidSectionHeaderTitle = <SectionHeader />;
export const invalidSectionHeaderRef = (
  // @ts-expect-error SectionHeader forwards a native div ref.
  <SectionHeader title="New" ref={createRef<HTMLAnchorElement>()} />
);

const stepperSteps: StepperStep[] = [{label: <strong>Delivery</strong>, number: '۲'}];
export const stepperProps: StepperProps = {
  steps: stepperSteps,
  current: 0,
  ref: createRef<HTMLElement>(),
  formatNumber: number => number.toLocaleString('fa-IR'),
  captionFormat: (number, total, label) => (
    <span>
      {number}/{total} {label}
    </span>
  ),
  onStepClick: index => index.toFixed(),
  'aria-describedby': 'details'
};
export const typedStepper = <Stepper {...stepperProps} compact />;
// @ts-expect-error The current step is a numeric index.
export const invalidStepperCurrent = <Stepper steps={stepperSteps} current="0" />;
// @ts-expect-error Pre-localized step numbers are strings.
export const invalidStepperNumber: StepperStep = {label: 'Delivery', number: 2};
export const invalidStepperCallback = (
  // @ts-expect-error Completed step callbacks receive a numeric index.
  <Stepper steps={stepperSteps} current={0} onStepClick={(index: string) => index} />
);

const tabItems: TabItem[] = [{id: 'orders', label: <strong>Orders</strong>}];
export const tabsProps: TabsProps = {
  items: tabItems,
  defaultValue: 'orders',
  variant: 'pill',
  label: 'Account',
  className: 'tabs',
  listClassName: 'wrapper',
  panelClassName: 'panel',
  onChange: id => id.toUpperCase(),
  ref: element => {
    element?.focus();
  }
};
export const typedTabs = <Tabs {...tabsProps}>Orders</Tabs>;
// @ts-expect-error Tabs only supports underline and pill variants.
export const invalidTabsVariant = <Tabs items={tabItems} variant="outline" />;
// @ts-expect-error Tab IDs are strings.
export const invalidTabItem: TabItem = {id: 1, label: 'Orders'};
export const invalidTabsCallback = (
  // @ts-expect-error Selection callback receives a string ID.
  <Tabs items={tabItems} onChange={(id: number) => id} />
);

const iconProps: IconProps = {
  name: 'heart',
  size: '1em',
  ref: createRef<HTMLSpanElement>(),
  'aria-describedby': 'description'
};
const providerProps: VendraProviderProps = {
  locale: 'fa-IR',
  density: 'tv',
  navigate: path => {
    void path;
  },
  useHref: href => '/base' + href,
  onEvent: event => {
    void event.event;
  }
};
export const typedFoundation = (
  <VendraProvider {...providerProps}>
    <Icon {...iconProps} />
  </VendraProvider>
);
// @ts-expect-error Icon requires a glyph name.
export const missingGlyph = <Icon />;
// @ts-expect-error Icon size is a pixel number or CSS length.
export const invalidGlyphSize = <Icon name="heart" size={false} />;
// @ts-expect-error Only supported density values are accepted.
export const invalidProviderDensity = <VendraProvider density="large" />;

const feedbackAlert: AlertProps = {
  tone: 'warning',
  title: <strong>Notice</strong>,
  ref: createRef<HTMLDivElement>(),
  onClose: () => {},
  icon: false
};
const feedbackEmpty: EmptyStateProps = {
  title: 'Empty',
  headingLevel: 3,
  actions: <Button>Retry</Button>
};
const feedbackBoundary: ErrorBoundaryProps = {
  fallback: ({error, retry}) => <button onClick={retry}>{String(error)}</button>,
  onError: (error, info) => {
    void error;
    void info.componentStack;
  }
};
const feedbackSummary: ErrorSummaryProps = {
  errors: [{text: <strong>Required</strong>, target: 'name'}],
  ref: createRef<HTMLDivElement>(),
  autoFocus: true
};
const feedbackOffline: OfflineNoticeProps = {
  backFor: 2000,
  offlineText: 'Offline',
  ref: createRef<HTMLDivElement>()
};
export const typedFeedback = (
  <ErrorBoundary {...feedbackBoundary}>
    <Alert {...feedbackAlert} />
    <EmptyState {...feedbackEmpty} />
    <ErrorSummary {...feedbackSummary} />
    <OfflineNotice {...feedbackOffline} />
  </ErrorBoundary>
);
// @ts-expect-error Alert only accepts the supported semantic tones.
export const invalidAlertTone = <Alert tone="critical" />;
// @ts-expect-error EmptyState only supports h1 through h4.
export const invalidEmptyHeading = <EmptyState title="Empty" headingLevel={5} />;
// @ts-expect-error ErrorSummary links require a target ID.
export const invalidErrorTarget = <ErrorSummary errors={[{text: 'Required'}]} />;
// @ts-expect-error OfflineNotice duration is numeric.
export const invalidOfflineDuration = <OfflineNotice backFor="2000" />;
// @ts-expect-error ErrorBoundary reports unknown thrown values.
export const invalidBoundaryCallback = <ErrorBoundary onError={(error: Error) => void error} />;

const disclosureItem: AccordionItem = {id: 'care', title: 'Care', content: 'Water'};
const disclosureProps: AccordionProps = {
  items: [disclosureItem],
  value: null,
  onChange: ids => ids.map(String),
  ref: {current: null}
};
const dialogProps: DialogProps = {
  open: true,
  placement: 'start',
  maxWidth: 280,
  ref: {current: null}
};
const tooltipProps: TooltipProps = {
  content: 'Help',
  placement: 'bottom',
  children: <button>Help</button>,
  ref: {current: null}
};
export const interactiveSurfaces = (
  <>
    <Accordion {...disclosureProps} />
    <Dialog {...dialogProps} />
    <Tooltip {...tooltipProps} />
  </>
);
// @ts-expect-error Disclosure ids must be strings.
export const invalidDisclosure = <Accordion items={[]} value={42} />;
// @ts-expect-error Only center and start are supported.
export const invalidDialog = <Dialog open placement="end" />;
export const invalidTooltip = (
  // @ts-expect-error Only top and bottom are supported.
  <Tooltip content="Help" placement="left">
    <button>Help</button>
  </Tooltip>
);

const notification: ToastContent = {
  title: 'Saved',
  tone: 'success',
  action: {label: 'Undo', onClick: event => event.preventDefault()}
};
const toastProps: ToastProps = {
  ...notification,
  ref: createRef<HTMLDivElement>(),
  closeLabel: 'Dismiss'
};
const notifications = new ToastQueue({maxVisibleToasts: 1});
notifications.add(notification, {timeout: 50, onClose: () => {}});
const regionProps: ToastRegionProps = {
  queue: notifications,
  label: 'Notifications',
  ref: createRef<HTMLDivElement>()
};
export const typedNotifications = (
  <>
    <Toast {...toastProps} />
    <ToastRegion {...regionProps} />
  </>
);
// @ts-expect-error Toast only accepts the supported semantic tones.
export const invalidToastTone = <Toast title="Saved" tone="critical" />;
// @ts-expect-error Notification content requires a title.
notifications.add({message: 'Missing title'});
// @ts-expect-error A queue is required.
export const invalidToastRegion = <ToastRegion label="Notifications" />;

const responsivePhoto: Photo = {
  src: '/photo.jpg',
  fallbackSrc: '/fallback.jpg',
  sources: [{type: 'image/webp', srcSet: '/photo.webp 480w'}]
};
const pictureProps: PictureProps = {
  image: responsivePhoto,
  ref: createRef<HTMLImageElement>(),
  onLoad: event => event.currentTarget.decode()
};
const frameProps: ArchFrameProps = {
  src: responsivePhoto,
  shape: 'soft',
  ratio: 'fill',
  minHeight: 120,
  ref: createRef<HTMLDivElement>()
};
export const typedImages = (
  <>
    <Picture {...pictureProps} />
    <ArchFrame {...frameProps} />
  </>
);
// @ts-expect-error A photo object requires a source.
export const invalidPhoto = <Picture image={{alt: 'Missing source'}} />;
// @ts-expect-error Only supported frame shapes are accepted.
export const invalidFrame = <ArchFrame shape="triangle" />;

const scrollRef = createRef<SnapScrollerHandle>();
const scrollProps: SnapScrollerProps<{id: number; title: string}> = {
  label: 'New arrivals',
  items: [{id: 1, title: 'Rose'}],
  renderItem: item => item.title,
  onScrollStateChange: (state: SnapScrollerState) => void state.canNext
};
const galleryProps: GalleryProps = {
  images: ['/photo.jpg', responsivePhoto],
  ref: createRef<HTMLDivElement>(),
  onIndexChange: index => index.toFixed()
};
const viewerItem: LightboxItem = {id: 1, images: galleryProps.images};
const viewerProps: LightboxProps = {
  items: [viewerItem],
  index: null,
  ref: createRef<HTMLElement>(),
  actions: (item, index) => `${item.id}: ${index}`
};
export const typedMedia = (
  <>
    <Carousel {...scrollProps} ref={scrollRef} />
    <Carousel label="Numbers" items={[1, 2]} renderItem={item => item.toFixed()} />
    <Gallery {...galleryProps} />
    <Lightbox {...viewerProps} />
  </>
);
// @ts-expect-error Carousel exposes an imperative scroller handle.
export const invalidScrollRef = <Carousel label="Items" ref={createRef<HTMLDivElement>()} />;
export const invalidScrollItem = (
  // @ts-expect-error The renderer receives the inferred item type.
  <Carousel label="Items" items={[1]} renderItem={item => item.title} />
);
// @ts-expect-error Gallery uses the shared Photo contract.
export const invalidGallery = <Gallery images={[{alt: 'Missing source'}]} />;
// @ts-expect-error Each viewer item requires a stable id.
export const invalidViewer = <Lightbox items={[{images: []}]} index={0} />;

const priceProps: PriceProps = {
  value: '1,000',
  compareAt: '1,200',
  size: 'sm',
  ref: createRef<HTMLSpanElement>()
};
const meterProps: MeterProps = {
  value: 3,
  minValue: 1,
  maxValue: 5,
  label: 'Target',
  ref: createRef<HTMLDivElement>()
};
export const typedValues = (
  <>
    <Price {...priceProps} />
    <Meter {...meterProps} />
  </>
);
// @ts-expect-error Price supports the documented sizes.
export const invalidPriceSize = <Price value="1,000" size="xl" />;
// @ts-expect-error Meter measures numeric values.
export const invalidMeterValue = <Meter value="3" />;

const noticeProps: AnnouncementBarProps = {
  children: 'News',
  onClose: () => {},
  ref: createRef<HTMLDivElement>()
};
const tabItem: BottomTabItem = {
  id: 'bag',
  icon: 'shopping-bag',
  label: 'Bag',
  count: '۲',
  href: '/bag/'
};
const barProps: BottomTabBarProps = {items: [tabItem], ref: createRef<HTMLElement>()};
const sealProps: TrustSealProps = {
  kind: 'enamad',
  href: 'https://issuer.example/',
  image: null,
  ref: createRef<HTMLAnchorElement>()
};
export const typedShell = (
  <>
    <AnnouncementBar {...noticeProps} />
    <BottomTabBar {...barProps} />
    <TrustSeal {...sealProps} />
  </>
);
// @ts-expect-error The announcement needs content.
export const invalidAnnouncement = <AnnouncementBar />;
// @ts-expect-error Each destination requires an id.
export const invalidBottomTab = <BottomTabBar items={[{icon: 'house', label: 'Home'}]} />;
// @ts-expect-error The issuer link is required.
export const invalidSeal = <TrustSeal kind="enamad" />;

const mapProps: PlacesMapProps<import('leaflet').DivIcon> = {
  id: 'places',
  label: 'Places',
  center: [35, 50],
  tiles: {url: 'data:,', attribution: ''},
  loadLeaflet: () => import('leaflet'),
  places: [{id: 'home', title: 'Open home', label: 'Home', location: {lat: 35, lng: 50}}]
};
const pickerProps: LocationPickerProps = {
  ...mapProps,
  onChange: point => {
    point.lat.toFixed(6);
  }
};
export const mapTypes = (
  <>
    <PlacesMap
      {...mapProps}
      ref={element => {
        element?.focus();
      }}
    />
    <LocationPicker {...pickerProps} compact />
  </>
);
// @ts-expect-error map coordinates are numeric
export const invalidMapCoordinate = <PlacesMap {...mapProps} center={['35', 50]} />;
export const invalidPickerCallback = (
  // @ts-expect-error location callbacks produce coordinates
  <LocationPicker {...pickerProps} onChange={(value: string) => value} />
);

import {CategoryCard} from '../../src/storefront/catalog/components/CategoryCard/CategoryCard.tsx';
import {StockStatus} from '../../src/storefront/catalog/components/StockStatus/StockStatus.tsx';
import {BlogCard} from '../../src/storefront/content/journal/components/BlogCard/BlogCard.tsx';

export const catalogAndJournalCards = (
  <>
    <ProductCard
      name="۱۲۳"
      nameKind="title"
      price="۱۰۰ تومان"
      stock={{status: 'low', count: 2}}
      ref={createRef<HTMLDivElement>()}
    />
    <CategoryCard label="Roses" frame="circle" href="/shop" ref={createRef<HTMLAnchorElement>()} />
    <CategoryCard label="Roses" onClick={() => {}} ref={createRef<HTMLButtonElement>()} />
    <StockStatus stock={{status: 'soon', date: null}} ref={createRef<HTMLSpanElement>()} />
    <BlogCard title="Journal" layout="wide" headingLevel={2} ref={createRef<HTMLElement>()} />
  </>
);
// @ts-expect-error Prices are formatted by the catalog provider.
export const numericCardPrice = <ProductCard name="Rose" price={42} />;
// @ts-expect-error A low-stock result requires a count.
export const missingStockCount = <StockStatus stock={{status: 'low'}} />;
// @ts-expect-error The category frame is a closed union.
export const invalidCategoryFrame = <CategoryCard label="Roses" frame="square" />;
// @ts-expect-error The journal heading is limited to the supported levels.
export const invalidBlogHeading = <BlogCard title="Journal" headingLevel={1} />;

import {AddressCard} from '../../src/storefront/customer/account/components/AddressCard/AddressCard.tsx';
import {ReminderRow} from '../../src/storefront/customer/account/components/ReminderRow/ReminderRow.tsx';
import {CodeInput} from '../../src/storefront/customer/sign-in/components/CodeInput/CodeInput.tsx';

export const customerComponents = (
  <>
    <AddressCard
      label="Home"
      line="Street"
      ref={createRef<HTMLDivElement>()}
      labels={{edit: 'Edit {name}'}}
      onEdit={() => {}}
    />
    <ReminderRow
      name="Sara"
      day="12"
      month="Mehr"
      occasion="Birthday"
      channel="wa"
      ref={createRef<HTMLDivElement>()}
      onToggle={checked => {
        const value: boolean = checked;
        void value;
      }}
    />
    <CodeInput
      label="PIN"
      value="1234"
      length={4}
      webOtp={false}
      ref={createRef<HTMLInputElement>()}
      onChange={code => {
        const value: string = code;
        void value;
      }}
    />
  </>
);
// @ts-expect-error Verification uses a single-line input.
export const invalidCodeInput = <CodeInput label="Code" multiline />;
export const invalidReminderChannel = (
  // @ts-expect-error Reminder channels are SMS or WhatsApp.
  <ReminderRow name="Sara" day="12" month="Mehr" occasion="Birthday" channel="email" />
);

import {LineItem} from '../../src/storefront/cart/components/LineItem/LineItem.tsx';
import {OrderSummary} from '../../src/storefront/pricing/components/OrderSummary/OrderSummary.tsx';
import {OrderTimeline} from '../../src/storefront/orders/tracking/components/OrderTimeline/OrderTimeline.tsx';
import {PromoCodeField} from '../../src/storefront/pricing/components/PromoCodeField/PromoCodeField.tsx';

export const commerceComponents = (
  <>
    <LineItem
      name="Rose"
      price="100 Toman"
      quantity={1}
      quantityMax={2}
      ref={createRef<HTMLDivElement>()}
      onQuantityChange={n => {
        const quantity: number = n;
        void quantity;
      }}
    />
    <OrderSummary
      titleAs="h3"
      lines={[
        {name: 'Rose', href: '/shop', onClick: event => event.preventDefault(), total: '100 Toman'}
      ]}
      ref={createRef<HTMLElement>()}
    />
    <OrderTimeline
      steps={[{label: 'Placed', time: '09:12'}]}
      status="done"
      ref={createRef<HTMLOListElement>()}
    />
    <PromoCodeField
      value="CODE"
      onApply={code => {
        const value: string = code;
        void value;
      }}
      ref={createRef<HTMLDivElement>()}
    />
  </>
);
// @ts-expect-error Line prices are preformatted.
export const invalidLinePrice = <LineItem name="Rose" price={100} />;
// @ts-expect-error Only the supported timeline states are accepted.
export const invalidTimelineStatus = <OrderTimeline steps={[]} status="unknown" />;
// @ts-expect-error Promo changes return strings.
export const invalidPromoChange = <PromoCodeField onChange={(value: number) => void value} />;
// @ts-expect-error Only supported headings are accepted.
export const invalidSummaryTitle = <OrderSummary lines={[]} titleAs="h1" />;

import {PaymentCard} from '../../src/storefront/checkout/components/PaymentCard/PaymentCard.tsx';
import {PaymentStatus} from '../../src/storefront/checkout/components/PaymentStatus/PaymentStatus.tsx';
export const paymentComponents = (
  <>
    <PaymentCard
      cardNumber="1234"
      onCopy={digits => digits.toUpperCase()}
      ref={createRef<HTMLDivElement>()}
    />
    <PaymentStatus status="pending" headingLevel={4} ref={createRef<HTMLDivElement>()} />
  </>
);
// @ts-expect-error PaymentCard requires raw digits as a string.
export const invalidCardNumber = <PaymentCard cardNumber={1234} />;
// @ts-expect-error PaymentStatus only accepts the existing payment states.
export const invalidPaymentState = <PaymentStatus status="unknown" />;
export const invalidPaymentRedirect = (
  // @ts-expect-error Redirects use GET or POST.
  <PaymentStatus status="redirecting" redirect={{url: '/bank', method: 'PUT'}} />
);

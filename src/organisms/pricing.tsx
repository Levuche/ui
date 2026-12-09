'use client';

import { useId, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { ItemHead, subHeading, type HeadingTag } from '../molecules/item-head';
import { ItemList } from '../molecules/item-list';
import { Segmented } from '../molecules/segmented';
import { yearlySaving } from '../molecules/price';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import { useControllableState } from '../system/state';
import type { SellProps } from '../molecules/sell-button';
import type { ItemSell, SellState } from '../system/sell';
import { MembershipTier } from './offers';
import { WORDS_EN } from '../system/words/en';
import { usePageLocale, usePageWords } from '../system/page-words';
import { filled } from '../system/filled';
import {
  PLAN_LAYOUT,
  PLAN_MIN_WIDTH,
  itemLayout,
  type ItemLayoutProps,
} from '../system/item-layout';

/** How often a plan is paid for. */
export type BillingPeriod = 'monthly' | 'yearly';

/** One plan in a PricingTable. A yearly price turns the switch on. */
export type Plan = {
  name: string;
  /** As "₹299". */
  price: string;
  /** The yearly price, as "₹2,999". */
  yearlyPrice?: string;
  was?: string;
  perks: ReactNode[];
  /** Where the plan is bought. Not needed with `sell`. */
  href?: string;
  /** Where the yearly plan is bought, when it isn't `href`. */
  yearlyHref?: string;
  /** The creator's item sold at the monthly price. */
  sell?: ItemSell;
  /**
   * The item sold at the yearly price. Left out, the yearly price sells
   * nothing rather than the monthly item.
   */
  yearlySell?: ItemSell;
  /** Where this plan's sale stands, from the app. */
  sellState?: SellState;
  /** The monthly item's buy page, from the app (see SellProps.buyHref). */
  buyHref?: string;
  /** The yearly item's buy page, from the app. */
  yearlyBuyHref?: string;
  /** Outlined in the button colour, with `featuredLabel`. */
  featured?: boolean;
  featuredLabel?: string;
  /** A small tilted label over the plan's top corner, such as "Best value". */
  ribbon?: string;
  buttonLabel?: string;
};

export type PricingTableLabels = {
  billing: string;
  monthly: string;
  yearly: string;
  /**
   * Shown beside Yearly, such as "Save 20%". Left out, `yearlySave` with
   * the least any plan saves by paying yearly, when the prices say.
   */
  yearlyNote?: ReactNode;
  /** {n} is the percent saved. */
  yearlySave: string;
  month: string;
  year: string;
};

export const PRICING_TABLE_LABELS: PricingTableLabels = WORDS_EN.pricingTable;

/**
 * Two to four plans side by side, each a MembershipCard. When any plan has
 * a yearly price, a Monthly / Yearly switch shows the prices for each; the
 * app can own the switch with `period` and `onPeriodChange`.
 */
export function PricingTable({
  plans,
  title,
  detail,
  period,
  defaultPeriod = 'monthly',
  onPeriodChange,
  labels,
  cardTone = 'surface',
  headingAs = 'h2',
  newTab,
  sponsored,
  nofollow,
  opens,
  sellLabels,
  renderBuy,
  saveLabel,
  itemLayout: as,
  perPhone,
  perTablet,
  perComputer,
  peek,
  arrows,
  dots,
  ...root
}: BlockRootProps &
  ItemLayoutProps &
  LinkBehavior &
  Pick<SellProps, 'sellLabels' | 'renderBuy'> & {
    /** With `was`, what the visitor saves ("Save {amount}"); null hides it. */
    saveLabel?: string | null;
    plans: Plan[];
    title?: ReactNode;
    detail?: ReactNode;
    period?: BillingPeriod;
    defaultPeriod?: BillingPeriod;
    onPeriodChange?: (period: BillingPeriod) => void;
    labels?: Partial<PricingTableLabels>;
    /** The plans' own tone. */
    cardTone?: BlockRootProps['tone'];
    headingAs?: HeadingTag;
  }) {
  const words = usePageWords('pricingTable', labels);
  const locale = usePageLocale();
  // What every yearly plan saves at least, so the note is true for each.
  const savings = plans.map((plan) =>
    plan.yearlyPrice ? yearlySaving(plan.price, plan.yearlyPrice) : undefined
  );
  const leastSaving = savings.some((saving) => saving === null)
    ? null
    : Math.min(...savings.filter((saving): saving is number => saving != null));
  const yearlyNote =
    words.yearlyNote ??
    (leastSaving !== null && Number.isFinite(leastSaving)
      ? words.yearlySave.replace(
          '{n}',
          new Intl.NumberFormat(locale ?? 'en-US').format(leastSaving)
        )
      : undefined);
  const noteEdit = words.yearlyNote ? 'labels.yearlyNote' : 'labels.yearlySave';
  const name = useId();
  const [shown, setShown] = useControllableState({
    value: period,
    defaultValue: defaultPeriod,
    onChange: onPeriodChange,
  });
  const hasYearly = plans.some((plan) => plan.yearlyPrice);
  const yearly = hasYearly && shown === 'yearly';
  // Left alone, as many to a row on a computer as there are plans (2 to 4).
  const layout = itemLayout(
    { itemLayout: as, perPhone, perTablet, perComputer, peek, arrows, dots },
    {
      ...PLAN_LAYOUT,
      computer: Math.min(4, Math.max(2, plans.length)) as 2 | 3 | 4,
    }
  );
  const planHeading = subHeading(headingAs);
  return (
    <Block name="pricing-table" {...root}>
      {filled(title) ? (
        <ItemHead
          title={title}
          detail={detail}
          headingAs={headingAs}
          edit={{ title: 'title', detail: 'detail' }}
        />
      ) : null}
      {hasYearly ? (
        <Segmented
          legend={
            <span data-part="label" {...editable('labels.billing')}>
              {words.billing}
            </span>
          }
          name={name}
          value={shown}
          onChange={setShown}
          className="self-center"
          options={[
            {
              value: 'monthly',
              label: (
                <span data-part="label" {...editable('labels.monthly')}>
                  {words.monthly}
                </span>
              ),
            },
            {
              value: 'yearly',
              label: (
                <span data-part="label" {...editable('labels.yearly')}>
                  {words.yearly}
                </span>
              ),
              note: yearlyNote ? (
                <span data-part="detail" {...editable(noteEdit)}>
                  {yearlyNote}
                </span>
              ) : undefined,
            },
          ]}
        />
      ) : null}
      <ItemList
        layout={layout}
        name={typeof title === 'string' ? title : undefined}
        gap={1}
        minWidth={PLAN_MIN_WIDTH}
      >
        {plans.map((plan, i) => {
          const useYear = yearly && plan.yearlyPrice;
          const at = (part: string) => editPath('plans', i, part);
          return (
            <MembershipTier
              saveLabel={saveLabel}
              key={plan.name}
              title={plan.name}
              price={useYear ? plan.yearlyPrice! : plan.price}
              was={useYear ? undefined : plan.was}
              period={useYear ? words.year : words.month}
              perks={plan.perks}
              href={useYear ? (plan.yearlyHref ?? plan.href) : plan.href}
              sell={useYear ? plan.yearlySell : plan.sell}
              sellState={plan.sellState}
              sellLabels={sellLabels}
              buyHref={useYear ? plan.yearlyBuyHref : plan.buyHref}
              renderBuy={renderBuy}
              featured={plan.featured}
              featuredLabel={plan.featuredLabel}
              ribbon={plan.ribbon}
              buttonLabel={plan.buttonLabel}
              headingAs={planHeading}
              tone={cardTone}
              newTab={newTab}
              sponsored={sponsored}
              nofollow={nofollow}
              opens={opens}
              edit={{
                title: at('name'),
                price: at(useYear ? 'yearlyPrice' : 'price'),
                was: at('was'),
                period: useYear ? 'labels.year' : 'labels.month',
                perks: at('perks'),
                buttonLabel: at('buttonLabel'),
                featuredLabel: at('featuredLabel'),
                ribbon: at('ribbon'),
                href: at(useYear && plan.yearlyHref ? 'yearlyHref' : 'href'),
                sell: at(useYear && plan.yearlySell ? 'yearlySell' : 'sell'),
              }}
            />
          );
        })}
      </ItemList>
    </Block>
  );
}

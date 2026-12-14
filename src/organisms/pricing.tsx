import { useId, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { ItemHead, subHeading, type HeadingTag } from '../molecules/item-head';
import { ItemList } from '../molecules/item-list';
import { Segmented } from '../molecules/segmented';
import { yearlySaving, yearlySavingFromAmounts } from '../molecules/price';
import { editable, editPath } from '../system/edit';
import type { LinkBehavior } from '../system/href';
import type { SellProps } from '../molecules/sell-button';
import type { ItemSell, SellState } from '../system/sell';
import { MembershipTier, type TierPeriod } from './offers';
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
  /** Where the yearly item's sale stands, when it isn't `sellState`. */
  yearlySellState?: SellState;
  /**
   * The monthly and yearly prices in minor units, from the app, so the
   * saving is worked out from numbers rather than the price text.
   */
  amount?: number;
  yearlyAmount?: number;
  /** The app's words for a free start, under the monthly price. */
  trialLine?: string;
  /** The app's words for how the monthly plan renews. */
  renewsLine?: string;
  /** The same two lines for the yearly price. */
  yearlyTrialLine?: string;
  yearlyRenewsLine?: string;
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
 * a yearly price, a Monthly / Yearly switch shows the prices for each. Both
 * periods are in the page and CSS shows the one picked, so the switch works
 * with no script (ui#199); the app can own it with `period` and
 * `onPeriodChange`.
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
    plan.yearlyPrice
      ? plan.amount !== undefined && plan.yearlyAmount !== undefined
        ? yearlySavingFromAmounts(plan.amount, plan.yearlyAmount)
        : yearlySaving(plan.price, plan.yearlyPrice)
      : undefined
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
  const hasYearly = plans.some((plan) => filled(plan.yearlyPrice));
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
          value={period}
          defaultValue={defaultPeriod}
          onChange={onPeriodChange}
          data-period-switch=""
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
          const at = (part: string) => editPath('plans', i, part);
          const monthly: TierPeriod = {
            price: plan.price,
            was: plan.was,
            period: words.month,
            href: plan.href,
            sell: plan.sell,
            sellState: plan.sellState,
            buyHref: plan.buyHref,
            trialLine: plan.trialLine,
            renewsLine: plan.renewsLine,
            edit: {
              price: at('price'),
              was: at('was'),
              period: 'labels.month',
              href: at('href'),
              sell: at('sell'),
            },
          };
          const yearly: TierPeriod | undefined = filled(plan.yearlyPrice)
            ? {
                price: plan.yearlyPrice,
                period: words.year,
                href: plan.yearlyHref ?? plan.href,
                sell: plan.yearlySell,
                sellState: plan.yearlySellState ?? plan.sellState,
                buyHref: plan.yearlyBuyHref,
                trialLine: plan.yearlyTrialLine,
                renewsLine: plan.yearlyRenewsLine,
                edit: {
                  price: at('yearlyPrice'),
                  period: 'labels.year',
                  href: at(plan.yearlyHref ? 'yearlyHref' : 'href'),
                  sell: at(plan.yearlySell ? 'yearlySell' : 'sell'),
                },
              }
            : undefined;
          return (
            <MembershipTier
              saveLabel={saveLabel}
              key={plan.name}
              title={plan.name}
              {...monthly}
              periods={yearly ? { monthly, yearly } : undefined}
              perks={plan.perks}
              sellLabels={sellLabels}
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
                ...monthly.edit,
                perks: at('perks'),
                buttonLabel: at('buttonLabel'),
                featuredLabel: at('featuredLabel'),
                ribbon: at('ribbon'),
              }}
            />
          );
        })}
      </ItemList>
    </Block>
  );
}

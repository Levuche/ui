'use client';

import { useId, useState, type FormEventHandler, type ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteButton } from '../atoms/button';
import { HeartIcon } from '../atoms/icons';
import { SiteInput } from '../atoms/input';
import { editable, editPath } from '../system/edit';
import type { FormStatus } from '../system/state';
import { ChoiceChips } from '../molecules/choice-chips';
import { FormNotice } from '../molecules/form-notice';
import { SellField } from '../molecules/sell-button';
import type { ItemSell } from '../system/sell';
import { usePageWords } from '../system/page-words';
import { filled } from '../system/filled';

/** The words a tip jar shows. */
export type TipJarLabels = {
  other: string;
  sent: ReactNode;
  error: ReactNode;
};

/** The props of the tip jar as a form (see TipJarForm). */
export type TipJarFormProps = Parameters<typeof TipJarForm>[0];

/**
 * The tip jar as a form, for a page that runs a script (the app's own pages
 * and the editor's preview): preset amounts to pick, or any other amount.
 * The form sends `amount` (a whole number) to `action`, or hands it to
 * `onSubmit`. `status` is how the payment went. With `sell` (a
 * pay-what-you-want item), the form also sends it as `sell`; the app adds
 * the amount in minor units. A creator's page draws TipJar's links instead.
 */
export function TipJarForm({
  title: titleProp,
  detail,
  icon,
  amounts = [3, 5, 10],
  defaultAmount,
  currency = '$',
  allowOther = true,
  buttonLabel: buttonLabelProp,
  labels,
  status = 'idle',
  onSubmit,
  action,
  sell,
  ...root
}: BlockRootProps & {
  /** The pay-what-you-want item the tip buys through BuildBase. */
  sell?: ItemSell;
  title?: ReactNode;
  detail?: ReactNode;
  /** Beside the title; a heart by default, `null` for none. */
  icon?: ReactNode;
  amounts?: number[];
  /**
   * The amount picked at first; the middle one by default. One that isn't
   * among `amounts` starts in the Other box, when it shows.
   */
  defaultAmount?: number;
  /** Put before the amount, as "$" or "€". */
  currency?: string;
  /** Show the "Other amount" box. */
  allowOther?: boolean;
  /** The button reads "{buttonLabel} {currency}{amount}". */
  buttonLabel?: string;
  labels?: Partial<TipJarLabels>;
  status?: FormStatus;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  action?: string | ((data: FormData) => void | Promise<void>);
}) {
  const own = usePageWords('props');
  const title = titleProp === undefined ? own.leaveTip : titleProp;
  const buttonLabel = buttonLabelProp === undefined ? own.tip : buttonLabelProp;
  const words = usePageWords('tipJar', labels);
  const id = useId();
  // The first amount: `defaultAmount` when it's one of the chips, or typed
  // in the Other box when it isn't and the box shows, so the form sends what
  // the button says. Otherwise the middle chip.
  const startOwn =
    typeof defaultAmount === 'number' &&
    Number.isInteger(defaultAmount) &&
    defaultAmount > 0
      ? defaultAmount
      : undefined;
  const startChip =
    startOwn !== undefined && amounts.includes(startOwn)
      ? startOwn
      : amounts[Math.floor(amounts.length / 2)];
  const startOther =
    startOwn !== undefined && !amounts.includes(startOwn) && allowOther
      ? String(startOwn)
      : '';
  const [picked, setPicked] = useState<string>(
    startChip === undefined ? '' : String(startChip)
  );
  const [other, setOther] = useState(startOther);
  const amount = other || picked;
  return (
    <Block
      as="form"
      name="tip-jar"
      data-action="tip"
      action={action}
      method={typeof action === 'string' ? 'post' : undefined}
      onSubmit={onSubmit}
      {...root}
    >
      <SellField sell={sell} />
      <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
        <legend className="text-block-title mb-1 flex items-center gap-2 p-0 font-bold">
          {icon === undefined ? (
            <HeartIcon size={20} className="text-site-link" />
          ) : (
            icon
          )}
          <span data-part="title" {...editable('title')}>
            {title}
          </span>
        </legend>
        {filled(detail) ? (
          <p
            data-part="detail"
            {...editable('detail', 'longText')}
            className="text-site-text-2 m-0 text-sm whitespace-pre-line"
          >
            {detail}
          </p>
        ) : null}
        <ChoiceChips
          // Always one group, so the arrow keys move between amounts. While
          // another amount is typed none is checked, so the chips send nothing.
          name="amount"
          value={other ? '' : picked}
          onChange={(value) => {
            setPicked(value);
            setOther('');
          }}
          options={amounts.map((value, i) => ({
            value: String(value),
            // One span, so the chip's flex layout doesn't split the name.
            label: (
              <span>
                <span {...editable('currency')}>{currency}</span>
                <span {...editable(editPath('amounts', i), 'setting')}>
                  {value}
                </span>
              </span>
            ),
          }))}
        />
        {allowOther ? (
          <label
            htmlFor={`${id}-other`}
            className="text-site-text-2 flex flex-col gap-1 text-sm"
          >
            <span {...editable('labels.other')}>{words.other}</span>
            <SiteInput
              id={`${id}-other`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              name={other ? 'amount' : undefined}
              value={other}
              onChange={(event) => setOther(event.target.value)}
              className="min-h-control"
            />
          </label>
        ) : null}
      </fieldset>
      <SiteButton
        type="submit"
        action="tip"
        fullWidth
        disabled={!amount}
        loading={status === 'sending'}
      >
        <span>
          <span {...editable('buttonLabel')}>{buttonLabel}</span>{' '}
          {amount ? (
            <>
              <span {...editable('currency')}>{currency}</span>
              {amount}
            </>
          ) : null}
        </span>
      </SiteButton>
      <FormNotice
        status={status}
        sent={
          <span data-part="message" {...editable('labels.sent')}>
            {words.sent}
          </span>
        }
        error={
          <span data-part="message" {...editable('labels.error')}>
            {words.error}
          </span>
        }
      />
    </Block>
  );
}

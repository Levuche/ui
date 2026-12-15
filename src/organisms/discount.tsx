import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { cn } from '../system/cn';
import { editable, editPaths } from '../system/edit';
import {
  COPY_LABELS,
  CopyButton,
  type CopyLabels,
} from '../molecules/copy-button';
import { usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';
import { filled } from '../system/filled';

/** The words a discount code shows, which name the code rather than text. */
export const DISCOUNT_CODE_LABELS: CopyLabels = {
  ...COPY_LABELS,
  copy: WORDS_EN.props.copyCode,
  failedStatus: WORDS_EN.props.copyCodeFailed,
};

/**
 * A discount code the visitor copies with one tap. On the notice colour by
 * default.
 */
export function DiscountCode({
  code,
  detail,
  copy,
  labels,
  ...root
}: BlockRootProps & {
  code: string;
  /** As "10% off the reel pack". */
  detail?: ReactNode;
  /** How to copy; defaults to the browser's clipboard. */
  copy?: (text: string) => Promise<void>;
  labels?: Partial<CopyLabels>;
}) {
  const own = usePageWords('props');
  return (
    <Block
      name="discount-code"
      defaults={{ tone: 'notice' }}
      {...root}
      className={cn('@container', root.className)}
    >
      {/* On a narrow card (under 20rem of room, as on a 320 px phone) the
          Copy button goes under the code, so the words and the code keep
          the card's whole width instead of breaking a word a line (ui#429). */}
      <div className="flex flex-col items-start gap-3 @[20rem]:flex-row @[20rem]:items-center">
        <div className="flex w-full min-w-0 flex-col gap-0.5 @[20rem]:w-auto @[20rem]:flex-1">
          {filled(detail) ? (
            <p
              data-part="detail"
              {...editable('detail')}
              className="m-0 text-sm"
            >
              {detail}
            </p>
          ) : null}
          <code
            data-part="value"
            {...editable('code')}
            // One tap or click selects the whole code, to copy by hand on a
            // page that runs no script (where the Copy button stays hidden).
            className="font-[inherit] text-lg font-bold tracking-wider break-all select-all"
          >
            {code}
          </code>
        </div>
        <CopyButton
          text={code}
          copy={copy}
          action="copy_code"
          className="flex-none"
          edit={editPaths('labels', [
            'copy',
            'copied',
            'copiedStatus',
            'failedStatus',
          ])}
          labels={{
            copy: own.copyCode,
            failedStatus: own.copyCodeFailed,
            ...labels,
          }}
        />
      </div>
    </Block>
  );
}

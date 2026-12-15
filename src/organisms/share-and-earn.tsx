import type { ReactNode } from 'react';
import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLinkButton } from '../atoms/button';
import { TitleWords } from '../molecules/highlighted-text';
import type { HeadingTag } from '../molecules/item-head';
import {
  affiliateRate,
  cleanAffiliateProgram,
  type AffiliateProgram,
} from '../system/affiliate';
import { editable } from '../system/edit';
import { filled } from '../system/filled';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

export type ShareAndEarnLabels = typeof WORDS_EN.shareAndEarn;

/** The words a Share and earn card shows, in English. */
export const SHARE_AND_EARN_LABELS: ShareAndEarnLabels = WORDS_EN.shareAndEarn;

/**
 * Invites fans to join the creator's own affiliate program from the page
 * (ui#430): a title, the creator's line about it, what an affiliate earns,
 * and a link to the program's join page in the app, where the fan signs in
 * and joins. It runs no script and takes no money: earnings, payouts and
 * terms live on the join page.
 *
 * The program comes from the app (`program`, see affiliate.ts). With none,
 * or with a join page that isn't safe, the card shows nothing, so a program
 * that's closed or by invitation only leaves no dead button on the page.
 */
export function ShareAndEarn({
  title: titleProp,
  highlight,
  detail,
  buttonLabel,
  program: programProp,
  labels,
  locale,
  headingAs: Heading = 'h3',
  ...root
}: BlockRootProps & {
  /** The card's title; "Share and earn" in the page's language when left out. */
  title?: string;
  /** Words of the title to set apart (see HIGHLIGHT_SETTING). */
  highlight?: string;
  /** The creator's own line, as "Love the presets? Share them with friends." */
  detail?: ReactNode;
  /**
   * The words on the link; "Join the program", or "Apply to join" when the
   * creator approves each fan, when left out.
   */
  buttonLabel?: string;
  /** The program's join page, rate and how fans get in, from the app. */
  program?: AffiliateProgram | null;
  labels?: Partial<ShareAndEarnLabels>;
  /** How the rate is written, as "en-US"; the page's language when left out. */
  locale?: string;
  headingAs?: HeadingTag;
}) {
  const words = usePageWords('shareAndEarn', labels);
  const shownLocale = usePageLocale(locale);
  const program = cleanAffiliateProgram(programProp);
  if (!program) return null;
  const title = filled(titleProp) ? titleProp : words.title;
  const rate =
    program.rate === undefined
      ? undefined
      : affiliateRate(program.rate, shownLocale);
  const press = filled(buttonLabel)
    ? buttonLabel
    : program.joining === 'approval'
      ? words.apply
      : words.join;
  return (
    <Block as="article" name="share-and-earn" {...root}>
      <div className="flex flex-col items-start gap-3">
        <div className="flex w-full min-w-0 flex-col gap-1">
          <Heading
            data-part="title"
            {...editable('title')}
            className="text-block-title m-0 font-bold"
          >
            <TitleWords text={title} highlight={highlight} />
          </Heading>
          {filled(detail) ? (
            <p
              data-part="detail"
              {...editable('detail', 'longText')}
              className="text-site-text-2 m-0 whitespace-pre-line"
            >
              {detail}
            </p>
          ) : null}
          {rate ? (
            <p data-part="text" className="m-0 font-bold">
              {words.rate.replace('{percent}', rate)}
            </p>
          ) : null}
        </div>
        <SiteLinkButton
          href={program.joinHref}
          action="affiliate_join"
          {...editable('buttonLabel')}
        >
          {press}
        </SiteLinkButton>
      </div>
    </Block>
  );
}

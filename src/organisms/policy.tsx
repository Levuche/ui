import { Block, type BlockRootProps } from '../atoms/block';
import { SiteLink } from '../atoms/link';
import { SiteHeading, SiteText } from '../atoms/text';
import { RichText } from '../molecules/rich-text';
import { cn } from '../system/cn';
import { editable } from '../system/edit';
import { filled } from '../system/filled';
import { usePageLocale, usePageWords } from '../system/page-words';
import { POLICY_TEXT_MAX_LENGTH } from '../system/rich-text';
import { WORDS_EN } from '../system/words/en';

/** The words a policy page writes itself. */
export type PolicyLabels = {
  /** Before the date it was published: "Last updated {date}". */
  updated: string;
  /** The link back to the creator's page: "Back to {name}". */
  back: string;
};

export const POLICY_LABELS: PolicyLabels = WORDS_EN.policy;

/**
 * `updated` as a date in `locale` (English when none), such as "December
 * 12, 2026", or '' when it isn't a date. Read in UTC, so the server and the
 * browser agree.
 */
export function policyDate(
  updated: string | Date | null | undefined,
  locale?: string
): string {
  if (!updated) return '';
  const date = new Date(updated);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(locale || 'en', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    // An unknown locale.
    return new Intl.DateTimeFormat('en', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(date);
  }
}

/**
 * One of a creator's policies (Privacy policy, Terms, Shipping…) on a page
 * of its own: its title as the page's heading, a short description, when it
 * was last updated, and the text with headings, lists and links. The text is
 * the rich text format (rich-text.ts) with `## ` and `### ` headings, read
 * as data, never as HTML. `backHref` adds a link back to the creator's page.
 */
export function PolicyPage({
  title,
  description,
  updated,
  text,
  pageName,
  backHref,
  headingAs: Heading = 'h1',
  labels,
  locale,
  ...root
}: BlockRootProps & {
  title: string;
  description?: string;
  /** When this version was published, as an ISO date. */
  updated?: string | Date | null;
  /** The policy, in the rich text format with headings. */
  text: string;
  /** The creator's page, for "Back to {name}". */
  pageName?: string;
  /** Where "Back to {name}" goes; no link without it and `pageName`. */
  backHref?: string;
  /** The title's level: `h1` on a page of its own. */
  headingAs?: 'h1' | 'h2';
  labels?: Partial<PolicyLabels>;
  /** The page's language, for the date. */
  locale?: string;
}) {
  const words = usePageWords('policy', labels);
  const shownLocale = usePageLocale(locale);
  const date = policyDate(updated, shownLocale);
  return (
    <Block
      as="article"
      name="creator-policy"
      defaults={{ tone: 'plain', radius: 'none' }}
      {...root}
      className={cn('gap-4', root.className)}
    >
      {backHref && pageName ? (
        <SiteLink
          href={backHref}
          data-part="link"
          {...editable('backHref', 'link')}
          className="text-site-link text-sm font-semibold"
        >
          <span aria-hidden="true">← </span>
          <span {...editable('pageName')}>
            {words.back.replace('{name}', pageName)}
          </span>
        </SiteLink>
      ) : null}
      <header className="flex flex-col gap-2">
        <SiteHeading
          as={Heading}
          size="lg"
          data-part="title"
          {...editable('title')}
        >
          {title}
        </SiteHeading>
        {filled(description) ? (
          <SiteText muted data-part="detail" {...editable('description')}>
            {description}
          </SiteText>
        ) : null}
        {date ? (
          <SiteText
            muted
            className="text-sm"
            {...editable('updated', 'setting')}
          >
            {words.updated.replace('{date}', date)}
          </SiteText>
        ) : null}
      </header>
      <RichText
        text={text}
        headings
        maxLength={POLICY_TEXT_MAX_LENGTH}
        marks={editable('text', 'longText')}
        className="self-stretch"
      />
    </Block>
  );
}

import type { ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import { CheckIcon, ClockIcon, SearchIcon } from '../atoms/icons';
import { SiteHeading, SiteText } from '../atoms/text';
import {
  CourseBackLink,
  CourseForm,
  CoursePanel,
  courseTime,
  fillWords,
  HiddenFields,
} from '../molecules/course-bits';
import { Field } from '../molecules/field';
import {
  CERTIFICATE_NAME_MAX,
  certificateFit,
  certificatePaper,
  certificatePrintCss,
  certificateStyle,
  CERTIFICATE_STYLES,
  type CertificateDesign,
  type CertificatePaper,
} from '../system/certificate';
import { cn } from '../system/cn';
import { filled } from '../system/filled';
import { safeHref, sameSitePath } from '../system/href';
import { safeImageSource, type ImageSrc } from '../system/image';
import { autoDir } from '../system/language';
import type { LessonFields } from '../system/lesson';
import { usePageLocale, usePageWords } from '../system/page-words';
import { WORDS_EN } from '../system/words/en';

/*
 * A course's certificate: the sheet itself, on a screen and on paper, the
 * public page that checks one by its number, and the form a learner types
 * their name in. All drawn by the app on the creator's own address, with no
 * script. A learner's name is shown only where they agreed to it: the app
 * decides, and the check page draws a name only when it's given one.
 */

/**
 * The words on the certificate. The line that says it isn't a degree or a
 * licence isn't one an app or a creator can change.
 */
export type CertificateLabels = Omit<typeof WORDS_EN.certificate, 'notDegree'>;

export const CERTIFICATE_LABELS: typeof WORDS_EN.certificate =
  WORDS_EN.certificate;

/** Who signs it. */
export interface CertificateSigner {
  name: string;
  /** As "Founder and teacher". */
  role?: string;
  /** A picture of their signature. */
  signature?: ImageSrc | null;
}

/** What a certificate says, the same on the sheet and on its preview. */
export interface CertificateDetails {
  /** The name the learner typed. */
  learner: string;
  courseTitle: string;
  /** The creator, as the learner knows them. */
  seller: string;
  /** Its own name; "Certificate of completion" when left out. */
  name?: string;
  /** The creator's own line, as "Twelve blends made by hand". */
  wording?: string;
  /** When the course was finished, as an ISO date. */
  finishedOn?: string;
  /** Written by the app, as "12 hours". */
  hours?: string;
  /** Its number, checked on the check page. */
  number?: string;
  /** The check page's address as words, for paper: "you.levuche.page/certificate/AB12". */
  checkAddress?: string;
  logo?: ImageSrc | null;
  signer?: CertificateSigner;
  design?: CertificateDesign;
  /** What it's printed on; A4 when left out. */
  paper?: CertificatePaper;
}

const NAME_SIZES = [
  'text-3xl @2xl:text-[5.4cqw]',
  'text-2xl @2xl:text-[4.2cqw]',
  'text-xl @2xl:text-[3.1cqw]',
] as const;
const TITLE_SIZES = [
  'text-xl @2xl:text-[2.9cqw]',
  'text-lg @2xl:text-[2.3cqw]',
  'text-base @2xl:text-[1.9cqw]',
] as const;
/** Small print that never goes under 12 px on a screen. */
const SMALL = 'text-sm @2xl:text-[max(0.75rem,1.4cqw)]';
const SMALLEST = 'text-xs @2xl:text-[max(0.75rem,1.15cqw)]';

/** The line or band that makes it look like a certificate; only for looks. */
function Edge({ style }: { style: CertificateDesign['style'] }) {
  if (style === 'plain') return null;
  if (style === 'band')
    return (
      <span
        aria-hidden="true"
        className="bg-site-accent absolute inset-x-0 top-0 h-3 @2xl:inset-x-auto @2xl:start-0 @2xl:bottom-0 @2xl:h-auto @2xl:w-[3cqw]"
      />
    );
  return (
    <span
      aria-hidden="true"
      className="border-site-accent absolute inset-2 border-2 @2xl:inset-[1.8cqw] @2xl:border-[0.3cqw]"
    >
      <span className="border-site-accent absolute inset-1 border @2xl:inset-[0.6cqw]" />
    </span>
  );
}

/** One fact under a certificate's names: a small label over its value. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 @2xl:items-start">
      <dt className={cn('text-site-text-2', SMALLEST)}>{label}</dt>
      <dd className={cn('m-0 font-semibold break-words', SMALL)}>{children}</dd>
    </div>
  );
}

/**
 * The certificate. From 42rem of room it's a sheet of paper lying sideways,
 * scaled like a picture; under that its words flow as a card, so a phone
 * reads them at a normal size. Printed, it fills one page of A4 or US letter
 * and the rest of the page is left out. It keeps its own colours in a dark
 * theme, moved only as far as they must be to read.
 *
 * It always says that it isn't a degree or a licence.
 */
export function Certificate({
  learner,
  courseTitle,
  seller,
  name,
  wording,
  finishedOn,
  hours,
  number,
  checkAddress,
  logo,
  signer,
  design,
  paper: paperProp,
  printable = true,
  checkHref,
  correctHref,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  timeZone,
  className,
}: CertificateDetails & {
  /** False for a preview among other things, which mustn't take the printer. */
  printable?: boolean;
  /** Its check page, linked under it: a path on this same site. */
  checkHref?: string;
  /** Where the learner corrects their name once: a path on this same site. */
  correctHref?: string;
  /** The course's outline, for Back to the course. */
  backHref?: string;
  headingAs?: 'h1' | 'h2' | 'h3';
  labels?: Partial<CertificateLabels>;
  /** The locale for the date; the page's language when unset. */
  locale?: string;
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('certificate', labels);
  // Read apart from `labels`, which can't change it.
  const { notDegree } = usePageWords('certificate');
  const outline = usePageWords('courseOutline');
  const lesson = usePageWords('lessonPage');
  const shownLocale = usePageLocale(locale);
  const paper = certificatePaper(paperProp);
  const style =
    CERTIFICATE_STYLES.find((one) => one === design?.style) ?? 'frame';
  const mark = safeImageSource(logo);
  const signature = safeImageSource(signer?.signature);
  const finished = courseTime(finishedOn, shownLocale, timeZone, outline.zone);
  const checkTo = sameSitePath(checkHref);
  const correctTo = sameSitePath(correctHref);
  const under = printable || checkTo || correctTo || backHref;
  return (
    <div
      data-course="certificate"
      className={cn('flex min-w-0 flex-col gap-5', className)}
    >
      {printable ? (
        <style
          data-certificate-print=""
          dangerouslySetInnerHTML={{ __html: certificatePrintCss(paper) }}
        />
      ) : null}
      <div className="@container w-full min-w-0">
        <section
          data-certificate-sheet={paper}
          data-certificate-style={style}
          style={certificateStyle(design, paper)}
          className={cn(
            'bg-site-bg text-site-text border-site-border relative flex w-full flex-col items-center gap-6 overflow-clip border px-7 py-9 text-center shadow-sm',
            '@2xl:aspect-(--certificate-ratio) @2xl:justify-between @2xl:gap-[1.5cqw] @2xl:px-[7cqw] @2xl:py-[5cqw]',
            style === 'band' && '@2xl:ps-[9cqw]'
          )}
        >
          <Edge style={style} />
          <div className="flex w-full flex-col items-center gap-3 @2xl:gap-[1.2cqw]">
            {mark ? (
              // The creator's name is in words beside it.
              <img
                src={mark.src}
                alt=""
                className="max-h-16 max-w-48 object-contain @2xl:max-h-[7cqw] @2xl:max-w-[24cqw]"
              />
            ) : null}
            <SiteHeading
              as={headingAs}
              className="text-site-accent text-lg break-words @2xl:text-[2.4cqw]"
            >
              {filled(name) ? name : words.kind}
            </SiteHeading>
          </div>
          <div className="flex w-full min-w-0 flex-col items-center gap-2 @2xl:gap-[0.9cqw]">
            <p className={cn('text-site-text-2 m-0', SMALL)}>{words.awarded}</p>
            <p
              data-certificate-learner=""
              className={cn(
                'm-0 max-w-full leading-tight font-bold [overflow-wrap:anywhere]',
                NAME_SIZES[certificateFit(learner, 24, 42)]
              )}
              {...autoDir(learner)}
            >
              {learner}
            </p>
            <p className={cn('text-site-text-2 m-0', SMALL)}>{words.for}</p>
            <p
              className={cn(
                'm-0 max-w-full leading-snug font-semibold break-words',
                TITLE_SIZES[certificateFit(courseTitle, 44, 80)]
              )}
              {...autoDir(courseTitle)}
            >
              {courseTitle}
            </p>
            {filled(wording) ? (
              <p
                className={cn('m-0 max-w-[60ch] break-words', SMALL)}
                {...autoDir(wording)}
              >
                {wording}
              </p>
            ) : null}
          </div>
          <div className="flex w-full flex-col items-center gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between @2xl:gap-[3cqw]">
            <dl className="m-0 flex min-w-0 flex-col gap-3 @2xl:flex-row @2xl:gap-[3cqw]">
              {finished ? <Fact label={words.finished}>{finished}</Fact> : null}
              {filled(hours) ? <Fact label={words.hours}>{hours}</Fact> : null}
              <Fact label={words.seller}>{seller}</Fact>
            </dl>
            {filled(signer?.name) ? (
              <div
                data-certificate-signer=""
                className="flex min-w-40 flex-col items-center gap-1"
              >
                {signature ? (
                  <img
                    src={signature.src}
                    alt=""
                    className="max-h-14 max-w-40 object-contain @2xl:max-h-[5cqw] @2xl:max-w-[18cqw]"
                  />
                ) : null}
                <span
                  className={cn(
                    'border-site-text-2 w-full border-t pt-1 font-semibold break-words',
                    SMALL
                  )}
                >
                  {signer.name}
                </span>
                {filled(signer.role) ? (
                  <span
                    className={cn('text-site-text-2 break-words', SMALLEST)}
                  >
                    {signer.role}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          <div
            className={cn(
              'text-site-text-2 flex w-full flex-col items-center gap-1',
              SMALLEST
            )}
          >
            {filled(number) || filled(checkAddress) ? (
              <p className="m-0 flex flex-col flex-wrap justify-center gap-x-4 @2xl:flex-row">
                {filled(number) ? (
                  <span>
                    {words.number}{' '}
                    <span className="text-site-text font-semibold [overflow-wrap:anywhere] tabular-nums">
                      {number}
                    </span>
                  </span>
                ) : null}
                {filled(checkAddress) ? (
                  <span>
                    {words.check}{' '}
                    <span className="text-site-text font-semibold [overflow-wrap:anywhere]">
                      {checkAddress}
                    </span>
                  </span>
                ) : null}
              </p>
            ) : null}
            <p data-certificate-not-degree="" className="m-0">
              {notDegree}
            </p>
          </div>
        </section>
      </div>
      {under ? (
        <div className="text-site-text flex min-w-0 flex-col gap-3">
          {printable ? (
            <SiteText muted className="text-sm">
              {words.print}
            </SiteText>
          ) : null}
          {checkTo || correctTo ? (
            <div className="flex flex-wrap gap-2">
              {checkTo ? (
                <SiteLinkButton
                  href={checkTo}
                  newTab={false}
                  variant="outline"
                  action="check_certificate"
                >
                  {words.checkLink}
                </SiteLinkButton>
              ) : null}
              {correctTo ? (
                <SiteLinkButton
                  href={correctTo}
                  newTab={false}
                  variant="text"
                  action="correct_certificate"
                >
                  {words.correct}
                </SiteLinkButton>
              ) : null}
            </div>
          ) : null}
          <CourseBackLink href={backHref}>{lesson.back}</CourseBackLink>
        </div>
      ) : null}
    </div>
  );
}

/* Checking one ----------------------------------------------------------- */

export type CertificateCheckLabels = typeof WORDS_EN.certificateCheck;

export const CERTIFICATE_CHECK_LABELS: CertificateCheckLabels =
  WORDS_EN.certificateCheck;

/** What the check found. */
export type CertificateState = 'valid' | 'ended' | 'expired' | 'unknown';

export const CERTIFICATE_STATES: readonly CertificateState[] = [
  'valid',
  'ended',
  'expired',
  'unknown',
];

/**
 * Why one ended, in a word anyone may read. A refund or a dispute is the
 * learner's own business: it's `cancelled`.
 */
export type CertificateEndReason = 'replaced' | 'withdrawn' | 'cancelled';

const STATE_ICON = {
  valid: CheckIcon,
  ended: ClockIcon,
  expired: ClockIcon,
  unknown: SearchIcon,
} as const;

/**
 * The public page behind a certificate's number: whether it's valid, what
 * course it's for, who gave it and when. The learner's name is drawn only
 * when the app gives one, which it does only when they agreed; otherwise it
 * says they chose not to show it. A small form checks another number.
 */
export function CertificateCheck({
  state,
  number,
  learner,
  courseTitle,
  seller,
  certificateName,
  issuedOn,
  finishedOn,
  hours,
  endedOn,
  endReason,
  validUntil,
  checkAction,
  headingAs = 'h1',
  labels,
  locale,
  timeZone,
  className,
}: {
  /** Left out for an empty page with only the form. */
  state?: CertificateState;
  /** The number that was checked. */
  number?: string;
  /** Only when the learner agreed to show it. */
  learner?: string;
  courseTitle?: string;
  seller?: string;
  /** The certificate's own name, as "Certificate of completion". */
  certificateName?: string;
  /** ISO dates. */
  issuedOn?: string;
  finishedOn?: string;
  /** Written by the app, as "12 hours". */
  hours?: string;
  endedOn?: string;
  endReason?: CertificateEndReason;
  /** When it runs out, or ran out. */
  validUntil?: string;
  /** Where another number is checked, as a GET with `number`. */
  checkAction?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CertificateCheckLabels>;
  locale?: string;
  timeZone?: string;
  className?: string;
}) {
  const words = usePageWords('certificateCheck', labels);
  const sheet = usePageWords('certificate');
  const { zone } = usePageWords('courseOutline');
  const shownLocale = usePageLocale(locale);
  const when = (iso?: string) => courseTime(iso, shownLocale, timeZone, zone);
  // A state it doesn't know proves nothing, so it never reads as valid.
  const shown =
    state === undefined
      ? undefined
      : (CERTIFICATE_STATES.find((one) => one === state) ?? 'unknown');
  const known = shown !== undefined && shown !== 'unknown';
  const issued = when(issuedOn);
  const ended = when(endedOn);
  const until = when(validUntil);
  const by = filled(seller) ? seller : undefined;
  const reason =
    endReason === 'replaced'
      ? words.replaced
      : endReason === 'withdrawn' && by
        ? fillWords(words.withdrawn, { seller: by })
        : endReason === 'cancelled'
          ? words.cancelled
          : null;
  const says: ReactNode[] =
    shown === 'valid'
      ? [
          issued && by
            ? fillWords(words.validOn, { seller: by, date: issued })
            : null,
        ]
      : shown === 'ended'
        ? [ended ? fillWords(words.endedOn, { date: ended }) : null, reason]
        : shown === 'expired'
          ? [until ? fillWords(words.expiredOn, { date: until }) : null]
          : [words.unknownText];
  const facts: [string, ReactNode][] = known
    ? [
        [words.name, filled(learner) ? learner : words.nameHidden],
        [words.course, courseTitle],
        [sheet.seller, by],
        [sheet.finished, when(finishedOn)],
        [sheet.hours, hours],
        [words.until, shown === 'valid' ? until : null],
        [sheet.number, number],
      ]
    : [];
  const rows = facts.filter(([, value]) => filled(value));
  const Icon = shown ? STATE_ICON[shown] : CheckIcon;
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const checkTo = sameSitePath(checkAction);
  return (
    <section
      data-course="certificate-check"
      {...(shown ? { 'data-certificate-state': shown } : {})}
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <SiteHeading as={headingAs} size="lg">
        {words.title}
      </SiteHeading>
      {shown ? (
        <CoursePanel
          icon={<Icon size={24} />}
          title={words[shown]}
          titleAs={subHeading}
          strong={shown === 'ended' || shown === 'expired'}
        >
          {says.filter(Boolean).map((line, i) => (
            <p key={i} className="m-0 text-sm break-words">
              {line}
            </p>
          ))}
        </CoursePanel>
      ) : null}
      {known ? (
        <>
          {filled(certificateName) ? (
            <p className="m-0 font-semibold break-words">{certificateName}</p>
          ) : null}
          <dl className="border-site-border m-0 flex flex-col border-t">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="border-site-border flex flex-wrap gap-x-4 border-b py-2.5"
              >
                <dt className="text-site-text-2 flex-[0_1_11rem] text-sm">
                  {label}
                </dt>
                <dd className="m-0 min-w-0 flex-[1_1_12rem] font-semibold [overflow-wrap:anywhere]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <SiteText muted className="text-sm" data-certificate-not-degree="">
            {sheet.notDegree}
          </SiteText>
        </>
      ) : null}
      {checkTo ? (
        <form
          method="get"
          action={checkTo}
          className="flex flex-col gap-3"
          data-certificate-form=""
        >
          {known ? (
            <SiteHeading as={subHeading} size="sm">
              {words.another}
            </SiteHeading>
          ) : null}
          <Field
            label={sheet.number}
            name="number"
            required
            maxLength={64}
            autoComplete="off"
            defaultValue={shown === 'unknown' ? number : undefined}
          />
          <SiteButton
            type="submit"
            variant={known ? 'outline' : 'solid'}
            action="check_number"
            className="self-start"
          >
            {words.send}
          </SiteButton>
        </form>
      ) : null}
    </section>
  );
}

/* Typing the name -------------------------------------------------------- */

export type CertificateNameLabels = typeof WORDS_EN.certificateName;

export const CERTIFICATE_NAME_LABELS: CertificateNameLabels =
  WORDS_EN.certificateName;

/**
 * Where a learner types the name for their certificate, in two steps with no
 * script: the name and whether it may show on the public check page, then
 * how it looks. The first form posts `step=preview`, the second `step=save`,
 * and Change it goes back with `step=type`. The box to show the name starts
 * empty: saying nothing means no.
 */
export function CertificateName({
  action,
  fields,
  name,
  showName = false,
  preview,
  correcting = false,
  problem = false,
  backHref,
  headingAs = 'h1',
  labels,
  locale,
  className,
}: {
  /** Where every step posts: a path on this same site. */
  action: string;
  fields?: LessonFields;
  /** What was typed. */
  name?: string;
  /** They agreed to show it on the check page. Posted as `show=1`. */
  showName?: boolean;
  /** The second step: the certificate as it will be, with this name. */
  preview?: Omit<CertificateDetails, 'learner'>;
  /** It was made already, and this is the one correction. */
  correcting?: boolean;
  /** The app's check found no name. */
  problem?: boolean;
  /** The course's outline, for Back to the course. */
  backHref?: string;
  headingAs?: 'h1' | 'h2';
  labels?: Partial<CertificateNameLabels>;
  locale?: string;
  className?: string;
}) {
  const words = usePageWords('certificateName', labels);
  const lesson = usePageWords('lessonPage');
  const typed = filled(name) ? name.trim().slice(0, CERTIFICATE_NAME_MAX) : '';
  const looking = preview !== undefined && typed !== '';
  const subHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const kept = { name: typed, ...(showName ? { show: '1' } : {}) };
  return (
    <section
      data-course="certificate-name"
      className={cn('text-site-text flex min-w-0 flex-col gap-5', className)}
    >
      <SiteHeading as={headingAs} size="lg" className="break-words">
        {looking ? words.rightTitle : words.title}
      </SiteHeading>
      {looking ? (
        <>
          <Certificate
            {...preview}
            learner={typed}
            printable={false}
            headingAs={subHeading}
            locale={locale}
          />
          <p className="m-0" data-certificate-shown={showName ? 'yes' : 'no'}>
            {showName ? words.shown : words.hidden}
          </p>
          <div className="flex flex-wrap gap-2">
            <CourseForm action={action} fields={{ ...fields, ...kept }}>
              <HiddenFields fields={{ step: 'save' }} />
              <SiteButton type="submit" size="lg" action="make_certificate">
                {correcting ? words.confirmCorrection : words.confirm}
              </SiteButton>
            </CourseForm>
            <CourseForm action={action} fields={{ ...fields, ...kept }}>
              <HiddenFields fields={{ step: 'type' }} />
              <SiteButton
                type="submit"
                size="lg"
                variant="outline"
                action="change_name"
              >
                {words.change}
              </SiteButton>
            </CourseForm>
          </div>
        </>
      ) : (
        <>
          <SiteText>{correcting ? words.correcting : words.intro}</SiteText>
          <CourseForm
            action={action}
            fields={fields}
            className="flex flex-col gap-4"
          >
            <HiddenFields fields={{ step: 'preview' }} />
            <Field
              label={words.name}
              name="name"
              required
              autoComplete="name"
              maxLength={CERTIFICATE_NAME_MAX}
              defaultValue={typed || undefined}
              error={problem ? words.nameError : undefined}
            />
            <label className="has-focus-visible:outline-site-button rounded-block-inner min-h-control flex cursor-pointer items-start gap-3 py-2 has-focus-visible:outline-2">
              <input
                type="checkbox"
                name="show"
                value="1"
                defaultChecked={showName || undefined}
                className="accent-site-button mt-0.5 size-5 shrink-0"
              />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold">{words.show}</span>{' '}
                <span className="text-site-text-2 text-sm">
                  {words.showHint}
                </span>
              </span>
            </label>
            <SiteButton
              type="submit"
              size="lg"
              action="preview_certificate"
              className="self-start"
            >
              {words.see}
            </SiteButton>
          </CourseForm>
        </>
      )}
      <CourseBackLink href={safeHref(backHref)}>{lesson.back}</CourseBackLink>
    </section>
  );
}

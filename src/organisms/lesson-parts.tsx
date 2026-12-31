import { useId, type ReactNode } from 'react';
import { SiteButton, SiteLinkButton } from '../atoms/button';
import {
  ArrowRightIcon,
  ChecklistIcon,
  ChevronDownIcon,
  DocumentIcon,
  DownloadIcon,
  ExternalIcon,
  LinkIcon,
  LockIcon,
} from '../atoms/icons';
import { SiteLink } from '../atoms/link';
import { Badge, SiteHeading } from '../atoms/text';
import { CourseForm } from '../molecules/course-bits';
import { NO_MARKER } from '../molecules/dialog-button';
import { PlayFrame } from '../molecules/play-frame';
import {
  QuestionFeedback,
  QuestionField,
  VerdictMark,
} from '../molecules/quiz-question';
import { RichText } from '../molecules/rich-text';
import { cn } from '../system/cn';
import { embedFor } from '../system/embeds';
import { filled } from '../system/filled';
import { isExternalHref, paidLinkLabel } from '../system/href';
import { columnSizes, imageAttrs, toImageSource } from '../system/image';
import { autoDir } from '../system/language';
import {
  cleanLessonParts,
  type LessonChecklistPart,
  type LessonFilePart,
  type LessonMediaPart,
  type LessonPart,
  type LessonQuestionPart,
  type LessonShape,
} from '../system/lesson';
import { usePageWords } from '../system/page-words';
import { OUTSIDE_SERVICES } from '../system/privacy';
import { WORDS_EN } from '../system/words/en';
import { youtubeId } from './media';

/*
 * What's inside a lesson, part by part, in the creator's order. Nothing here
 * runs a script: forms post, long words open in <details>, and the one thing
 * that needs a script, the player, is a frame the app hands in.
 */

export type LessonPartsLabels = typeof WORDS_EN.lessonParts;

export const LESSON_PARTS_LABELS: LessonPartsLabels = WORDS_EN.lessonParts;

/** The same limits the embed blocks put on another site's player. */
const SANDBOX =
  'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation';

const SHAPES: Record<LessonShape, string> = {
  video: 'aspect-video',
  vertical: 'mx-auto aspect-[9/16] w-full max-w-90',
  square: 'aspect-square',
};

/** A row's box: an icon, words, and its buttons, which drop under on a phone. */
function PartRow({
  icon,
  title,
  detail,
  children,
  ...data
}: {
  icon: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  children?: ReactNode;
  [key: `data-${string}`]: string | undefined;
}) {
  return (
    <div
      className="border-site-border rounded-block-inner flex min-w-0 flex-wrap items-center gap-3 border p-3"
      {...data}
    >
      <span className="bg-site-surface-2 text-site-link rounded-block-inner flex size-11 flex-none items-center justify-center">
        {icon}
      </span>
      <div className="flex min-w-0 flex-[1_1_9rem] flex-col">
        <span className="font-semibold [overflow-wrap:anywhere]">{title}</span>
        {filled(detail) ? (
          <span className="text-site-text-2 text-sm tabular-nums">
            {detail}
          </span>
        ) : null}
      </div>
      {children ? (
        <div className="flex flex-[0_1_auto] flex-wrap gap-2">{children}</div>
      ) : null}
    </div>
  );
}

function MediaPart({
  part,
  words,
  headingAs,
}: {
  part: LessonMediaPart;
  words: LessonPartsLabels;
  headingAs: 'h2' | 'h3';
}) {
  const sound = part.kind === 'audio';
  const transcript = filled(part.transcript) ? part.transcript : undefined;
  const captions =
    part.captions === 'automatic'
      ? words.captionsAutomatic
      : part.captions === 'none' && !sound
        ? words.captionsNone
        : undefined;
  const blocked = sound ? words.noAudio : words.noVideo;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {filled(part.title) || filled(part.length) ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          {filled(part.title) ? (
            <SiteHeading
              as={headingAs}
              size="sm"
              className="min-w-0 break-words"
            >
              {part.title}
            </SiteHeading>
          ) : (
            <span />
          )}
          {filled(part.length) ? (
            <span className="text-site-text-2 text-sm tabular-nums">
              {part.length}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        data-lesson-player={part.kind}
        className={cn(
          'bg-site-surface-2 rounded-block-inner relative overflow-hidden [&>iframe]:block [&>iframe]:size-full [&>iframe]:border-0',
          sound ? 'min-h-24' : (SHAPES[part.shape ?? 'video'] ?? SHAPES.video)
        )}
      >
        {part.player}
      </div>
      {/* Drawn by a browser with scripts off, where the frame stays empty. */}
      <noscript>
        <p className="m-0 text-sm font-semibold">{blocked}</p>
      </noscript>
      {captions ? (
        <p
          data-lesson-captions={part.captions}
          className="text-site-text-2 m-0 text-sm"
        >
          {captions}
        </p>
      ) : null}
      {transcript ? (
        <details
          className="group/transcript border-site-border rounded-block-inner min-w-0 border"
          data-lesson-transcript=""
        >
          <summary
            className={cn(
              'min-h-control rounded-block-inner flex cursor-pointer items-center justify-between gap-2 px-4 font-semibold',
              NO_MARKER
            )}
          >
            <span>
              {words.transcript}
              {filled(part.title) ? (
                <span className="sr-only">: {part.title}</span>
              ) : null}
            </span>
            <ChevronDownIcon
              size={18}
              className="flex-none group-open/transcript:rotate-180 motion-safe:transition-transform"
            />
          </summary>
          <div className="px-4 pb-4">
            <RichText text={transcript} lesson className="text-sm" />
          </div>
        </details>
      ) : null}
    </div>
  );
}

function FilePart({
  part,
  words,
}: {
  part: LessonFilePart;
  words: LessonPartsLabels;
}) {
  // The button says which file, for someone who hears the buttons alone.
  const name = <span className="sr-only">: {part.name}</span>;
  return (
    <PartRow
      icon={<DocumentIcon size={22} />}
      title={part.name}
      detail={part.size}
      data-lesson-file={part.kind}
    >
      {part.openHref ? (
        <SiteLinkButton
          href={part.openHref}
          newTab
          size="sm"
          variant="outline"
          action="open_file"
        >
          {words.open}
          {name}
        </SiteLinkButton>
      ) : null}
      {part.action ? (
        <CourseForm action={part.action} fields={part.fields}>
          <SiteButton
            type="submit"
            size="sm"
            variant="outline"
            action="download"
            icon={<DownloadIcon size={16} />}
          >
            <span>
              {words.download}
              {name}
            </span>
          </SiteButton>
        </CourseForm>
      ) : null}
    </PartRow>
  );
}

function Checklist({
  part,
  words,
  headingAs,
}: {
  part: LessonChecklistPart;
  words: LessonPartsLabels;
  headingAs: 'h2' | 'h3';
}) {
  const id = useId();
  const body = (
    <>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {part.items.map((item) => (
          <li key={item.id} className="m-0">
            <label className="has-focus-visible:outline-site-button rounded-block-inner min-h-control flex cursor-pointer items-start gap-3 py-2 has-focus-visible:outline-2">
              <input
                type="checkbox"
                name="tick"
                value={item.id}
                defaultChecked={item.done || undefined}
                disabled={!part.action || undefined}
                className="accent-site-button mt-0.5 size-5 shrink-0"
              />
              <span className="min-w-0 break-words" {...autoDir(item.text)}>
                {item.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {part.action ? (
        <SiteButton
          type="submit"
          size="sm"
          variant="outline"
          action="save_ticks"
          className="self-start"
        >
          {words.saveTicks}
        </SiteButton>
      ) : null}
      {/* In the page from the start, so a save is read out. */}
      <p role="status" className="m-0 text-sm empty:sr-only">
        {part.saved ? words.ticksSaved : null}
      </p>
    </>
  );
  return (
    <section
      aria-labelledby={id}
      className="border-site-border rounded-block-inner flex min-w-0 flex-col gap-2 border p-4"
      data-lesson-checklist=""
    >
      <SiteHeading
        as={headingAs}
        size="sm"
        id={id}
        className="flex items-center gap-2 break-words"
      >
        <ChecklistIcon size={20} className="text-site-link flex-none" />
        <span className="min-w-0">
          {filled(part.title) ? part.title : words.checklist}
        </span>
      </SiteHeading>
      {part.action ? (
        <CourseForm
          action={part.action}
          fields={part.fields}
          className="flex flex-col gap-2"
        >
          {body}
        </CourseForm>
      ) : (
        body
      )}
    </section>
  );
}

/** A question answered on the spot: the page comes back with the answer. */
function SelfCheck({
  part,
  words,
  headingAs,
}: {
  part: LessonQuestionPart;
  words: LessonPartsLabels;
  headingAs: 'h2' | 'h3';
}) {
  const { question, mark } = part;
  const values =
    part.given === undefined ? undefined : { [question.id]: part.given };
  const answered = Boolean(mark);
  return (
    <CourseForm
      action={part.action}
      fields={part.fields}
      className="flex min-w-0 flex-col gap-2"
      data-lesson-question={question.id}
    >
      <SiteHeading as={headingAs} size="sm">
        {words.question}
      </SiteHeading>
      <QuestionField question={{ ...question, required: true }} values={values}>
        <div role="status" className="flex flex-col gap-2 empty:sr-only">
          {mark?.verdict ? <VerdictMark verdict={mark.verdict} /> : null}
          {mark ? <QuestionFeedback question={question} mark={mark} /> : null}
        </div>
        <SiteButton
          type="submit"
          size="sm"
          variant={answered ? 'outline' : 'solid'}
          action="check_answer"
          className="self-start"
        >
          {answered ? words.checkAgain : words.checkAnswer}
        </SiteButton>
      </QuestionField>
    </CourseForm>
  );
}

/** Another site's player behind its cover, or a link when it has none here. */
function EmbedPart({
  url,
  title,
  words,
}: {
  url: string;
  title: string;
  words: LessonPartsLabels;
}) {
  const embed = embedFor(url, { youtubeId });
  if (!embed) return <LinkPart href={url} title={title} />;
  const site = OUTSIDE_SERVICES[embed.service].name;
  return (
    <div className="flex min-w-0 flex-col gap-2" data-lesson-embed="">
      <PlayFrame
        src={embed.src}
        title={title}
        blank={{ title, site }}
        ratio={embed.shape}
        sandbox={SANDBOX}
        href={url}
        action={`play_${embed.service}`}
        tint={embed.tint}
        host={embed.host}
        site={site}
      />
      <p className="text-site-text-2 m-0 text-sm">
        {words.embed.replace('{site}', site)}
      </p>
    </div>
  );
}

function LinkPart({
  href,
  title,
  detail,
  sponsored,
}: {
  href: string;
  title: string;
  detail?: string;
  sponsored?: boolean | 'affiliate';
}) {
  const away = isExternalHref(href);
  const paidWords = usePageWords('paidLink');
  const paid = paidLinkLabel(sponsored);
  return (
    <SiteLink
      href={href}
      // Marked for search engines here; its label sits under the title, where
      // a narrow phone has room for it.
      sponsored={sponsored ? 'hidden' : false}
      action="open_link"
      data-lesson-link=""
      className="border-site-border rounded-block-inner text-site-text min-h-control-lg flex min-w-0 items-center gap-3 border p-3 no-underline"
    >
      <span className="bg-site-surface-2 text-site-link rounded-block-inner flex size-11 flex-none items-center justify-center">
        <LinkIcon size={22} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold break-words">{title}</span>{' '}
        {filled(detail) ? (
          <span className="text-site-text-2 text-sm break-words">{detail}</span>
        ) : null}{' '}
        {paid ? (
          <Badge tone="outline" className="mt-1 self-start">
            {paidWords[paid]}
          </Badge>
        ) : null}
      </span>
      {away ? (
        <ExternalIcon size={18} className="text-site-text-2 flex-none" />
      ) : null}
    </SiteLink>
  );
}

/** One part, or nothing for one that can't be drawn. */
function Part({
  part,
  words,
  headingAs,
}: {
  part: LessonPart;
  words: LessonPartsLabels;
  headingAs: 'h2' | 'h3';
}) {
  switch (part.kind) {
    case 'text':
      return <RichText text={part.text} headings lesson />;
    case 'code_text':
      return (
        <RichText
          lesson
          text={JSON.stringify({
            v: 1,
            blocks: [
              { type: 'code', code: part.code, language: part.language },
            ],
          })}
        />
      );
    case 'callout':
      return (
        <RichText
          lesson
          text={part.text
            .split('\n')
            .map((line, i) =>
              i === 0 ? `> [!${part.tone ?? 'note'}] ${line}` : `> ${line}`
            )
            .join('\n')}
        />
      );
    case 'video':
    case 'audio':
      return <MediaPart part={part} words={words} headingAs={headingAs} />;
    case 'pdf':
    case 'file':
      return <FilePart part={part} words={words} />;
    case 'picture': {
      const source = toImageSource(part.src);
      return source ? (
        <figure className="m-0 flex flex-col gap-2">
          <img
            {...imageAttrs(source, columnSizes())}
            alt={part.alt ?? ''}
            className="rounded-block-inner h-auto max-w-full self-start"
          />
          {filled(part.caption) ? (
            <figcaption className="text-site-text-2 text-sm break-words">
              {part.caption}
            </figcaption>
          ) : null}
        </figure>
      ) : null;
    }
    case 'embed':
      return <EmbedPart url={part.url} title={part.title} words={words} />;
    case 'link':
      return <LinkPart {...part} />;
    case 'checklist':
      return <Checklist part={part} words={words} headingAs={headingAs} />;
    case 'item_ref':
      return (
        <PartRow
          icon={
            part.href ? (
              <ArrowRightIcon size={22} className="rtl:-scale-x-100" />
            ) : (
              <LockIcon size={22} />
            )
          }
          title={
            part.href ? (
              <SiteLink
                href={part.href}
                newTab={false}
                className="text-site-link min-h-control inline-flex items-center underline underline-offset-2"
              >
                {part.title}
              </SiteLink>
            ) : (
              part.title
            )
          }
          detail={words.inCourse}
          data-lesson-ref=""
        />
      );
    case 'question':
      return <SelfCheck part={part} words={words} headingAs={headingAs} />;
  }
}

/**
 * A lesson's parts, one under another in the creator's order: text, a video
 * or sound in the app's player, files, pictures, lines to tick, a question
 * to check yourself, links, another site's player behind a press. A part it
 * can't draw is left out, never a broken box.
 */
export function LessonParts({
  parts,
  headingAs = 'h2',
  labels,
  className,
}: {
  parts: readonly LessonPart[];
  /** The level of the parts' own titles, one under the page's. */
  headingAs?: 'h2' | 'h3';
  labels?: Partial<LessonPartsLabels>;
  className?: string;
}) {
  const words = usePageWords('lessonParts', labels);
  const shown = cleanLessonParts(parts);
  if (!shown.length) return null;
  return (
    <div className={cn('flex min-w-0 flex-col gap-6', className)}>
      {shown.map((part, i) => (
        <div key={i} data-lesson-part={part.kind} className="min-w-0">
          <Part part={part} words={words} headingAs={headingAs} />
        </div>
      ))}
    </div>
  );
}

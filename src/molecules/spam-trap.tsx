import { FORM_TRAP } from '../system/form';

/**
 * The box only bots fill (ui#294). A form drops any send with something in
 * it. The wrapper is `inert` and `aria-hidden`, so a screen reader never
 * meets it (a screen-reader user who filled it would be dropped as a bot),
 * the keyboard and a pointer can't reach it, and a password manager doesn't
 * fill it. It stays in the page, off screen rather than `hidden`, because
 * bots skip a field they can tell is hidden. It holds no words, so it needs
 * none in the page's language.
 */
export function SpamTrap({ name = FORM_TRAP }: { name?: string }) {
  return (
    <div
      aria-hidden="true"
      inert
      data-spam-trap
      className="pointer-events-none absolute -start-[9999px] size-px overflow-hidden opacity-0"
    >
      <input
        type="text"
        name={name}
        tabIndex={-1}
        autoComplete="off"
        data-1p-ignore
        data-lpignore="true"
        data-bwignore
        data-form-type="other"
      />
    </div>
  );
}

'use client';
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { cn } from './cn';
import { GRID_BREAKPOINTS } from './grid';

/*
 * The page editor's frame around each block: the block's name, and buttons to
 * move, copy, delete and set it, and to add a block under it. It's one
 * wrapper for every block, so no block has buttons of its own; the editor
 * puts it around each block it shows, inside <EditMode>:
 *
 *   <EditMode onEdit={save} onPick={openPanel}>
 *     <SitePage>
 *       {blocks.map((block, i) => (
 *         <BlockFrame key={block.id} id={block.id} label="Links"
 *           first={i === 0} last={i === blocks.length - 1}
 *           selected={block.id === selected} onSelect={setSelected}
 *           onMove={(by) => move(block.id, by)} onDelete={...} ...>
 *           <LinkList {...block.props} />
 *         </BlockFrame>
 *       ))}
 *     </SitePage>
 *   </EditMode>
 *
 * The frame also names the block for edit mode (`data-edit-block`), so the
 * block itself needs nothing added. A button shows only when its callback
 * is given. The buttons show under a pointer, while the frame or anything in
 * it has the keyboard, and while the block is selected, so a tap selects a
 * block on a touch screen and shows them. The frame only reports what was
 * pressed: the editor changes its list of blocks and saves it.
 *
 * On a page drawn with SiteGrid the frame can also arrange the block where
 * it is, with its real content showing (app#551): `onArrange` gives a
 * handle in the bar that drags the block across the grid and a corner that
 * resizes it, `onNudge` the same from the keyboard (arrow keys move, Shift
 * with them resizes), and `sizes` one-press sizes under the block. The
 * frame reports how far, in columns and rows of the grid it is in; the
 * editor works out the new arrangement, draws it and saves it.
 */

/** Where a block dragged onto another goes. */
export type BlockDropPlace = 'before' | 'after';

/**
 * A drag that arranges the block on its grid: `move` from the handle in the
 * bar, `size` from the corner. `cols` and `rows` are how far the pointer
 * has gone since the drag began, in the grid's columns and rows (not
 * rounded, so the editor can tell between which blocks it is). `start`
 * comes first with zeros, then `move` as the pointer goes, then `end`.
 */
export interface BlockArrangeDrag {
  how: 'move' | 'size';
  phase: 'start' | 'move' | 'end';
  cols: number;
  rows: number;
}

/** One keyboard step: arrow keys move, Shift with them resizes. */
export type BlockNudge =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'wider'
  | 'narrower'
  | 'taller'
  | 'shorter';

/** A size the block can take with one press, as "Small" or "Wide". */
export interface BlockFrameSize {
  id: string;
  label: string;
  /** The size the block has now. */
  pressed?: boolean;
}

/** A row's height when the grid's rows fit what is in them, for a drag. */
const AUTO_ROW = 40;
/** From this width (SiteGrid's desktop) even rows are a fifteenth. */
const EVEN_DESKTOP = GRID_BREAKPOINTS.desktop * 16;

/** What the frame's buttons say, for screen readers and as their tooltips. */
export interface BlockFrameLabels {
  drag: string;
  place: string;
  resize: string;
  sizes: string;
  up: string;
  down: string;
  duplicate: string;
  settings: string;
  delete: string;
  /** Said and shown after one Delete or Backspace on the frame (#1183). */
  deleteAgain: string;
  add: string;
}

export const BLOCK_FRAME_LABELS: BlockFrameLabels = {
  drag: 'Drag to move',
  place: 'Drag to place on the page',
  resize: 'Drag to resize',
  sizes: 'Size',
  up: 'Move up',
  down: 'Move down',
  duplicate: 'Duplicate',
  settings: 'Settings',
  delete: 'Delete',
  deleteAgain: 'Press again to delete',
  add: 'Add a section below',
};

/** How long a first Delete or Backspace waits for the second one. */
export const DELETE_AGAIN_MS = 4000;

/** The type a dragged block carries, so a drop takes only blocks. */
const DRAG_TYPE = 'application/x-levuche-block';

export function BlockFrame({
  id,
  label,
  selected = false,
  first = false,
  last = false,
  onSelect,
  onMove,
  onDrop,
  onDuplicate,
  onSettings,
  onDelete,
  onAdd,
  onArrange,
  onNudge,
  sizes,
  onSize,
  labels,
  className,
  children,
}: {
  /** The block's id in the editor, given back to it and to edit mode. */
  id: string;
  /** The block's name, as "Links", on the frame and for screen readers. */
  label: string;
  selected?: boolean;
  /** No Move up on the first block, no Move down on the last. */
  first?: boolean;
  last?: boolean;
  /** A click or tap anywhere in the block, or the keyboard coming into it. */
  onSelect?: (id: string) => void;
  /** Move up (-1) or down (1): the buttons, or Alt+Up and Alt+Down. */
  onMove?: (by: -1 | 1) => void;
  /** Another block (`from`) dropped before or after this one. */
  onDrop?: (from: string, place: BlockDropPlace) => void;
  /** The Duplicate button, or Ctrl+D (⌘D). */
  onDuplicate?: () => void;
  /** The Settings button: the editor opens the block's panel. */
  onSettings?: () => void;
  /**
   * The Delete button, or Delete or Backspace pressed twice on the frame
   * itself: the first press only asks, so a stray key loses nothing.
   */
  onDelete?: () => void;
  /** The button under the block: the editor offers the blocks to add. */
  onAdd?: () => void;
  /** A drag of the place handle or the resize corner (see BlockArrangeDrag). */
  onArrange?: (drag: BlockArrangeDrag) => void;
  /** An arrow key on the frame itself, or Shift with one. */
  onNudge?: (how: BlockNudge) => void;
  /** One-press sizes, shown under the block while it is selected. */
  sizes?: BlockFrameSize[];
  onSize?: (id: string) => void;
  labels?: Partial<BlockFrameLabels>;
  className?: string;
  children: ReactNode;
}) {
  const text = { ...BLOCK_FRAME_LABELS, ...labels };
  const [drop, setDrop] = useState<BlockDropPlace | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  // A first Delete or Backspace on the frame asks; a second one within a
  // few seconds deletes (#1183). Any other key, or leaving, forgets it.
  const [deleteAsked, setDeleteAsked] = useState(false);
  useEffect(() => {
    if (!deleteAsked) return;
    const wait = setTimeout(() => setDeleteAsked(false), DELETE_AGAIN_MS);
    return () => clearTimeout(wait);
  }, [deleteAsked]);

  // Moving a block can move its element in the page, which takes the
  // keyboard off it: give it back, to the same button or to the frame.
  const move = (by: -1 | 1) => {
    const had = document.activeElement;
    onMove?.(by);
    requestAnimationFrame(() => {
      const block = frame.current;
      if (!block || !had || !block.contains(had)) return;
      if (document.activeElement === had) return;
      const button = had as HTMLButtonElement;
      if (had !== block && !button.disabled) button.focus();
      else block.focus();
    });
  };

  // A drag that arranges: how far the pointer has gone, in the columns and
  // rows of the grid the block is in. A column is a tenth of the grid and
  // its gap; a row is the grid's own when its rows are even.
  const arranging = useRef<{
    how: BlockArrangeDrag['how'];
    x: number;
    y: number;
    col: number;
    row: number;
  } | null>(null);
  const startArrange = (
    event: PointerEvent<HTMLElement>,
    how: BlockArrangeDrag['how']
  ) => {
    if (!onArrange || event.button !== 0) return;
    const grid = frame.current?.closest<HTMLElement>('[data-site-grid]');
    if (!grid) return;
    const style = getComputedStyle(grid);
    const gap = parseFloat(style.columnGap) || 0;
    // The grid's own width, as laid out: an editor may draw the page at a
    // screen's true width and zoom it down to fit (app's Computer preview),
    // where the pointer moves in zoomed pixels. `zoom` turns them back.
    const width = grid.offsetWidth;
    const zoom = width ? grid.getBoundingClientRect().width / width || 1 : 1;
    // Even rows (SiteGrid's EVEN_ROWS): a sixth of the grid and its gap,
    // a fifteenth from 64rem, where a small tile is 2 columns.
    const even = grid.hasAttribute('data-rows')
      ? (width + gap) / (width >= EVEN_DESKTOP ? 15 : 6)
      : 0;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    arranging.current = {
      how,
      x: event.clientX,
      y: event.clientY,
      col: ((width + gap) / 10) * zoom,
      row: (even || AUTO_ROW) * zoom,
    };
    onArrange({ how, phase: 'start', cols: 0, rows: 0 });
  };
  const moveArrange = (
    event: PointerEvent<HTMLElement>,
    phase: 'move' | 'end'
  ) => {
    const drag = arranging.current;
    if (!drag || !onArrange) return;
    if (phase === 'end') arranging.current = null;
    onArrange({
      how: drag.how,
      phase,
      cols: (event.clientX - drag.x) / drag.col,
      rows: (event.clientY - drag.y) / drag.row,
    });
  };
  const NUDGES: Record<string, [BlockNudge, BlockNudge]> = {
    ArrowLeft: ['left', 'narrower'],
    ArrowRight: ['right', 'wider'],
    ArrowUp: ['up', 'shorter'],
    ArrowDown: ['down', 'taller'],
  };

  // Only on the frame itself: in a text box these keys are typing.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const key = event.key;
    const deleting = (key === 'Delete' || key === 'Backspace') && onDelete;
    if (!deleting) setDeleteAsked(false);
    const nudge = NUDGES[key];
    if (nudge && onNudge && !event.altKey && !event.ctrlKey && !event.metaKey) {
      onNudge(nudge[event.shiftKey ? 1 : 0]);
      event.preventDefault();
      return;
    }
    if (deleting) {
      if (deleteAsked) {
        setDeleteAsked(false);
        onDelete();
      } else setDeleteAsked(true);
    } else if (event.altKey && key === 'ArrowUp' && !first && onMove) move(-1);
    else if (event.altKey && key === 'ArrowDown' && !last && onMove) move(1);
    else if (
      (event.ctrlKey || event.metaKey) &&
      key.toLowerCase() === 'd' &&
      onDuplicate
    ) {
      onDuplicate();
    } else return;
    event.preventDefault();
  };

  const dragged = (event: DragEvent) =>
    event.dataTransfer.types.includes(DRAG_TYPE);
  const placeOf = (event: DragEvent<HTMLDivElement>): BlockDropPlace => {
    const box = event.currentTarget.getBoundingClientRect();
    return event.clientY < box.top + box.height / 2 ? 'before' : 'after';
  };

  // The frame takes the keyboard so a block can be selected, moved, copied
  // and deleted without a pointer; its buttons do the same for both.
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={frame}
      data-block-frame=""
      data-edit-block={id}
      data-selected={selected ? '' : undefined}
      data-drop={drop ?? undefined}
      role="group"
      aria-label={label}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn('relative flex min-w-0 flex-col', className)}
      onClickCapture={() => onSelect?.(id)}
      onFocus={(event) => {
        if (event.target === event.currentTarget) onSelect?.(id);
      }}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDeleteAsked(false);
      }}
      onDragOver={(event) => {
        if (!onDrop || !dragged(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDrop(placeOf(event));
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDrop(null);
        }
      }}
      onDrop={(event) => {
        setDrop(null);
        if (!onDrop || !dragged(event)) return;
        event.preventDefault();
        const from = event.dataTransfer.getData(DRAG_TYPE);
        if (from && from !== id) onDrop(from, placeOf(event));
      }}
    >
      <div
        data-block-frame-bar=""
        data-edit-ui=""
        role="toolbar"
        aria-label={label}
      >
        <span
          data-block-frame-name=""
          data-asking={deleteAsked ? '' : undefined}
        >
          {deleteAsked ? text.deleteAgain : label}
        </span>
        <span data-block-frame-buttons="">
          {onDrop ? (
            <span
              data-block-frame-grip=""
              draggable
              title={text.drag}
              aria-hidden="true"
              onDragStart={(event) => {
                event.dataTransfer.setData(DRAG_TYPE, id);
                event.dataTransfer.effectAllowed = 'move';
                const block = event.currentTarget.closest('[data-block-frame]');
                if (block) event.dataTransfer.setDragImage(block, 24, 24);
              }}
            >
              <Icon d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
            </span>
          ) : null}
          {onArrange ? (
            <span
              data-block-frame-place=""
              title={text.place}
              aria-hidden="true"
              onPointerDown={(event) => startArrange(event, 'move')}
              onPointerMove={(event) => moveArrange(event, 'move')}
              onPointerUp={(event) => moveArrange(event, 'end')}
              onPointerCancel={(event) => moveArrange(event, 'end')}
            >
              <Icon d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
            </span>
          ) : null}
          {onMove ? (
            <>
              <Button label={text.up} disabled={first} onClick={() => move(-1)}>
                <Icon d="M12 19V5M5 12l7-7 7 7" />
              </Button>
              <Button label={text.down} disabled={last} onClick={() => move(1)}>
                <Icon d="M12 5v14M19 12l-7 7-7-7" />
              </Button>
            </>
          ) : null}
          {onDuplicate ? (
            <Button label={text.duplicate} onClick={onDuplicate}>
              <Icon d="M8 8h12v12H8zM16 8V4H4v12h4" />
            </Button>
          ) : null}
          {onSettings ? (
            <Button label={text.settings} onClick={onSettings}>
              <Icon d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4" />
            </Button>
          ) : null}
          {onDelete ? (
            <Button label={text.delete} danger onClick={onDelete}>
              <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </Button>
          ) : null}
        </span>
      </div>
      {/* What a first Delete did, for screen readers (#1183). */}
      <span data-block-frame-said="" role="status">
        {deleteAsked ? `${text.deleteAgain}: ${label}` : ''}
      </span>
      {children}
      {sizes?.length && onSize ? (
        <div
          data-block-frame-sizes=""
          data-edit-ui=""
          role="group"
          aria-label={text.sizes}
        >
          {sizes.map((size) => (
            <button
              key={size.id}
              type="button"
              aria-pressed={size.pressed ?? false}
              data-block-frame-size={size.id}
              onClick={() => onSize(size.id)}
            >
              {size.label}
            </button>
          ))}
        </div>
      ) : null}
      {onArrange ? (
        <span
          data-block-frame-resize=""
          data-edit-ui=""
          title={text.resize}
          aria-hidden="true"
          onPointerDown={(event) => startArrange(event, 'size')}
          onPointerMove={(event) => moveArrange(event, 'move')}
          onPointerUp={(event) => moveArrange(event, 'end')}
          onPointerCancel={(event) => moveArrange(event, 'end')}
        />
      ) : null}
      {onAdd ? (
        <button
          type="button"
          data-block-frame-add=""
          data-edit-ui=""
          aria-label={text.add}
          title={text.add}
          onClick={onAdd}
        >
          <Icon d="M12 5v14M5 12h14" />
        </button>
      ) : null}
    </div>
  );
}

function Button({
  label,
  danger,
  disabled,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      data-danger={danger ? '' : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}

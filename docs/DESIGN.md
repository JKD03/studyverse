# Design system

Apple-inspired Liquid Glass with a warm, playful Studyverse identity. Tokens live in `src/app/globals.css`;
components in `src/components/ui/`.

## Principles

- **Two layers.** Floating chrome (navigation, header capsules, menus, toasts, controls over scenes) is real glass: it
  blurs, and on Chromium bends, what passes behind it. Content (`Card`, tiles) is a translucent *sheet* that lets the
  wallpaper tint it but never blurs. Never put a `.glass*` surface inside another.
- **One bold moment per page.** On the dashboard it's the companion's study corner beside the next action.
- **Motion answers people.** Critically damped springs for UI (`--spring`), a little bounce only for celebrations
  (`--spring-bouncy`). Exits are faster than entrances. Celebrations fire only on server-confirmed events.
- **Glass answers the pointer.** Light pools under the cursor, some cards lean towards it and presses ripple. All of it
  is feedback on what you're touching, never decoration that competes with reading.
- **Reduced motion and transparency are first-class.** Movement stops and surfaces cross-fade; with reduced
  transparency every material turns solid. Both can be overridden per device (see Glass and motion settings).

## Tokens

| Group | Tokens |
|---|---|
| Colour | `--sv-*` semantic (bg, surface, ink, muted, border, ring), brand scales `pink/lav/sky/mint/butter/coral` |
| Floating glass | `.glass-chip` (thin), `.glass` (regular), `.glass-strong` / `.glass-thick` (menus, dialogs), `.glass-clear`, `.glass-tinted`, `.glass-dark`, `.glass-bubble`; add `<LiquidLens />` inside for refraction on a few small bars |
| Content surfaces | `.sheet` (cards), `.tile` (items on or beside a card), `.tone-primary/secondary/mint/butter/coral` to tint either |
| Controls | `.well` (groove) + `.drop` (the bead that slides in it), `.accent-fill` (primary buttons), `.app-icon`, `.dock`, `.scroll-edge` (content dissolving under the header) |
| Type | `text-display`, `text-title-1/2/3`, `text-callout`, `text-footnote`, `text-caption`. Display is `ui-rounded` (SF Rounded on Apple devices) then Nunito; text is the Apple system font then Inter |
| Radius | `--radius-item` < `--radius-menu` < `--radius-card` < `--radius-panel` < `--radius-hero` |
| Shadow | `shadow-soft`, `shadow-lift`, `shadow-float` |
| Layers | `z-(--z-raised/sticky/nav/pet/popover/toast/dialog/tooltip)` |
| Layout | `rail:` variant (icon-rail sidebar on tablets or when collapsed); dashboard uses container queries and a right rail at ≥1500px of its own width (21:9) |
| Motion | `--dur-instant/fast/base/slow/progress`, `ease-out-strong`, `ease-spring` + `--spring-dur` |
| Focus | 2px `--sv-ring` outline with offset on `:focus-visible` |

## Components

| Component | Notes |
|---|---|
| `Menu` (`menu.tsx`) | Compound: `Menu`, `MenuTrigger`, `MenuContent`, `MenuGroup`, `MenuItem`, `MenuRadioItem`, `MenuLinkItem`, `MenuSeparator`. Portal, flip/shift positioning, grows from its trigger, full keyboard support, inside presses never close it. |
| `GlassDialog` | Centred dialog on desktop, bottom sheet on phones; focus trap, scroll lock, exit animation. |
| `GlassTooltip` | Delayed first show, instant for neighbours, Escape to hide. |
| `GlassSegmentedControl` | Radio group with a spring thumb. |
| `LinkTabs` (`tabs.tsx`) | Route tabs with a pill that springs between tabs. |
| Toasts (`useToast`, `useRewardToast`) | Pause on hover/focus, swipe to dismiss, achievement reveal with sparks. |
| `usePresence` | Keeps a surface mounted for its exit; pair with `.presence`, `.presence-sheet`, `.presence-fade`, `.presence-toast`. |
| `Sparkburst` | One-shot CSS particles for real milestones and poked pets; hidden under reduced motion. |
| `LiquidLens` | SVG displacement map behind a floating bar. Chromium only; other browsers keep the plain blur. |
| `LiveSurfaces` | Mounted once in the root layout. Document-level listeners write `--mx/--my/--glow` on the surface under the pointer and `--rx/--ry` on `[data-tilt]`, and send ripples out from presses. |
| `CountUp`, `Orbs` | Numbers that count up on first view; slow drifting light behind the landing and login pages. |
| `PlayfulPet`, `PetDock` | A pet that hops when poked; the landing page's dock, which magnifies under the pointer. |
| `Button` | `pending` shows a spinner, blocks repeats and sets `aria-busy`. Variants: primary, secondary, soft, glass, ghost, danger. |
| `Field` | Label, control, then the error (announced) or hint. Pair inputs with `aria-invalid`. |

## Motion

Everything is CSS, driven by classes in `globals.css`: `.page-enter` (the `(app)` template), `.stagger` (short lists),
scroll-driven reveals on `.sheet` and `li > .tile`, and data that draws itself in (`.bar-fill`, `.ring-fill`,
`.radar-shape`, `.heat-cell`). Changing theme spreads the new one out from the control (`spreadTheme`).

Scripts must ask `prefersReducedMotion()` (`src/lib/motion.ts`), not `matchMedia`, so the setting below is honoured.
Don't use Tailwind's `motion-safe:`/`motion-reduce:` for the same reason.

## Glass and motion settings

Settings > Appearance has two choices stored per device in `localStorage`, because the operating system's own
transparency and animation switches are per device too:

- **Glass** (`sv-glass`, `html[data-glass]`): Automatic follows `prefers-reduced-transparency`; Clear and Solid override it.
- **Motion** (`sv-motion-device`, `html[data-motion="full"]`): Automatic follows `prefers-reduced-motion`; Always on
  overrides it. The profile's "Reduce motion" (`data-motion="reduced"`) always wins over both.

## Companion

`FloatingPet` (`src/components/avatars/pet.tsx`) is your chosen pet, living along the bottom-right edge of every page
(64px on phones above the tab bar, 80px on tablets, 96px on desktop; hidden on pages that already show a full-size
companion). It runs its own life, using only its own sprite animations: every 4–8 seconds it walks up or down the edge
(seen from the side, facing the way it goes), looks around, has a happy wiggle or naps, and it never stays put for more
than two turns. You can't choose what it does; hovering or tapping gets a quick "hi", and a tap opens a card saying what
it's up to (with Hide and a settings link). XP makes it wiggle on the spot with a floating "+N XP"; achievements,
level-ups, streaks and challenges get a longer celebration. Bubbles appear at most about once a minute unprompted and
stay quiet inside tests and problems. It pauses while the tab is hidden and holds its first frame with reduced motion or
"Idle animation" off.

The pets come from pixel art (Frakassets Free Pets Pack, CC BY 4.0), redrawn with real fur, glossy eyes and in-between
frames. They are the one richly detailed thing on the page, so keep what surrounds them plain. See docs/CHARACTERS.md for the sheets, the routine and the credit.

## Roadmap

The 12-week trail winds across wide cards and becomes a vertical list with the open week inline below about 56rem of *card*
width (`@container`, not the viewport, because the sidebar changes how much room there is). Blue is always you and pink your
partner, on the trail, in the study-time bars and on the A2Z sheet. Levels are mint, butter and coral. Problem tasks show a
filling ring because they complete themselves; everything else has a tick box (`TickBox` in `quick-log.tsx`).

## Notebook

While reading a topic's notes, selecting text offers four highlight colours and "Add note"; clicking a highlight
edits its note or colour or removes it. Highlights are painted with the CSS Custom Highlight API (React's DOM is never
modified) and re-found by their words plus surrounding context (`src/lib/marks.ts`), so they survive edits to the
notes. Under any video, "Save to notebook" stores it with an optional timestamp and note; YouTube links reopen at that
moment. Each topic has a Notebook tab, and `/notebook` gathers every topic; both export to Markdown. Marks are private
to their owner (`study_marks`, migration `20261108000005_study_marks.sql`).

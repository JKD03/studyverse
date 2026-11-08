# Design system

Apple-inspired Liquid Glass with a warm, playful Studyverse identity. Tokens live in `src/app/globals.css`;
components in `src/components/ui/`.

## Principles

- **Glass floats, content stays solid.** Glass is for navigation, menus, toasts, bubbles and controls over scenes.
  Lessons, questions, code and results sit on the solid `Card`. Never stack light glass on light glass.
- **One bold moment per page.** On the dashboard it's the companion's study corner beside the next action.
- **Motion answers people.** Critically damped springs for UI (`--spring`), a little bounce only for celebrations
  (`--spring-bouncy`). Exits are faster than entrances. Celebrations fire only on server-confirmed events.
- **Reduced motion and transparency are first-class.** Movement stops and surfaces cross-fade; with reduced
  transparency every material turns solid.

## Tokens

| Group | Tokens |
|---|---|
| Colour | `--sv-*` semantic (bg, surface, ink, muted, border, ring), brand scales `pink/lav/sky/mint/butter/coral` |
| Materials | `.glass-chip` (thin), `.glass` (regular), `.glass-strong` / `.glass-thick` (menus, sheets), `.glass-clear`, `.glass-tinted`, `.glass-dark`, `.glass-bubble`, plus `.specular` (light-catching rim, no extra blur) |
| Type | `text-display`, `text-title-1/2/3`, `text-callout`, `text-footnote`, `text-caption` (Fraunces for display, Nunito for text) |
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
| `Sparkburst` | One-shot CSS particles for real milestones; hidden under reduced motion. |
| `Button` | `pending` shows a spinner, blocks repeats and sets `aria-busy`. Variants: primary, secondary, soft, glass, ghost, danger. |
| `Field` | Label, control, then the error (announced) or hint. Pair inputs with `aria-invalid`. |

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

The pets are pixel art (Frakassets Free Pets Pack, CC BY 4.0) and are always drawn nearest-neighbour so their pixels
stay crisp at any size. See docs/CHARACTERS.md for the sheets, the routine and the credit.

## Notebook

While reading a topic's notes, selecting text offers four highlight colours and "Add note"; clicking a highlight
edits its note or colour or removes it. Highlights are painted with the CSS Custom Highlight API (React's DOM is never
modified) and re-found by their words plus surrounding context (`src/lib/marks.ts`), so they survive edits to the
notes. Under any video, "Save to notebook" stores it with an optional timestamp and note; YouTube links reopen at that
moment. Each topic has a Notebook tab, and `/notebook` gathers every topic; both export to Markdown. Marks are private
to their owner (`study_marks`, migration `20261108000005_study_marks.sql`).

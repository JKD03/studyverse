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

`FloatingPet` (`src/components/avatars/pet.tsx`) is your chosen character, small and floating bottom-right on every page
(46px on phones above the tab bar, 64px on tablets, 76px on desktop; hidden on pages that already show a full-size
companion). A tap plays a random action (greeting, typing on a tiny laptop, thinking, napping, celebrating, reading,
stretching) and opens a glass card with the current action, a "Random action" button and Hide. It reacts to real events
(XP, solves, focus sessions, achievements, level-ups), greets once per visit on the dashboard, speaks at most about once a
minute unprompted and stays quiet inside tests and problems. Settings → Companion: show/hide, speech bubbles, idle motion.

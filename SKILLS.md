# Design skills applied to igasm.in

Three external Claude "skills" inform the craft of this site. Read them before changing the design; they are the bar. The law above all three is the app's `docs/REDESIGN.md` (sections 1, 2, 3 and 7), and what the page is stands in `README.md`.

## References (saved per founder request)

- **Emil Kowalski - design engineering / animation** - https://github.com/emilkowalski/skill
  (skill file: `skills/emil-design-eng/SKILL.md`; author of Sonner, Vaul; animations.dev)
- **Impeccable - design-system rigor / anti-AI** - https://github.com/pbakaus/impeccable
  (Paul Bakaus; `DESIGN.md` + `skill/SKILL.src.md`)
- **taste-skill - anti-slop frontend** - https://github.com/Leonxlnx/taste-skill
  (`skills/taste-skill/SKILL.md`)

## North star (since December 2026)

**23:41.** Scrolling is time passing: one take from one minute to one year, and two lights that go through all of it. Every light is an eclipse, a dark disc with light behind it. Quiet, warm, exact, never explained twice. The moving gradient and the `igasm` wordmark with its passing light are the two things that stay as they always were.

## How each skill is applied

### Emil (motion craft)
- Strong curves only, as tokens in `src/type.css`: `--out: cubic-bezier(0.23,1,0.32,1)`, `--in-out: cubic-bezier(0.77,0,0.175,1)`. Never `ease-in` on something a person touches, never from `scale(0)`.
- A press answers at once: `scale(0.97)` in 120 ms on everything that can be pressed.
- Only transform and opacity move in the page. The lights move in one canvas that draws only when something changes.
- What follows a finger follows it exactly (the ring, the held light). What happens by itself is laid down once, 600 to 1,100 ms, and then holds still.
- Reduce Motion is a finished page, not an empty one: every scene stands complete, light rises and falls, nothing travels.

### Impeccable (system rigor)
- One small set of tokens in `src/type.css`: one reading colour (cream), one quieter step of it, paper for solid panels, one main button. No amber on something that can be pressed: amber is light, light is a record.
- Two typefaces: Instrument Serif, roman, for what the page says; the system's own font for everything else. No small caps labels, no numbered sections.
- Space and size carry the order of things. No boxes, no shadows, no borders round pictures.

### taste-skill (anti-slop)
- No glass, no gradient text (the locked wordmark is the one exception, by the founder's rule), no row of equal cards, no pills everywhere, no icons beside lines, no badges, no invented numbers or quotes.
- Motion must be motivated: each scene's light means something that was logged. Nothing is there to decorate.
- One label for the one thing we ask: "Tell me when it opens".
- Hyphens only, no em or en dashes.
- taste-skill flags Instrument Serif as a common tell. We keep it on purpose: the founder chose the serif wordmark as the signature, and the whole product speaks in that voice.

## Libraries the founder provided (2026-06-15), and where they stand

- **react-three-fiber** - https://github.com/pmndrs/react-three-fiber - USED: it carries the moving gradient.
- **ShaderGradient** - https://github.com/ruucm/shadergradient - USED: the moving gradient itself (`src/components/Background.jsx`). LOCKED.
- **liquid-logo / Paper Shaders** - https://github.com/paper-design/liquid-logo - used for the seam above the old footer. Not part of the new page.
- **liquid-glass-js** - https://github.com/dashersw/liquid-glass-js - never used. The new look has no glass.

GSAP and Lenis carried the old page's scrolling; the new page scrolls natively and needs neither.

## App motion skills (added 2026-11-02, vendored in the app repo at `.claude/skills/`)

Four MIT skills from the teams that make the libraries the app uses. The website does not use them.
- **expo-animation** - https://github.com/expo/skills (Expo, co-written with Emil Kowalski): React Native motion decisions, springs, gestures, haptics.
- **expo-native-ui** - https://github.com/expo/skills: iOS 26 glass, SF Symbols, HIG controls (the app's own tokens win on conflict).
- **swm-animations** and **swm-gestures** - https://github.com/software-mansion-labs/skills (the Reanimated and Gesture Handler authors): Reanimated 4, Skia shaders, performance, gesture composition.

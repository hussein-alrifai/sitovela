# SitoVela V0.02 · Design system

Open `/it/design` or `/en/design` for the working showcase. It is an internal development route, not a customer editor or commercial signup.

## Foundation

- Colors: Midnight (#0A101C), Electric (#2459E0), Sky (#729BFF), Cloud (#F5F7FB), Slate (#64748B). Use semantic roles, not hard-coded brand hex values, for real interfaces.
- Typography: Manrope Variable for display headings; Inter Variable for body, controls and navigation. Both are served locally. System fonts remain fallbacks.
- Layout: a 4px spacing scale, 1160px container and responsive gutters. Shared shape, shadow, motion and focus tokens are defined in `src/styles/tokens.css`.
- Themes: System (default), Light, Dark. The header uses a native select to change preference, stored locally under `sitovela-theme` by next-themes. No account or remote profile is involved. The theme is independent of the language route.
- Icons: Lucide, with accessible labels on controls and decorative icons hidden from assistive technology where appropriate. Fonts and icon library licenses are included in `docs/licenses`.

## Build with existing primitives

Import server-friendly primitives from `@/components/ui`. Use a Client Component when adding event handlers or local state.

```tsx
import { Button, Card, Field, Input, Badge, Alert } from "@/components/ui";

<Card>
  <Badge tone="info">Preview</Badge>
  <Field id="name" label="Business name" hint="Use your trading name">
    <Input id="name" name="name" aria-describedby="name-hint" required />
  </Field>
  <Button type="submit" variant="primary">Continue</Button>
  <Alert tone="success" title="Saved">Your changes are ready.</Alert>
</Card>
```

Button variants: primary, secondary, ghost, danger. Sizes: sm, md, lg. The busy state disables the button and marks it aria-busy; don't use it as a substitute for application-level protection against duplicate requests. A link can reuse the same styles through `buttonClass()` without nesting interactive elements.

Fields should pair visible labels with unique input IDs. For validation, link help and error IDs with aria-describedby and use aria-invalid when appropriate. Alerts and badges share semantic tones: neutral, info, success, warning, danger. Use meaningful status text in addition to color.

The native dialog implementation lives in `src/components/ui/dialog.tsx`. Test opening, closing, Escape, keyboard interaction and restoration of focus on its trigger whenever integrating a new modal.

## Testing and limits

The unit suite checks the contrast of selected semantic foreground/background pairs in both themes against 4.5:1 for normal text and 3:1 for selected control borders/focus indicators. The browser suite verifies theme persistence, bilingual navigation, the local demo, keyboard dialog behavior and mobile layout. Respect prefers-reduced-motion and retain visible focus indicators. These checks are a foundation, not a full WCAG audit.

The demo form validates locally and displays a temporary preview; it makes no submission, does not create an account or persist form entries. Its controls are illustrative. No backend, account, subscription entitlement or publishing functionality is implemented. The V0.03 cinematic homepage now uses this shared design foundation; see [HOMEPAGE.md](HOMEPAGE.md).

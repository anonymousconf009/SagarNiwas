# DESIGN.md — Sagar Niwas

## Direction
A calm, well-run South Delhi homestay: warm, grounded, clear and quietly confident. The property itself—not decorative UI—should be the visual focus.

## Visual language
- Palette: warm paper/cream, charcoal/ink, muted stone and restrained terracotta.
- Typography: Playfair Display for expressive display headings; DM Sans for navigation, controls and body copy.
- Use generous whitespace, strong text contrast and a consistent spacing rhythm.
- Prefer real room/property photography with purposeful crops over generic illustrations, gradients or decorative imagery.
- Use borders and simple surfaces sparingly. Avoid nested cards, excessive pills, ornamental icon tiles and gratuitous animation.

## Hierarchy
- Every major section has a clear, readable heading that describes its content.
- Small labels are supporting metadata, not substitutes for headings.
- Body text should remain comfortably readable; constrain long line lengths.
- Make the room comparison and enquiry actions visually obvious without competing calls to action.

## Interaction
- All interactive controls need visible hover, focus-visible, active and disabled states.
- Never rely on colour alone to communicate availability or errors.
- Preserve keyboard navigation and meaningful accessible names.
- Respect prefers-reduced-motion. Keep motion brief and functional.
- Navigation hover/focus must maintain strong text/background contrast.

## Responsive behaviour
- Design mobile first for room browsing, phone calls and WhatsApp enquiries.
- Avoid horizontal overflow, tiny tap targets and cramped multi-column forms.
- Stack room and recommendation content cleanly on narrow screens.

## Admin
- Prioritise clarity and safe editing over visual novelty.
- Group fields by task; label inputs explicitly; show save/error states.
- Destructive actions must be clearly distinguished and ideally confirmed.
- Admin-only actions must remain protected by Supabase authentication and row-level security.

## Review checklist
- Does the page explain the stay and Fortis proximity quickly and accurately?
- Can a guest compare individual rooms without guessing?
- Are prices, availability and nearby recommendations current and clearly labelled?
- Is text readable and contrast sufficient in all interaction states?
- Does the layout work at narrow phone widths and with keyboard navigation?
- Are images optimised and meaningful, with no fake property claims?

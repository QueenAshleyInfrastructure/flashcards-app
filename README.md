# Flashcards Study App — Reflection

## Reflection (5 bullets):

- **Where AI saved time:** I used AI assistance to scaffold the app structure, generate the initial HTML/CSS layout, and produce the first pass of `app.js` logic (deck/card CRUD, study controls, and LocalStorage helpers). This accelerated setup and let me focus on accessibility and edge cases.

- **One AI bug I found and fixed:** The app initially relied on implicit button behaviors and inconsistent modal focus handling which caused save buttons to behave unreliably in some contexts. I fixed this by adding explicit `type="button"` attributes and implementing a focus-trap/return-focus for modals.

- **A code snippet I refactored for clarity:** I replaced ad-hoc DOM updates with a `getVisibleCards()` helper that centralizes search filtering, and I refactored modal open/close to `enableModal()`/`disableModal()` helpers to manage focus trapping and cleanup.

- **One accessibility improvement added:** Modals now use `role="dialog"` and `aria-modal="true"`, there is an `aria-live` announcer for card/deck changes, and all modal buttons are keyboard-focusable with a proper tab trap. Empty-state messages are clearer and announced to assistive tech.

- **Prompt changes that improved AI output:** I asked the AI to include accessibility features (aria attributes, focus management), explicit button types, and to avoid mutating filtered views — this led to safer state-handling and clearer UI behavior.

---

## Instructions:

- Serve the folder (e.g., `python3 -m http.server 8000`) and open `http://localhost:8000`.
- Use the UI to create decks, add/edit/delete cards, export/import JSON, and try keyboard navigation (Space to flip, arrow keys to navigate).

## Files of interest:

- `index.html` — UI skeleton and modals
- `styles.css` — styles and flip animation
- `storage.js` — safe LocalStorage helpers
- `app.js` — main application logic, modal focus-trap, import/export
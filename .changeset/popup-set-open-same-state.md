---
"@ui-sdk/core": patch
---

A popup's `setOpen` does nothing when the popup already has that state or is changing to it, as its JSDoc says. A page that writes `open` back as it changes, like an Effect UI or lit-html view setting a web component's `open` property or attribute, no longer reopens a menu it just opened, so focus stays where the keys put it.

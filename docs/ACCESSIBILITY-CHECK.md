# Manual accessibility check

Automated audits cover only part of accessibility. This is the part a person
has to do. Record every row, including the ones that pass, with the date,
device, browser and screen reader versions.

**Set-up used:** e.g. VoiceOver + Safari on an iPhone; NVDA + Firefox on
Windows; keyboard only in Chrome. Test the public site in a private window.

| # | Page | Do this | Passes when | Result | Notes |
|---|---|---|---|---|---|
| 1 | Home, first visit | Load the page and wait | The opening animation can be skipped with any key or tap, and focus lands on the page | | |
| 2 | Home | Press Tab from the top | A "skip to content" link appears first and works | | |
| 3 | Home | Tab through everything | Focus is always visible and never trapped | | |
| 4 | Home | Screen reader: list headings | One main heading; story headlines are headings in a sensible order | | |
| 5 | Home | Screen reader: list links | Every link says where it goes ("Read more" alone fails) | | |
| 6 | Section page | Screen reader: move by landmark | Banner, navigation, main and footer are announced | | |
| 7 | Story | Screen reader: read the story | Headline, byline, date, then body, in that order | | |
| 8 | Story | Screen reader: reach the photo | The image has a description that makes sense, or is skipped if decorative | | |
| 9 | Any | Zoom to 200%, then 400% | Nothing is cut off; no sideways scrolling for text | | |
| 10 | Any | Narrow the window to a phone's width | Menu opens and closes by keyboard and by touch | | |
| 11 | Search | Search for a word with no results | The empty result is announced, not just shown | | |
| 12 | Any | Turn on "reduce motion" in the system settings | The opening animation and transitions stop | | |
| 13 | Crossword | On a phone, tap a square | The on-screen keyboard opens and letters go in | | |
| 14 | Crossword | Keyboard only | Every square can be reached and filled | | |
| 15 | Editor: Content | Keyboard only: add a story and save | Possible without a mouse; the save is announced | | |
| 16 | Editor: dialogs | Open and close each dialog | Focus moves into the dialog and returns to the button that opened it | | |
| 17 | Editor: errors | Leave a required field empty | The error is announced and tied to the field | | |
| 18 | Editor: publish | Press Download to publish with a screen reader | The button's name and the result are announced | | |
| 19 | Brand colours | Check text and button colours with a contrast checker | Body text at least 4.5:1; large text and controls at least 3:1 | | |
| 20 | Videos | Play a video | Captions are available | | |

For anything that fails, add: what you expected, what happened, how to
reproduce it, and which WCAG 2.2 success criterion it falls under.

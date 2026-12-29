# clara-marquardt.com

Static homepage and booking pages, served by GitHub Pages.

- `book/` talks to the booking backend (a Google Apps Script web app, URL in `book/config.js`). No secrets live here.
- `book/cancel` cancels a booking from the link in the confirmation email, only after a click.

# timer

A simple, customizable count down timer built with Vue 3 and Parcel.

[Check it out](https://timer.spaghet.me)

- `index.html` – the timer; the gear icon opens settings
- `settings.html` – visualization and layout, fonts, sound and notifications, and (at the bottom) themes and colors; saved in `localStorage`
- `minimal.html` – legacy link; switches to the Minimal theme and redirects

## Development

```sh
npm ci
npm run dev     # local dev server
npm test        # unit tests for time/settings helpers
npm run build   # outputs to dist/
```

## Deploy

Pushes to `master` run `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to GitHub Pages.
In the repo settings, set **Pages → Source** to **GitHub Actions**.

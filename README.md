# West End Jazz website (preview)

A plain HTML, CSS and JavaScript site. There is no build step, no database and no GitHub Actions, so it runs on any web host, including the current one at xpand.net.

## See it on this computer

```bash
python3 -m http.server 8090 --bind 127.0.0.1
```

Then open http://localhost:8090 for the site and http://localhost:8090/admin.html for the editor. Opening `index.html` directly also works, but videos then open on YouTube instead of playing on the page.

## Updating the site

1. Open `admin.html`. Add or change shows, videos, photos, radio and TV times, or contact details.
2. Changes are kept in that browser only. Choose **See the website** to check them.
3. Choose **Publish**, save `site-data.js`, and upload it into the site's `data` folder, replacing the old file.

The editor cannot change the live site by itself. Only someone with the web host's upload password can do that.

## Before going live

- Replace or remove the sample 2027 shows (editor, Shows, Remove all samples).
- Fill in the radio day and time. TV times came from https://yourtv.tv/milton/schedule on December 12, 2026.
- Confirm the venue name, and the parking note shown on each show. The old site says "Convention Centre"; the ticket forms say "Conference Centre".
- Remove the `noindex` line from `index.html` so search engines can find the site.
- The old site's StatCounter visitor tracking has not been carried over.

## Files

- `data/site-data.js`: all the content
- `index.html`, `js/site.js`, `css/style.css`: the public site
- `admin.html`, `js/admin.js`, `css/admin.css`: the editor
- `js/common.js`: shared by both
- `images/`: stills from West End Jazz's own YouTube videos, and the gala picture from the old site, plus the new logo (footer) and tab icon
- `logo-ideas/`: three new logo sketches to compare. Not linked from the site; safe to delete

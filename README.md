# West End Jazz website (preview)

A plain HTML, CSS and JavaScript site. There is no build step, no database and no GitHub Actions, so it runs on any web host. The optional sign-in and one-click publishing need PHP, which has not been confirmed for the current host at xpand.net.

## See it on this computer

```bash
python3 -m http.server 8090 --bind 127.0.0.1
```

Then open http://localhost:8090 for the site and http://localhost:8090/admin.html for the editor. Opening `index.html` directly also works, but videos then open on YouTube instead of playing on the page.

## Updating the site

1. Open `admin.html` (bookmark it; the public pages don't link to it) and sign in.
2. Add or change shows, videos, photos (including the big banner photo), radio and TV times, or contact details. Changes stay in that browser until published.
3. Choose **See the Website** to check them, then **Publish Now**.

The last 30 versions are kept in `private/` on the web host as `backup-….php`. To go back, download one and use Publish, **Open a Saved File**.

On a host without PHP, the editor has no sign-in. Publish then saves a `site-data.js` file to upload into the `data` folder by hand, and only someone with the host's upload password can change the site.

## Set up the admin panel

Tested on PHP 8.5 on a local computer, not yet on the real web host.

To find out whether the host runs PHP, upload only `php-check.php`, open it in a browser, and delete it afterwards. "Yes, this will work" means it's ready. If the page says No, or shows code or downloads a file, the host doesn't run PHP.

The web host needs PHP 7.3 or newer and https.

1. Save a copy of the old site, then upload all the files here, including the `private` folder.
2. Copy `private/setup-code.example.php` to `private/setup-code.php`, put your own code in it, and upload it. Never add it to GitHub.
3. Make sure the website can save files in `data`, `images` and `private`. Most hosts allow this already.
4. Open `admin.html`, enter the setup code and choose a password.

When updating the site's files later, don't overwrite `data/site-data.js` on the host: it holds everything published there.

Forgot the password? Delete `private/password.php` on the host and repeat step 4.

## Before going live

- Replace or remove the sample 2027 shows (editor, Shows, Remove All Samples).
- Fill in the radio day and time. TV times came from https://yourtv.tv/milton/schedule on December 12, 2026.
- Venue name, address and free parking came from https://www.oakvilleconference.com on December 12, 2026.
- Send Cogeco the preview link. They sponsor West End Jazz and air it on YourTV. Ask for permission to show the YourTV and Cogeco logos (`images/yourtv.svg`, `images/cogeco.svg`, from yourtv.tv), and how they like to be credited.
- Add a sponsor line under the TV or at the bottom of the page, using Cogeco's wording if they have any. Otherwise: "West End Jazz is proudly sponsored by Cogeco".
- Remove the `noindex` line from `index.html` so search engines can find the site.
- The old site's StatCounter visitor tracking has not been carried over.

## Files

- `data/site-data.js`: all the content
- `index.html`, `js/site.js`, `css/style.css`: the public site
- `admin.html`, `js/admin.js`, `css/admin.css`: the editor
- `js/common.js`: shared by both
- `api.php`, `private/`: sign-in, publishing, password and backups
- `php-check.php`: one-file test of whether the web host runs PHP. Delete it from the host after using it
- `images/`: stills from West End Jazz's own YouTube videos, and the gala picture from the old site, plus the new logo (footer) and tab icon
- `logo-ideas/`: three new logo sketches to compare. Not linked from the site; safe to delete

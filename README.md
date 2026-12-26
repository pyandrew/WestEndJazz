# West End Jazz website

The new website for West End Jazz, replacing the current page at https://xpand.net/jazz/. It will keep that same address.

**Where things stand (December 12, 2026):** the site and its editor are built and ready for his review. Nothing has been uploaded to xpand.net yet.

It's plain HTML, CSS and JavaScript, with no build step, no database and no GitHub Actions, so it runs on any web host. Signing in and one-click publishing also need PHP, which hasn't been confirmed for xpand.net.

**Preview link:** `https://rawcdn.githack.com/pyandrew/WestEndJazz/<commit>/index.html`, using the full id of the newest commit. Each link always shows that one version. For the editor, change `index.html` to `admin.html`; changes made there stay in that person's browser.

## Before launch

Ask him for:

- [ ] His 2027 show dates. The five 2027 shows and the December 20, 2026 show on the site are samples.
- [ ] His day and time on JAZZ.FM91
- [ ] A few sentences for an About section: how West End Jazz started, who runs it, and what a night is like. The old site has no About wording to reuse. A photo of him would be nice too.
- [ ] Whether people should reserve by phone, email or both. Each show has both buttons for now. Also confirm that editor@ic.ca is the right address.
- [ ] His OK on the refreshed logo at the bottom of the page
- [ ] His OK on the donation wording, and whether donors can get a tax receipt

Ask Cogeco, who sponsor West End Jazz and air it on YourTV. Send them the preview link too.

- [ ] Permission to show the YourTV and Cogeco logos on the TV drawing
- [ ] How they like to be credited

Then:

- [ ] Add the real shows and remove the samples (editor, Shows, **Remove All Samples**)
- [ ] Fill in the radio time, and check the TV times against https://yourtv.tv/milton/schedule. They were last checked on December 12, 2026.
- [ ] Add a short About section to the home page, using his words
- [ ] Add a sponsor line under the TV or at the bottom of the page. If Cogeco has no set wording, use "West End Jazz is proudly sponsored by Cogeco".
- [ ] Decide whether he still wants visitor counts. The old site used StatCounter, and the new one has no tracking.

## Launch day

1. Save a copy of everything in the current `jazz` folder.
2. Upload only `php-check.php` to that folder, open https://xpand.net/jazz/php-check.php, then delete it from the host. "Yes, this will work" means the admin panel can be used. If the page says No, shows code or downloads a file, the host doesn't run PHP.
3. Upload the site to a temporary test folder, `jazz/new`, so the current site stays up. Include the `private` folder. Leave out `.git`, `.claude`, `.gitignore`, `README.md`, `php-check.php` and `logos`. Include `help.html` and the `help` folder: they hold the editor’s how-to guide.
4. If the host runs PHP, set up the admin panel (below). Then publish a small change with a photo to check that it works.
5. Remove the `noindex` line from `index.html` so search engines can find the site. Leave the one in `admin.html`.
6. Move everything from `jazz/new` into `jazz`, replacing the old main page, and delete `jazz/new`. Leave the old pictures and other pages where they are, in case other sites link to them.
7. Check https://xpand.net/jazz/ on a computer and a phone, and bookmark https://xpand.net/jazz/admin.html for him.

## Phase 2, after launch

- **Newsletter for upcoming shows.** Oliver is believed to have an email list he already sends to. Find out:
  - how he sends it now, and roughly how many people are on it
  - how people join and leave the list
  - whether he'd like a sign-up on the website, and whether he wants to keep his current way of sending
- **Maybe: a short "Good to Know" section** covering dietary needs, arrival time, dress and seating. Parked for now, because it could make the page too busy.

## Set up the admin panel

The host needs PHP 7.3 or newer and https. Publishing has been tested on PHP 8.5 on a local computer, but not yet on his web host.

1. Copy `private/setup-code.example.php` to `private/setup-code.php`, put your own code in it (at least 12 characters), and upload it. Never add it to GitHub.
2. Make sure the website can save files in `data`, `images` and `private`. Most hosts allow this already.
3. Open `admin.html`, enter the setup code and choose a password. There is one password, shared by everyone who edits the site.

**Forgot the password?** Delete `private/password.php` on the host and repeat step 3.

## Updating the site

1. Open the `admin.html` bookmark and sign in. The public pages don't link to it.
2. Change shows, videos, photos (including the big banner photo), radio and TV times, or contact details. Changes stay in that browser until they're published.
3. Choose **See the Website** to check them, then **Publish**, **Publish Now**.

**To go back to an earlier version:** the last 30 are kept in `private` on the host as `backup-….php`. Download one, then use Publish, **Open a Saved File**, and publish it.

**If the host doesn't run PHP:** there is no sign-in. Publish saves a `site-data.js` file instead, to upload into the `data` folder by hand. Only someone with the web host's password can change the site.

**When changing the site's code after launch:** don't overwrite `data/site-data.js` on the host. It holds everything he has published.

## Files

- `index.html`, `js/site.js`, `css/style.css`: the public site
- `admin.html`, `js/admin.js`, `css/admin.css`: the editor
- `js/common.js`: shared by both
- `data/site-data.js`: all the content
- `api.php`, `private/`: sign-in, publishing, password and backups
- `php-check.php`: tests whether a web host runs PHP
- `images/`: stills from West End Jazz's YouTube videos, the gala picture from the old site, the new logo and tab icon, and the YourTV and Cogeco logos from yourtv.tv
- `help.html` and `help/`: the illustrated how-to guide and video, opened from the editor’s Help button
- `logos/`: the logo pack, in several layouts, colours and sizes. See `logos/README.md`. Not used by the site itself

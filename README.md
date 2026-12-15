# Wedding invitation

A static, mobile-first wedding invitation built with plain HTML, CSS, and JavaScript. No build step needed.

## Flow

1. Envelope intro with a wax seal monogram
2. Invitation with the couple's names and parents
3. Couple portrait in an arch frame
4. Save the date scroll (pull or tap the tassel) with a live countdown and an "Add to calendar" button
5. Event cards (Haldi, Sangeet, Vaidik, Varmala, plus Mehendi and Reception themes)
6. Location map (tap the lantern) with "Get directions" and "Copy address" buttons
7. Closing message

After the main ceremony ends, the countdown changes to a thank-you message and the calendar button hides.

## Customize

Edit **`config.js`** for everything shown on the page: names, parents, monogram, dates, events, venue, and family signature.

To use your own photo, put it in `images/` and set `coupleImage` in `config.js`. A 4:5 portrait works best. WebP keeps it small:

```bash
cwebp -q 80 -resize 900 0 photo.png -o images/couple.webp
```

### Also update `index.html` by hand

Link previews (WhatsApp, Instagram, Facebook) are read without running JavaScript, so they can't use `config.js`. If the names, date, or venue change, also update these in the `<head>` of `index.html`:

- `<title>` and `og:title`
- `description` and `og:description`
- `og:image` (the preview picture is `images/og.jpg`, 1200×630)

## Run locally

```bash
python3 -m http.server 4321
```

Then open http://localhost:4321.

## Deploy

Drag this folder onto https://app.netlify.com/drop, or connect the folder's Git repo to Netlify, Vercel, or GitHub Pages. No build command is needed; the publish directory is the folder root.

After the first deploy:

1. In `index.html`, change `og:image` from `images/og.jpg` to the full URL, for example `https://your-site.netlify.app/images/og.jpg`. WhatsApp needs the full URL to show the picture.
2. Add `<meta property="og:url" content="https://your-site.netlify.app/" />` next to it.
3. Redeploy, then paste the link into a WhatsApp chat to check the preview.

Whenever you change `style.css`, `script.js`, or `config.js`, bump its `?v=` number in `index.html` so returning guests get the new version.

# Terrain website

Plain HTML site — edit in Cursor, preview locally, upload to Porkbun when ready.

## Preview locally

From this folder, run:

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

Stop the server with `Ctrl+C`.

## Upload to Porkbun

1. Log in to [Porkbun](https://porkbun.com) → **Domain Management** → your domain → **Static Hosting**.
2. Get your **FTP credentials** from that page.
3. Connect with [FileZilla](https://filezilla-project.org/) (or any FTP client).
4. Upload **everything in this folder** to the remote site root:
   - `index.html`
   - `css/`
   - `js/`
   - any images you add later

Do **not** upload this README unless you want it public.

## Project structure

```
terrain-site/
├── index.html      # main page
├── css/styles.css  # styles
├── js/main.js      # small scripts
└── README.md       # notes (not for upload)
```

## Add a CMS later

When you need non-developers to edit content, you can migrate to Astro + a headless CMS without changing Porkbun hosting.

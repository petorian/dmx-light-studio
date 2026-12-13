# Website discoverability and publication

The public website is English. The existing user guide is available in English
and Dutch. Do not translate the rest of the site into duplicate landing pages.
The project remains source-available under PolyForm Noncommercial 1.0.0, free for
personal and other permitted noncommercial use. Do not label it OSI open source.

## One build, stable URLs

Run `tools/build-installer.py --output tmp/CHOOSE-A-NEW-DIRECTORY` in the existing
manual build environment (Pillow is already required by the PDF build).
No new website runtime dependencies or services are used. The existing pinned
ESP Web Tools installer dependency is unchanged.

The builder copies the already-built firmware and paired manuals, then calls
`tools/site_seo.py`. It does not rebuild or flash firmware. SEO configuration is
in `installer/_site.json`:

It also generates an isolated browser demo from the real app assets through
`tools/build_preview.py`. Edit `data/` to change the app appearance; do not keep a
second copy of the interface. `installer/preview-receiver.js` supplies synthetic
example data and intercepts device actions for the website only. The demo is not
embedded in the ESP32 and does not change manual screenshots.

- `base_url` includes the GitHub Pages project subdirectory and trailing slash.
- `pages` defines the unique title, description and language for each page.
- `google_site_verification` and `bing_site_verification` accept an optional
  verification token, without the surrounding HTML tag. Empty values emit no tag.
- `repository_description` and `github_topics` document the repository settings.
  They are not automatically changed by every website build.

Every build generates canonical URLs, Open Graph and Twitter cards, JSON-LD,
a favicon link and `sitemap.xml`. The homepage canonical is the project root,
including when it is visited as `index.html`. The sitemap contains seven HTML
pages and the existing English and Dutch PDF documents. It excludes verification
files, firmware manifests, raw binaries and image assets. There are no fabricated
last-modified dates. Adding an HTML page without registering metadata fails the
build, so a sitemap entry cannot silently be forgotten.

Only the two real translations of the user guide get reciprocal `en`, `nl` and
`x-default` alternates. PDF language alternates appear in the XML sitemap.

Online manuals extract embedded screenshots to shared, content-addressed image
files. Screenshots load lazily with explicit dimensions. The original standalone
HTML and PDF files under `output/` stay unchanged for offline use. The homepage
uses responsive WebP screenshots with a JPEG fallback, and the 1200 × 630 social
preview is generated from the existing project screenshot and branding.

## Validation

```sh
python tools/check-site-seo.py tmp/YOUR-BUILD
node tools/check-project-site.cjs PATH_TO_PLAYWRIGHT tmp/YOUR-BUILD
```

The Python check validates metadata, language alternates, JSON-LD, sitemap URLs,
image dimensions, internal files and fragment targets, verification-file bytes,
and unchanged firmware/license content. The browser check serves the actual
`/dmx-light-studio/` prefix, checks mobile layouts, navigation, keyboard access,
text contrast and both guide languages. It does not touch USB or a controller.

Publish the generated directory through the existing `gh-pages` process and
check GitHub's **pages build and deployment** result. Verify the public URLs,
including the sitemap and social image, after deployment. Keep Google/Bing
verification files and tokens in future builds.

## Google Search Console

Use the URL-prefix property:
`https://petorian.github.io/dmx-light-studio/`.
Do not choose a DNS Domain property for `github.io`; the project does not control
that domain's DNS.

The provided `googlef0dd7f2301f2c5d7.html` verification file is stored in
`installer/`. The builder copies it byte-for-byte to the site root; it is not a
content page and receives no title, navigation or sitemap entry.

1. Open that property in Search Console and click **Verify** using the HTML-file
   method. The file must remain online after verification.
2. Submit `https://petorian.github.io/dmx-light-studio/sitemap.xml` under Sitemaps.
3. Inspect the homepage and request indexing once. Use URL Inspection to see the
   selected canonical and crawl result. Do not repeatedly submit every URL.

The alternative HTML-tag method uses `google_site_verification` in `_site.json`.
Use the exact token from Google; the HTML-file name is not that token.

## Bing Webmaster Tools

The simplest route is to import the verified property from Google Search Console.
Alternatively, add the same site URL manually, choose the meta-tag method and
put the `msvalidate.01` content in `bing_site_verification`. Publish the build,
click Verify in Bing and submit the same sitemap. No analytics, DNS changes,
IndexNow service, API-key rotation or recurring indexing job is required.

## robots.txt and indexability

A file at `/dmx-light-studio/robots.txt` does not control this host. Only
`https://petorian.github.io/robots.txt` is authoritative. The project build does
not generate a misleading project-local robots.txt. At audit time the root file
returned 404, so it did not provide a crawl disallow rule. Submit the sitemap in
Search Console and Bing instead. GitHub Pages does not let this project set
arbitrary HTTP headers such as a PDF canonical or X-Robots-Tag.

The SoftwareApplication data describes the real supported hardware, a zero-price
noncommercial offer and the existing license. No reviews, ratings, download
counts or GitHub stars are presented as ratings. The schema is valid, but Google's
software-app rich result additionally expects genuine review/rating data; no rich
result or ranking is promised.

## Community and one-time repository settings

The repository description, homepage link and relevant topics are configured on
GitHub. Discussions is enabled for questions and sharing setups, photos, videos
and profiles. Issues are reserved for reproducible bugs; SUPPORT.md, CONTRIBUTING.md
and issue contact links direct users to self-service help first. No moderation
bots, mailing lists, analytics or new external communities are added. Replies
and future updates depend on the maintainer's spare time. Ko-fi remains optional.

GitHub's repository social-preview image is a separate setting from website
Open Graph metadata. Upload the generated `assets/social-preview.jpg` under
repository Settings → General → Social preview if desired. The normal repository
metadata API does not provide an upload operation for that image.

No release is invented by this SEO work. The Releases link points to GitHub's
actual releases; the current preview installer is linked separately and remains
available even before a formal GitHub Release is published.

## References

- [Google: verify ownership](https://support.google.com/webmasters/answer/9008080)
- [Google: build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Google: software application structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Google: localized pages](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google: robots.txt placement](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt)
- [Bing: verification and Search Console import](https://blogs.bing.com/webmaster/2025/6/Start-Using-Bing-Webmaster-Tools-to-Improve-Your-Site-Visibility/)

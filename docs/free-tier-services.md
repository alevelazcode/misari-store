# Optional services (free tiers)

Verified **2026-12-02** from the providers' own pages. Nothing below is enabled, created or billed by
this repository. The site builds, previews and works with **every** service absent or offline.

## Contact form

### Formspree (recommended default for any static host)

- **Quota:** Free plan = 50 submissions/month; rate limit 20 posts/minute. ([plans](https://formspree.io/plans), [system limits](https://help.formspree.io/articles/form-and-project-settings/system-limits))
- **At the limit:** Formspree's help pages disagree. One says over-limit submissions are held, without
  emails, and can be reprocessed later; the other says AJAX gets HTTP `429` and HTML posts get an error page.
  The site handles `429` by saying the message was **not** sent and showing the alternative channels.
- **Free features used:** AJAX submission (`Accept: application/json`), `_gotcha` honeypot (silently
  dropped), domain restriction and Formshield basic filtering (configure in the dashboard).
- **Not free:** custom "thank you" redirect. Without JavaScript, visitors land on Formspree's own
  confirmation page.
- **Data / privacy:** hosted on AWS in the United States; processor under Standard Contractual Clauses;
  data is "stored until you delete it", but the Free dashboard shows only the last 30 days. Set a deletion
  routine and mention Formspree in the privacy policy (template already does).
- **Owner setup:** 1) create a Formspree account (owner's email); 2) create a form, copy its ID; 3) in Settings, restrict to the site domain and enable spam filtering; 4) set
  `PUBLIC_CONTACT_PROVIDER=formspree` and `PUBLIC_FORMSPREE_FORM_ID=<id>` in the host's build env; 5) rebuild. CSP automatically allows `https://formspree.io` for `form-action`/`connect-src`.
- **Replace it:** implement another adapter in `features/contact-form/model/provider.ts`.

### Netlify Forms (only if the site is hosted on Netlify)

- **Quota:** forms are "free and unlimited" on credit-based plans; the Free plan has 300 credits/month as a
  **hard limit**. When credits run out, **all sites on the account are paused** ("Site not available").
  Legacy plans also pause all sites at 100% of a metered limit. ([credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/))
- **How it works here:** `PUBLIC_CONTACT_PROVIDER=netlify` renders `data-netlify="true"`,
  `netlify-honeypot="bot-field"` and the hidden `form-name`; AJAX posts URL-encoded data to `/`; the no-JS
  path redirects to `/contacto/gracias/`. ([setup](https://docs.netlify.com/forms/setup/), [spam](https://docs.netlify.com/manage/forms/spam-filters/))
- **Risk:** the account-wide pause is a bigger failure than a form quota; monitor credits.

### Cloudflare Turnstile (not enabled)

Free plan (up to 20 widgets, unlimited challenges), but tokens **must** be validated server-side with the
Siteverify API ([docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)). This
static site has no server, so a client-only widget would be false protection. Formspree states it supports
Turnstile itself (plan availability not stated) — enable it there, not in this code.

**Spam guidance:** honeypot is on; enable the provider's domain restriction and spam filtering; never log
message bodies (this code does not).

## Media embeds (no account, no key)

| Service   | Mechanism                                                                                             | Limits / notes                                                                                                                                                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| YouTube   | `youtube-nocookie.com/embed/<id>` after click; posters are local copies of the owner's own thumbnails | No key. `pnpm sync:youtube` uses the public RSS feed (latest 15 uploads). [Privacy mode](https://support.google.com/youtube/answer/171780), [params](https://developers.google.com/youtube/player_parameters)                                                                                  |
| Instagram | Official `blockquote.instagram-media` + `embed.js`, injected after click                              | oEmbed is tokenless since 2026-05-15, ~1,000 requests/hour ([oEmbed](https://developers.facebook.com/docs/instagram-platform/oembed)). Used only by `pnpm sync:instagram` to confirm authorship. The Graph reference page still shows a token in its example — re-verify before relying on it. |
| TikTok    | Embed Player `https://www.tiktok.com/player/v1/<id>` after click                                      | The older Embed Videos flow "will be deprecated soon". ([Embed Player](https://developers.tiktok.com/doc/embed-player))                                                                                                                                                                        |

Failure behaviour: if a player cannot load, the poster area shows the browser's frame error and the
"Ver en …" direct link remains (tested with all third-party traffic blocked).

## Payments (external, seller-owned)

- **Mercado Pago "Link de pago":** the seller creates links in their own account. The official product page
  shows `mpago.la/…` and `mpago.ar/…` formats; the allowlist accepts those plus `*.mercadopago.com[.cc]`.
  Mercado Pago charges seller fees (see [costs help 33392](https://www.mercadopago.com.ar/ayuda/33392) and
  [26748](https://www.mercadopago.com.ar/ayuda/26748)); payment processing is **not** free.
- **Mercado Libre:** direct listing/store links only. No API, no price/stock sync.
- No access tokens, no checkout code, no card data in this repository.

## Analytics

None installed. If ever proposed: disabled by default, privacy-reviewed, documented here first.

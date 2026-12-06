# andriibarabash.com

Personal site of Andrii Barabash, rebuilt from scratch from
[`docs/personal-site-spec.md`](docs/personal-site-spec.md). The previous version
of this repo (an Astro site, last commit `10c4eeb`) lives in Git history only.

## What served andriibarabash.com before the rebuild

Checked on 2026-12-05 with `dig`, `whois` and `curl`, before any file was
deleted, so the switch to the new hosting is deliberate.

**Registrar:** Squarespace Domains LLC. Registered 2024-06-24, expires
2027-06-24. Transfer lock is on (`clientTransferProhibited`). Auto-renew could
not be checked from outside; Andrii confirms it at the registrar.

**DNS:** hosted by Wix, nameservers `ns8.wixdns.net` and `ns9.wixdns.net`.
No DNSSEC (no DS record).

| Name | Type | Value |
|---|---|---|
| `andriibarabash.com` | A | `185.230.63.107` |
| `andriibarabash.com` | A | `185.230.63.171` |
| `andriibarabash.com` | A | `185.230.63.186` |
| `www.andriibarabash.com` | CNAME | `cdn3.wixdns.net` |

There are no AAAA, MX, TXT or CAA records and no `_dmarc` record, so the
domain receives no email.

**What it served:** Wix's "ConnectYourDomain" error page, HTTP 404, on both
`andriibarabash.com` and `www.andriibarabash.com` (plain `http://` redirects to
`https://`). The domain points at Wix, but no Wix site is connected to it.

**The old version of this repo** had a GitHub Actions job that deployed to
Cloudflare Pages. The domain's DNS doesn't point at Cloudflare Pages, so that
version was not what andriibarabash.com served.

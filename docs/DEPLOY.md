# Deploying

The site is static HTML, CSS and about 2 KB of JavaScript. That means the
hosting requirements are almost nothing, and the free tiers are genuinely
free rather than trial periods.

**Recommendation: Cloudflare Pages.** Free with no bandwidth cap, TLS
certificates issued and renewed automatically, a global CDN, and DDoS
protection you do not have to configure. GitHub Pages would also work; the
reason to prefer Cloudflare is that it lets you set the response headers in
[`public/_headers`](../public/_headers), which GitHub Pages does not support.

---

## 1. Push to GitHub

```bash
git remote add origin git@github.com:<you>/<repo>.git
git push -u origin main
```

## 2. Create the Cloudflare Pages project

1. Sign in at <https://dash.cloudflare.com> (create a free account if needed).
2. **Workers & Pages → Create → Pages → Connect to Git**, and pick the repo.
3. When it asks for build settings, **leave the build command empty** and set
   the output directory to `dist`.

   GitHub Actions already builds and tests the site, and
   [`ci.yml`](../.github/workflows/ci.yml) uploads the exact artifact that
   passed. Letting Cloudflare build again would mean deploying something the
   tests never saw.

4. Note the project name Cloudflare assigns — you need it in step 3.

The site is now live at `https://<project>.pages.dev`.

## 3. Give GitHub Actions permission to deploy

In the repo, under **Settings → Secrets and variables → Actions**:

| Kind     | Name                      | Value                                                                     |
| -------- | ------------------------- | ------------------------------------------------------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`    | Cloudflare → My Profile → API Tokens → _Edit Cloudflare Workers_ template |
| Secret   | `CLOUDFLARE_ACCOUNT_ID`   | shown in the Cloudflare dashboard sidebar                                 |
| Variable | `CLOUDFLARE_PROJECT_NAME` | the Pages project name from step 2                                        |
| Variable | `SITE_URL`                | `https://yourdomain.com` — your canonical origin                          |

Scope the API token to Pages only. It never needs access to anything else.

## 4. Point your Squarespace domain at it

Your domain is registered with Squarespace, and there are two ways to connect
it. The first is better; the second avoids touching nameservers.

### Option A — move DNS to Cloudflare (recommended)

This is the only option that works cleanly for a **root domain**
(`yourdomain.com` with no `www`), because root domains cannot use a plain
`CNAME` and Cloudflare solves that with CNAME flattening.

1. In Cloudflare: **Add a site**, enter your domain, choose the **Free** plan.
   Cloudflare scans your existing DNS records — check that anything you still
   use, especially **MX records for email**, came across correctly. Losing your
   MX records is the one mistake here that actually hurts.
2. Cloudflare gives you two nameservers.
3. In Squarespace: **Domains → your domain → DNS settings**, switch from
   Squarespace nameservers to **custom nameservers**, and enter Cloudflare's.
4. Back in Cloudflare: **Workers & Pages → your project → Custom domains → Set
   up a domain**. Add both `yourdomain.com` and `www.yourdomain.com`.
5. Under **SSL/TLS**, set the encryption mode to **Full (strict)** and turn on
   **Always Use HTTPS**.

Nameserver changes usually take under an hour, occasionally up to 48.

> If the domain currently serves a Squarespace website, that site stops
> resolving once the nameservers move. Only do this when you are ready to
> replace it.

### Option B — keep DNS at Squarespace (subdomain only)

Workable if you are happy for the site to live at `www.yourdomain.com`.

1. In Cloudflare Pages → **Custom domains**, add `www.yourdomain.com`.
2. In Squarespace DNS, add a `CNAME` record: host `www`, value
   `<project>.pages.dev`.
3. In Squarespace, forward the root domain to `www`.

The trade-off: no `_headers` control over the root domain's redirect, and no
Cloudflare caching or WAF in front of it.

## 5. Confirm the security headers survived

```bash
curl -sI https://yourdomain.com | grep -iE 'strict-transport|x-frame|referrer|permissions|content-type-options'
```

You should see all five. The Content-Security-Policy is delivered separately,
as a `<meta>` tag in each page — Astro generates it with per-build hashes, so
it stays correct as the bundles change:

```bash
curl -s https://yourdomain.com | grep -o 'content-security-policy[^>]*' | head -1
```

Then run both through <https://securityheaders.com> for a second opinion.

---

## Notes on cost and limits

Cloudflare Pages' free tier has no bandwidth limit and no request limit. The
500 builds/month cap does not apply here, because GitHub Actions does the
building. GitHub Actions is free for public repositories.

Realistically, this site costs the price of the domain and nothing else.

## Rolling back

Every deployment is retained in the Cloudflare dashboard. **Workers & Pages →
your project → Deployments → ⋯ → Rollback** puts a previous build back
instantly, which is faster than reverting a commit and waiting for CI.

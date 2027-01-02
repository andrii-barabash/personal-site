import { esc } from './util.mjs';
import { EXAMPLE_END, EXAMPLE_START, RESULT_MARKER, TOOL_PATH, VALUE_MARKER, readPaymentRequired, renderResult } from '../lib/seller-check.mjs';

export { TOOL_PATH };

/**
 * "Check a seller before your agent pays". The build writes this page with its form;
 * the Cloudflare function (functions/tools/check-a-seller/index.js) puts a result in
 * place of RESULT_MARKER and the pasted address in place of VALUE_MARKER.
 * On a host without the function the form still shows, and submitting it changes nothing.
 */
// The made-up result the built page shows under the form, so a visitor with no paid API at hand
// can see what a result is. Fixed values: USDC on Base at Circle's published address, 1 cent,
// a made-up payout address, nothing in DNS, a signature good for 5 minutes.
function exampleResult() {
  const required = {
    x402Version: 2,
    resource: { url: 'https://api.example.com/report', description: 'A weather report for one city (an example)' },
    accepts: [{ scheme: 'exact', network: 'eip155:8453', amount: '10000', asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: '0x1111111111111111111111111111111111111111', maxTimeoutSeconds: 300, extra: { name: 'USD Coin', version: '2' } }],
  };
  const header = Buffer.from(JSON.stringify(required)).toString('base64');
  const report = { url: 'https://api.example.com/report', host: 'api.example.com', checkedAt: '', now: 1_800_000_000, status: 402, request: readPaymentRequired({ status: 402, header, body: '' }), dns: [{ outcome: 'not_published', listed: 0, malformed: 0 }] };
  return `${EXAMPLE_START}\n${renderResult(report, { example: true })}\n${EXAMPLE_END}`;
}

export function sellerCheck(site, page, { identityTracker, project, windowNote }) {
  const { url } = page;
  return `<header class="article-header">
<p class="label">Tool</p>
<h1>Check a seller before your agent pays</h1>
</header>
<p>x402 is a way for a website or an API to charge for each request, paid in a stablecoin such as USDC. Paste the address of an API that charges this way. This page asks it once, the way an agent does before it pays, and shows what the seller's payment request says: how much, in which token, to which address, how long a signed payment must stay valid, and whether the money is held first. It also asks whether the seller's own DNS lists that payout address. Nothing is paid and nothing is signed.</p>
<form class="seller-check" method="get" action="${url(TOOL_PATH)}">
<label for="seller-check-u">Address of a paid API</label>
<div class="seller-check-field">
<input id="seller-check-u" name="u" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="2000" placeholder="https://api.example.com/report" ${VALUE_MARKER}>
<button type="submit">Check seller</button>
</div>
<p class="seller-check-note">Sends one GET request, the same one an agent sends before it pays. No payment, no signature, nothing stored.</p>
</form>
${RESULT_MARKER}
${exampleResult()}
<h2 id="how-to-read">How to read the result</h2>
<ul>
<li><strong>Amount and token.</strong> A payment request gives the amount in the token's smallest units and the token as a contract address. This page calls a token USDC only when that address is the one Circle publishes for the network (on Algorand, the asset number). For any other address it shows the address, and the name the seller gives it, marked as the seller's word.</li>
<li><strong>Who gets paid, and the seller's DNS record.</strong> A seller can list its payout address in its own DNS, in a TXT record named <code>_x402-payto</code> under its domain. The record comes from a draft by Ben McAlilly, one author's proposal and not part of x402${identityTracker ? ` (<a href="${url(identityTracker.path)}">my tracker on who proves who they are</a> has more on it)` : ''}. "Listed" means the address in the request is one the domain's owner published. "Not the listed address" means the domain published an address for this network and the request names another. "Nothing published" is the usual case and says nothing either way.</li>
<li><strong>Signature valid for.</strong> The longest time the seller asks a signed payment to stay usable. A payer can sign a shorter time.${windowNote ? ` My own test agent was asked for 30 days and signed 60 seconds (<a href="${url(windowNote.path)}">build note</a>).` : ''}</li>
<li><strong>Hold, deadlines and fee.</strong> Under x402's auth-capture scheme the money can sit in an escrow contract until the seller collects it. The request then names a capture deadline, a refund deadline and the fee that may be taken. These are the numbers a payer agrees to by signing.</li>
</ul>
<h2 id="limits">What this page doesn't do</h2>
<ul>
<li>It doesn't pay, sign or send a payment header. It sends one GET request and reads the answer.</li>
<li>It gives no verdict, score or ranking, and doesn't say whether a seller is honest or a price is fair.</li>
<li>It asks DNS about the exact host in the address, not its parent domains. It reads the record's address only: the optional wallet signature and the well-known file in the draft are not checked.</li>
<li>It only reads addresses that start with https and sit on a public domain. It doesn't follow redirects, waits 5 seconds and reads at most 64 KB.</li>
<li>It stores nothing. Cloudflare, which hosts this site, handles the request like any other page view.</li>
<li>It shows no payment history. <a href="https://x402scan.achivx.com/">x402scan by ACHIVX</a> keeps a public record of x402 payments by seller.</li>
</ul>
<h2 id="where-from">Where the checks come from</h2>
<p>${project ? `They are the checks my <a href="${url(project.path)}">${esc(project.title)}</a> runs before it signs a payment, rewritten for this page to read and report without paying.` : 'They are the checks my test agent runs before it signs a payment, rewritten for this page to read and report without paying.'} It reads public documents: the x402 specification, its auth-capture scheme, and the Payout Proofs draft.</p>`;
}

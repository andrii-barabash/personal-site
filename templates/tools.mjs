import { esc } from './util.mjs';
import { RESULT_MARKER, TOOL_PATH, VALUE_MARKER } from '../lib/seller-check.mjs';

export { TOOL_PATH };

/**
 * "Check a seller before your agent pays". The build writes this page with its form;
 * the Cloudflare function (functions/tools/check-a-seller/index.js) puts a result in
 * place of RESULT_MARKER and the pasted address in place of VALUE_MARKER.
 * On a host without the function the form still shows, and submitting it changes nothing.
 */
export function sellerCheck(site, page, { identityTracker, project, windowNote }) {
  const { url } = page;
  return `<header class="article-header">
<p class="label">Tool</p>
<h1>Check a seller before your agent pays</h1>
</header>
<p>Paste the address of an API that charges over x402. This page asks it once, the way an agent does before it pays, and shows what the seller's payment request says: how much, in which token, to which address, how long a signed payment must stay valid, and whether the money is held first. It also asks whether the seller's own DNS lists that payout address. Nothing is paid and nothing is signed.</p>
<form class="seller-check" method="get" action="${url(TOOL_PATH)}">
<label for="seller-check-u">Address of a paid API</label>
<div class="seller-check-field">
<input id="seller-check-u" name="u" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="2000" placeholder="https://api.example.com/report" ${VALUE_MARKER}>
<button type="submit">Check seller</button>
</div>
<p class="seller-check-note">Sends one GET request, the same one an agent sends before it pays. No payment, no signature, nothing stored.</p>
</form>
${RESULT_MARKER}
<h2 id="how-to-read">How to read the result</h2>
<ul>
<li><strong>Amount and token.</strong> A payment request gives the amount in the token's smallest units and the token as a contract address. This page calls a token USDC only when that address is the one Circle publishes for the network (on Algorand, the asset number). For any other address it shows the address, and the name the seller gives it, marked as the seller's word.</li>
<li><strong>Pay to, and the seller's DNS.</strong> A seller can list its payout address in its own DNS, in a TXT record named <code>_x402-payto</code> under its domain. The record comes from a draft by Ben McAlilly, one author's proposal and not part of x402${identityTracker ? ` (<a href="${url(identityTracker.path)}">row B2 of my identity tracker</a>)` : ''}. "Listed" means the address in the request is one the domain's owner published. "Not the listed address" means the domain published an address for this network and the request names another. "Nothing published" is the usual case and says nothing either way.</li>
<li><strong>Signature valid for.</strong> The longest time the seller asks a signed payment to stay usable. A payer can sign a shorter time.${windowNote ? ` My own test agent was asked for 30 days and signed 60 seconds (<a href="${url(windowNote.path)}">build note</a>).` : ''}</li>
<li><strong>Hold, deadlines and fee.</strong> Under x402's auth-capture scheme the money can sit in an escrow contract until the seller collects it. The request then names a capture deadline, a refund deadline and the fee that may be taken. These are the numbers a payer agrees to by signing.</li>
</ul>
<h2 id="limits">What this page doesn't do</h2>
<ul>
<li>It doesn't pay, sign or send a payment header. It sends one GET request and reads the answer.</li>
<li>It gives no verdict, score or ranking, and doesn't say whether a seller is honest or a price is fair.</li>
<li>It asks DNS about the exact host in the address, not its parent domains. It reads the record's address only: the optional wallet signature and the well-known file in the draft are not checked.</li>
<li>It reads https addresses on public site names, doesn't follow redirects, waits 5 seconds and reads at most 64 KB.</li>
<li>It stores nothing. Cloudflare, which hosts this site, handles the request like any other page view.</li>
<li>It shows no payment history. <a href="https://x402scan.achivx.com/">x402scan by ACHIVX</a> keeps a public record of x402 payments by seller.</li>
</ul>
<h2 id="where-from">Where the checks come from</h2>
<p>${project ? `They are the checks my <a href="${url(project.path)}">${esc(project.title)}</a> runs before it signs a payment, rewritten for this page to read and report without paying.` : 'They are the checks my test agent runs before it signs a payment, rewritten for this page to read and report without paying.'} It reads public documents: the x402 specification, its auth-capture scheme, and the Payout Proofs draft.</p>`;
}

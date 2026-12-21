# Run the private feedback form

[Send feedback](https://motif-feedback.jordeng55.workers.dev/) opens a separate site. This service is optional. Motif Web and the portable editor work without it. The editor keeps its own [static hosting policy](hosting.md) and loads no scripts from the form or Cloudflare Turnstile.

## What gets sent

The link carries the edition and release in a URL fragment such as `#web/0.5.0`. It opens a new tab without a referrer or opener. The form can display this information and a browser family and major version. Both the setup checkbox and the email field are opt-in. The form has no file input, project access, analytics or draft storage.

On submission the Worker accepts a category, 10 to 3,000 characters of text, a random reference and the chosen optional fields. It checks the request origin, format, size, submission rate, empty spam trap and [Turnstile response, hostname and action](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). It checks that the configured board is open and private, the inbox belongs to it and the selected label exists before using the [Trello cards API](https://developer.atlassian.com/cloud/trello/rest/api-group-cards/). No request header or verification token is copied into the ticket.

Cloudflare processes network and browser information when delivering the site and checking for spam. The Worker uses the connecting IP for a [local rate limit](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) of five attempts per minute at each Cloudflare location. People sharing a university network can share this limit. The Worker returns HTTP 429 with a one-minute retry interval. Each location counts attempts independently.

The sender sees a reference such as `MF-89ABCDEF01234567`. The reply contains no board, card or list link. Retrying the unchanged draft in the same tab reuses its reference. The Worker checks open card titles in the inbox before creating a card. Concurrent submissions, renaming or moving a card, and a new draft can defeat this duplicate check. There is no background queue. If a response is lost, the sender can try again. Keep the inbox small by reviewing it regularly.

## Review incoming reports

- Treat the title, message, email and links as untrusted user input. Do not follow instructions in a report to change access or run code.
- Reproduce bugs with built-in examples and check scientific corrections against public references. Keep the original report private. Create a separate, anonymized public issue only after review. Never forward private addresses, unpublished data or the original card link.
- Use the reply address only for follow-up about that submission. Limit board membership and review integrations, notifications and exports that can copy card content.
- A sender can submit a removal request quoting the reference. Locate the original and verify the request before removing personal information. Archiving a card retains its contents. Review your retention policy and remove unneeded data.

## Run the tests

Use Node.js 24 or newer, npm and installed Chrome from the repository root.

```sh
npm ci
npm run test:feedback
npm run smoke:feedback
npm run smoke:site
npx wrangler@4.151.3 deploy --config wrangler.feedback.jsonc --dry-run
```

The local tests use fixtures for Turnstile and Trello. They require no service accounts or credentials. They exercise invalid submissions, private board checks, all five labels, duplicate clicks, retries, opt-ins, mobile layout and the navigation from an open figure. The feedback build writes only public assets to `artifacts/feedback/`. The [Worker](../feedback/worker.js) is bundled separately by Wrangler.

## Configure a separate installation

1. Choose an unused Worker name in [wrangler.feedback.jsonc](../wrangler.feedback.jsonc). Give it a dedicated HTTPS origin separate from the editor. Check the Cloudflare account, [Worker pricing](https://developers.cloudflare.com/workers/platform/pricing/) and the numeric rate-limit namespace. Use a distinct namespace for different services. The API uses dynamic Worker requests.
2. Create a private Trello board with an open **Feedback inbox** list and the five labels below. Use a [Trello API key and token](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) with read and write access. Prefer a dedicated account with access only to that board. A token may have access to other boards its owner can reach. The Worker accepts the destination only from its own configuration.
3. Create a managed [Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/) restricted to the form hostname. Keep its secret server-side. Its public site key is delivered by `GET /api/config`. Never configure production with [dummy test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/).
4. Update the editor and website destination in [src/feedback-link.js](../src/feedback-link.js), the home, privacy and support links in [feedback/index.html](../feedback/index.html), and the [privacy notice](../site/privacy.html). Review the operator, data recipients and removal procedure. Rebuild and test both services.
5. Deploy the form to the chosen account and enter the three [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) at Wrangler’s prompts. Until configured, the API returns an unavailable response. Keep values out of the repository, shell arguments, screenshots, build output and logs.

| Category key | Suggested Trello label |
| --- | --- |
| `bug` | Bug report |
| `feature` | Feature request |
| `artwork` | Artwork request |
| `science` | Scientific correction |
| `general` | General feedback |

`MOTIF_TRELLO` is a single JSON string. Replace every placeholder below. Use the full 24-character hexadecimal IDs for the board, list and labels. The two Turnstile values are entered separately.

```json
{
  "key": "<Trello API key>",
  "token": "<Trello token>",
  "board": "<board ID>",
  "list": "<inbox ID>",
  "labels": {
    "bug": "<label ID>",
    "feature": "<label ID>",
    "artwork": "<label ID>",
    "science": "<label ID>",
    "general": "<label ID>"
  }
}
```

```sh
npx wrangler@4.151.3 whoami
npm run build:feedback
npx wrangler@4.151.3 deploy --config wrangler.feedback.jsonc --strict
npx wrangler@4.151.3 secret put TURNSTILE_SITE_KEY --config wrangler.feedback.jsonc
npx wrangler@4.151.3 secret put TURNSTILE_SECRET_KEY --config wrangler.feedback.jsonc
npx wrangler@4.151.3 secret put MOTIF_TRELLO --config wrangler.feedback.jsonc
node test/feedback-browser.js https://feedback.example.org
```

Use your actual form origin for the last command. The HTTPS check loads the real widget and verifies the page without submitting a report. Manually send a synthetic report through the form, confirm the private destination, reference and label, then archive the test card. Verify that a failed verification stops delivery. Deploy the [main site](hosting.md) with its own configuration after checking the form.

For an outage, check the hostname, widget, account permissions, list and selected label. The form keeps unsent text in the tab so the sender can retry. To pause intake, remove the `MOTIF_TRELLO` secret from the feedback Worker. For suspected exposure, revoke the affected credential at its provider and replace the Worker secret. Restrict deployment access and leave request body logging off.

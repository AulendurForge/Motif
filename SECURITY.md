# Security and research data

## Report a security concern

Use GitHub’s private **Report a vulnerability** control under the repository’s Security tab when available. If that control is unavailable, open a public issue asking the maintainers for a private contact method without sharing the vulnerability, code, files, or data. Include the affected version, platform, and a minimal synthetic example only in private correspondence.

## Product feedback

**Help → Send feedback** opens an online form on a separate origin. The form loads Cloudflare Turnstile for spam protection. It receives no project, project URL, screenshot or access to the editor’s browser storage. A submission creates a card on the private Motif Trello board. Anyone with access to that board can read the message and any optional contact or setup details. Keep secrets, vulnerability details, patient information and unpublished work out of the form.

Save the receipt number if you might need to [request removal](https://motif.jordeng55.workers.dev/privacy/#feedback). Maintainers should restrict access to the board, treat reports as untrusted input and follow the [feedback service guide](docs/feedback.md) when managing credentials or reviewing tickets.

## Working with unpublished figures

- [Motif Web](https://motif.jordeng55.workers.dev/privacy/) is a static site. The host receives page requests. The editor runs in the browser with network connections disabled by its content security policy. It has no cloud project storage, account or connected assistant. Keep a downloaded project to move between browsers or hosts.
- Download Motif from [AulendurForge/Motif releases](https://github.com/AulendurForge/Motif/releases) or build from a reviewed source checkout. Treat a downloaded HTML file as executable software.
- Keep project JSON files private when needed. They can contain notes, labels, freehand drawings, and complete imported image files, including metadata. An SVG export that contains an imported raster file also embeds the source image.
- **Export → Share a clean copy** creates a separate editable project with new IDs. Notes and originals are opt-in. Inspect all content, including clipped and overlapping objects, before sharing. This feature cannot determine which details identify a participant or an unpublished study.
- The assembly shelf stores the selected artwork, original image files, thumbnails and any included references in this browser profile. It is independent of draft recovery. Remove entries under **Templates → My assemblies**. Named palettes store the palette name and color codes. Delete them under **Edit → Lab palettes**. Leave both features unsaved on shared devices.
- The offline editor defaults to **Session only**. Turning on recovery stores complete projects, notes and original images in the browser profile without application-level encryption. Sharing a browser profile or hosting untrusted scripts on the same origin can expose those drafts. Use **File → Recovery & recent projects → Forget all and switch to session only** to clear local drafts and checkpoints for this editor. This leaves downloaded files and any system backups in place.
- The local server listens on loopback. Keep it on a trusted computer. It has one active document, no account isolation and no database encryption. Local history and image data can outlive a deleted object. Protect backups and synchronized folders accordingly.
- The included MCP tools omit imported raster pixels from their responses. A connected client can still receive labels, vector art, notes, and structure. It can commit edits and may have independent filesystem tools. Only connect clients appropriate for the data.
- Use synthetic examples in bug reports. Do not post private research, patient data, personal details, or unpublished figures to public issues.

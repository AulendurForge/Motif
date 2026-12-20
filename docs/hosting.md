# Hosting a static copy

The static site uses the same HTML as the standalone editor. Each visitor works in their own browser. A separate local service supports SQLite autosave and an optional MCP client on a single trusted computer.

## Preview the static editor

From a source checkout with Node.js 24 or newer, build the app and serve only its static output. The preview command uses Python 3.

```sh
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit [the local preview](http://127.0.0.1:8000/). The status should say **Offline**. This describes how the editor operates after loading. Open a sample, change a label, save a project, reload, and reopen the saved file. Confirm that the browser makes no calls to `/state` or external asset providers.

## Publish the static editor

1. Use a static HTTPS host with a dedicated origin. Publish **only** the generated `dist/index.html` as the page. Do not serve the repository, a home directory, local projects, or a database.
2. Serve the file as UTF-8 HTML. Leave the built-in content security policy intact. The page includes its script, CSS, vector library, and software notices. It uses data and blob URLs for previews and downloads.
3. Use a host that leaves the page contents alone. Avoid analytics scripts and script injection. Explain what the host may log, including page requests and IP addresses.
4. Test in a clean browser session, with network access disabled after loading. Check that **Save copy** and the SVG, PNG, TIFF and print controls still work. Link to a versioned offline release alongside the page.

Browser recovery is optional. Drafts and personal assemblies are associated with the editor path. Changing the path or origin can make earlier work appear unavailable. Remind users to download important projects and assemblies before a migration.

**Never expose the local workspace server to the public internet.** `web.js` serves a single active document and has no user accounts or project isolation. Its loopback binding and request checks belong to a local development and editing workflow. A static page does not start MCP or provide server-side autosave.

A student can save a project locally and send it to a collaborator through the lab’s own approved file-sharing channel. For unpublished data, prefer a trusted offline download and follow institutional requirements.

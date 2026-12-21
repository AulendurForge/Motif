# Third-party notices

## Standalone editor

The portable editor includes the following materials. Its HTML source embeds the software notices and CC0 legal text.

| Component | Use | Terms |
| --- | --- | --- |
| [Zod](https://github.com/colinhacks/zod) | Project and edit validation | [MIT notice](LICENSES/Zod.txt) |
| [esbuild](https://github.com/evanw/esbuild) | Browser bundle and generated helpers | [MIT notice](LICENSES/esbuild.txt) |
| [Bioicons](https://github.com/duerrsimon/bioicons) | Selected scientific illustrations | [Individual sources and creators](artwork/bioicons.csv) · [CC0 1.0](LICENSES/CC0-1.0.txt) |

Motif uses local system fonts. The editor does not ship font files. A print engine may embed subsets in exported PDFs. Fonts remain subject to their respective terms.

## Optional hosted accounts

The account page and Worker use [SimpleWebAuthn](https://simplewebauthn.dev/) under the MIT license. The browser bundle includes the package notice. The offline app and static-only edition omit these libraries.

## Development and local workspace

The source checkout uses npm to install packages under their own licenses. These include the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [resvg-js](https://github.com/yisibl/resvg-js), and [Playwright](https://github.com/microsoft/playwright). The [lockfile](package-lock.json) records versions, resolved dependencies, and license identifiers where available. The download kit excludes Node packages and native binaries.

## Scientific context

The MAPK examples use simplified, original drawings informed by Reactome’s [RAF/MAP kinase cascade](https://reactome.org/content/detail/R-HSA-5673001) and [nuclear events](https://reactome.org/content/detail/R-HSA-450282). Motif contains no Reactome diagram exports. Review each interaction and use the appropriate scientific citations for the claim in your work.

The [cell biology drawing notes](artwork/cell-biology.md#reading-the-symbols) link to the literature behind the symbols and example assemblies. The collection contains original Motif drawings. Research references and their figures retain their own terms.

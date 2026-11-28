# Documentation Site

The developer documentation for this project, built with [Docusaurus](https://docusaurus.io/). Pages are in `docs/`; their order is set in `sidebars.ts`.

## Commands

Run these from the **project root**. Install the site's dependencies once first:

```bash
npm --prefix docs-site ci
```

| Command              | What it does                           |
| :------------------- | :------------------------------------- |
| `npm run docs:dev`   | Starts a local server with live reload |
| `npm run docs:build` | Builds the site into `docs-site/build` |
| `npm run docs:clear` | Clears the Docusaurus cache            |

The build fails on broken links and anchors. Diagrams use Mermaid code blocks.

## Deployment

`.github/workflows/docs.yml` builds the site on pull requests, and deploys it to GitHub Pages on pushes to `master`. No manual deploy step is needed.

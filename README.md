# @sitepool/starter-blog

[Astro](https://astro.build) template for a blog, on sitepool CMS: posts with categories and authors, an archive and
an RSS feed, set for reading. The colours of the whole website are mixed from a single accent colour.

It needs a project in [sitepool](https://sitepool.io) CMS; without one it builds an empty site.

> This repository is a read-only mirror. Every release is one commit and one tag, written by our build
> pipeline; development happens elsewhere, and changes made here would be overwritten.

## Setup

**A project created in the CMS with the template "Blog" already has this code** in its repository, together with
the content types and sample content it reads. Clone that repository and follow its `CLAUDE.md`. There is nothing to install from here.

To start without it:

```sh
npm create astro@latest -- --template sitepool/starter-blog
```

Then make `package.json` your own: give it a name, set `"private": true` and remove `license`, `repository`, `homepage`,
`files` and `publishConfig`. Run `npm run format` once afterwards: `create astro` saves the file without its last line break, and
`npm run check` would complain. Copy `.env.example` to `.env` and fill in the address and the token of your project's delivery
API. The content types have to exist in the CMS, see [CLAUDE.md](https://github.com/sitepool/starter-blog/blob/main/CLAUDE.md).

Do not copy the files out of `node_modules` after an `npm install`: npm renames `.gitignore` there, and the `.env` with your
token would end up in Git.

| Command | |
| --- | --- |
| `npm run dev` | development server on `http://localhost:4321` |
| `npm run build` | builds the website into `dist/` |
| `npm run check` | types, rules and format |
| `npm run format` | formats all files |

Astro 7, Node 24 or newer. `SITE_URL` is the public address of the website, for canonical links, the feed and the sitemap.

## What is inside

- Posts, categories and authors with pages of their own, the archive by year and related posts
- An RSS feed per locale, `/rss.xml`. Its addresses come from `SITE_URL`; without it they point to `http://localhost:4321`
- Content typed from its schema, through
  [`@sitepool/cms-loader`](https://www.npmjs.com/package/@sitepool/cms-loader)
- Menus for header and footer
- Every content locale of the project, with `hreflang` and a language switch
- Title, description, Open Graph, sitemap and `robots.txt`
- The site search and fields that can be edited on the draft site
- Fixed words in German and English

[CLAUDE.md](https://github.com/sitepool/starter-blog/blob/main/CLAUDE.md) explains the code to people and to coding agents.

## Versions

[CHANGELOG.md](https://github.com/sitepool/starter-blog/blob/main/CHANGELOG.md). A website is a copy of the template, so a new version
changes nothing in it.

## Questions and security

Issues and pull requests are switched off here. Customers reach us through the support of the platform. Please report
a vulnerability privately under
[Security → Report a vulnerability](https://github.com/sitepool/starter-blog/security/advisories/new).

## License

[MIT](https://github.com/sitepool/starter-blog/blob/main/LICENSE). The typeface Literata in `src/fonts/` is under the [SIL Open Font License](https://github.com/sitepool/starter-blog/blob/main/src/fonts/literata-OFL.txt).

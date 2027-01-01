# CLAUDE.md

A blog whose content comes from sitepool CMS. The build is static, made with Astro; the platform builds and publishes the blog
with every release and with every push to the branch of an environment.

The template comes with a made-up blog about gardening on a balcony ("Small Greens"). Texts, images and people are examples.

## What to replace

In the CMS:

- **Website** (`site`): name, logo, claim, email, footer text.
- **Legal notice** and **Privacy**: both pages hold nothing but a placeholder. Do not publish without texts of your own.
- Posts, categories, authors and "About this blog", and the sample images in the media library.

In the code:

- `--accent` in `src/styles/site.css`. The field of colour at the top, the text colour, links and lines are mixed from it. As the
  colour of links it must be readable on that field (contrast of at least 4.5:1).
- The typeface Literata is in `src/fonts/` (SIL Open Font License, the licence text next to it). Put another typeface there in the
  same way and enter it in `site.css`, then the website asks no third-party server.

## Setup

The connection to the CMS is in a `.env` (`CMS_DELIVERY_URL`, `CMS_DELIVERY_TOKEN`) that is never committed. It is
created by the prompt the CMS offers for copying under **Git access → Set up locally**; the prompt contains a
one-time link that is valid for five minutes. If it has expired, copy a new one from the CMS.

Without a `.env` the project still builds, just without content. The same goes for an environment that has no active
release yet.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build
npm run check    # types, rules, format
npm run format   # formats all files
```

**Run `npm run check` before every commit.** It checks the types (`astro check`, also against the schema of the CMS), the
rules (Oxlint, `.oxlintrc.json`) and the format (Oxfmt, `.oxfmtrc.json`: four spaces, single quotes, 140 characters per
line). `npm run format` repairs the format. A build on the platform fails on none of these checks, it only runs `build`.
For VS Code, `.vscode/extensions.json` recommends the extensions for Astro and Oxc.

Node ≥ 24. The platform takes the lowest major version it offers that satisfies `engines.node` in `package.json`. For a
newer one, raise the lower bound (`>=26`).

## Content types

The slugs of the types and fields are English because the code asks for them. If you rename one in the CMS, change it in
`src/lib/site.ts` and `src/components/` as well. The display names are yours to choose.

| Type | Address | Fields |
| --- | --- | --- |
| `post` | `/blog/<slug>/` | `date`, `description` (teaser), `image`, `author`, `categories`, `body` |
| `category` | `/category/<slug>/` | `description` |
| `author` | `/author/<slug>/` | `image`, `bio` |
| `page` | `/<slug>/` | `description`, `image`, `body` |
| `site` | none, one entry for the website | `name`, `logo`, `claim`, `archive`, `email`, `footer` |
| `navigation` | none, the menus `main-menu` (header) and `footer-menu` (footer) | `items`: `label`, `target` (page or category) or `url` |

- **Addresses:** `blog`, `category` and `author` are the path prefix of the content type. It is changed in the CMS, per locale, and in
  a project created in German it is German. None of it is in the code: `cmsRouteParam()` and `pathOf()` return the whole path.
- **Order:** by `date`, newest first (`src/lib/site.ts`). When a post was published or changed does not matter. A date in the future
  does not hold it back.
- **All posts** are listed by year below the page `site.archive` names. The home page shows the newest ten (`HOME_POSTS`).
- **Publishing:** categories and authors have to be published just like posts. If a published post refers to a category that is not,
  the CMS refuses the release and names both.
- Treat every field as optional: drafts are incomplete, and without free storage the images are missing.

## Feed

`/rss.xml`, and `/en/rss.xml` for every further locale, with the newest 20 posts (`FEED_POSTS`). Built in `src/lib/feed.ts`, linked in
the `<head>` and the footer. The addresses in it are absolute and come from `SITE_URL`, which is set on the platform.

## Extending it

- **New category:** create and publish it in the CMS, add it as an item to the entry "Main menu". Nothing changes in the code.
- **Tags:** create a content type `tag` with a path prefix in the CMS, and a list of references `tags` in `post`. Then enter the type
  with a component in `src/pages/[...slug].astro` (`Category.astro` as a model) and have `postsOf()` look at the field too.
- **Blocks in posts:** create block types and a list of blocks in `post` in the CMS, draw them in `Post.astro` with `CmsBlocks`, one
  component per block type in `src/blocks/<slug>.astro`.
- What is on the page carries `cmsAttrs(entry, '<field>')`. That makes it editable on the draft site with the browser extension;
  nothing of it is left on the live site.
- Images are drawn by `src/components/Picture.astro` (no `<Image />` from Astro: the platform renders the sizes).

## Languages

If the project has more than one content locale in the CMS, the website is built in each of them: the default locale without a
prefix, every other one below it (`/en/`). The switch, `hreflang`, home page and feed per locale are there. A post without a
translation is missing in that locale, in lists and feed too.

For this, mark the text fields as translatable in the CMS, enter the path prefix of the content types for the new locale and
publish every translation. The few fixed words of the interface ("Menu", "All posts") are in `src/lib/site.ts`, in German and English.

## SEO

`src/components/CmsHead.astro` writes everything search engines and social networks read: title, description, `robots`,
canonical, `hreflang`, Open Graph and the Twitter card. `Base.astro` only passes the
fallbacks. The feed and the date of a post are in `Base.astro`.

Details per entry: add "SEO details" in the CMS under *Content types → Suggestions*. This creates the block type `seo`,
`CmsHead` finds it on any entry, and `seoOf(entry)` in `src/lib/cms.ts` reads it. What is empty there comes from the entry. On
the "Website" entry the details apply to the home page, and their image to every page without one of its own. The block never
shows on the page itself.

**Sitemap:** `cmsSitemap()` in `astro.config.mjs` writes `/sitemap.xml` from the finished pages after every build, pages of your
own included. Left out are pages with `noindex`, pages whose canonical names another address, and the error page; the build
log says how many. The date is the day the entry was published (`sitepool:modified` from `CmsHead`).
Pages that list other entries pass `listing` to `Base` for this and have no date.
A `public/sitemap.xml` of your own wins.

**robots.txt:** `cmsRobots()` behind it writes `/robots.txt`: everything may be read, and the sitemap is named.
`cmsRobots({ disallow: ['/search/'] })` blocks paths, `cmsRobots({ aiTraining: false })` the crawlers that collect training data
for AI; AI search services, which link to the website, stay allowed. The file cannot keep a page out of the search results.
That is what `noindex` is for, and it only works on a page that is **not** blocked. A `public/robots.txt` of your own wins.
Whether an environment (staging, for example) may appear in search engines at all is set in the CMS under *Environments*.

## Search

`src/components/CmsSearch.astro` appears when the search is switched on for the environment in the CMS, with the next build. Indexed
is `<main>` without `nav` and without anything marked `data-search-ignore`. All lists of posts carry
it, so that the search finds the post and not every list it is in. A Content Security Policy needs the search host in
`connect-src`.

## Files all templates share

`src/content.config.ts`, `src/lib/cms.ts`, `src/styles/richtext.css` and the components `Cms*.astro` come from the platform
unchanged. Keep your own code in `src/lib/site.ts`, `src/styles/site.css` and components of your own, then later improvements
stay easy to take over.

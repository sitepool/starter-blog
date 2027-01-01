import { overviewPath } from './cms';
import { categoriesOf, feedPath, FEED_POSTS, loadSite, pathOf, type PostFields } from './site';

/**
 * The RSS feed of one locale: the newest posts with title, teaser, date and categories. All addresses are absolute,
 * because a feed reader does not know the website.
 */
export async function feed(origin: URL | undefined, locale?: string): Promise<Response> {
    const site = await loadSite(locale);
    const url = (path: string) => escape(new URL(path, origin).href);
    const name = site.settings.name ?? 'Blog';

    const items = site.posts.slice(0, FEED_POSTS).map((post) => {
        const { date, description } = post.data as PostFields;
        const link = url(pathOf(post));

        return [
            '<item>',
            `<title>${escape(post.data.cms.title)}</title>`,
            `<link>${link}</link>`,
            `<guid>${link}</guid>`,
            date && `<pubDate>${new Date(date).toUTCString()}</pubDate>`,
            description && `<description>${escape(description)}</description>`,
            ...categoriesOf(post, site).map(({ category }) => `<category>${escape(category.data.cms.title)}</category>`),
            '</item>',
        ]
            .filter(Boolean)
            .join('\n');
    });

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '<channel>',
        `<title>${escape(name)}</title>`,
        `<link>${url(overviewPath(site.locale, site.locales))}</link>`,
        `<description>${escape(site.settings.claim ?? name)}</description>`,
        `<language>${escape(site.locale)}</language>`,
        `<atom:link href="${url(feedPath(site))}" rel="self" type="application/rss+xml"/>`,
        ...items,
        '</channel>',
        '</rss>',
        '',
    ].join('\n');

    return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

/** For XML: special characters escaped, and without the control characters that must not occur in it at all. */
function escape(text: string): string {
    return (
        text
            // XML 1.0 does not allow these control characters; finding them is what the expression is for.
            // oxlint-disable-next-line no-control-regex
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
            .replace(/[&<>"']/g, (character) => ENTITIES[character]!)
    );
}

import type { APIRoute } from 'astro';
import { siteLocales } from '../../lib/cms';
import { feed } from '../../lib/feed';

/** The feed of every further content locale, `/en/rss.xml`. */
export async function getStaticPaths() {
    const locales = await siteLocales();

    return (locales?.locales ?? []).filter((locale) => locale !== locales?.defaultLocale).map((locale) => ({ params: { locale } }));
}

export const GET: APIRoute = ({ site, params }) => feed(site, params.locale);

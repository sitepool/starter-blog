import { getCollection, getEntry } from 'astro:content';
import { cmsBreadcrumbs, cmsLookup, getContentLocales, getContentTypes } from '@sitepool/cms-loader';
import type { CmsBreadcrumb, CmsContentLocales, CmsEntryMeta, DeliveryContentType } from '@sitepool/cms-loader';

/**
 * What the generic pages need: every content type with its entries.
 *
 * Generic means that this code does not know which content types a project has. A real page asks for
 * its collection by name, getCollection('page'), and gets the types from the schema. This file is the
 * placeholder until then, which is why it works with a fixed entry type of its own: the generated
 * types only know the collections there were at the time of `astro sync`, so none without a
 * connection to the CMS.
 */
export interface GenericEntry {
    id: string;
    data: Record<string, unknown> & { cms: CmsEntryMeta };
}

export interface TypeWithEntries {
    type: DeliveryContentType;
    entries: GenericEntry[];
}

/**
 * The content locales of the project, the default locale first, or null without a connection to the
 * CMS. A single locale means no prefixes, no hreflang and no switch.
 */
export async function siteLocales(): Promise<CmsContentLocales | null> {
    return getContentLocales();
}

/** The overview of a locale: `/` for the default locale, `/<locale>/` for any other. */
export function overviewPath(locale: string | undefined, locales: CmsContentLocales | null): string {
    return locale === undefined || locales === null || locale === locales.defaultLocale ? '/' : `/${locale}/`;
}

/**
 * Every content type with its entries; with `locale`, only the entries of that locale.
 */
export async function allContent(locale?: string): Promise<{ configured: boolean; activeRelease: boolean; groups: TypeWithEntries[] }> {
    const cms = await getContentTypes();
    const inLocale = (entry: GenericEntry) => locale === undefined || entry.data.cms.locale === locale;
    const groups: TypeWithEntries[] = [];

    for (const type of cms.types) {
        // Without an active release all collections are empty, and Astro warns about each one that is
        // queried. The single warning of the loader says the same.
        if (!cms.activeRelease) {
            groups.push({ type, entries: [] });
            continue;
        }

        const entries = ((await getCollection(type.slug as never)) as unknown as GenericEntry[]).filter(inLocale);
        groups.push({ type, entries });
    }

    return { configured: cms.configured, activeRelease: cms.activeRelease, groups };
}

/**
 * The target of a reference field. A reference arrives as { collection, id }, the form Astro's own
 * reference() produces, so getEntry() takes it as it is. The id is the path of the target in the
 * active release: the slug, or `<locale>/<slug>` in a translation.
 */
export async function resolveReference(reference: { collection: string; id: string }): Promise<GenericEntry | undefined> {
    return (await getEntry(reference as never)) as unknown as GenericEntry | undefined;
}

/**
 * The breadcrumbs of an entry, from the root down to the entry itself. Empty for an entry without a
 * parent, then Base.astro draws none.
 */
export async function breadcrumbs(entry: GenericEntry): Promise<CmsBreadcrumb[]> {
    if (entry.data.cms.parent === null) {
        return [];
    }

    const { groups } = await allContent(entry.data.cms.locale);

    return cmsBreadcrumbs(entry, cmsLookup(...groups.map((group) => group.entries)));
}

/** The block type of the SEO details. It is written to the `<head>`, never drawn on the page. */
export const SEO = 'seo';

/** Its fields. Any of them may be missing or empty; the fallbacks are in `CmsHead.astro`. */
export interface SeoFields {
    title?: string;
    description?: string;
    keywords?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: { url: string; variants: { width: number; url: string }[] };
    noindex?: boolean;
    canonical?: string;
}

/** The SEO details of an entry, found by the block and not by the name of the field. */
export function seoOf(entry: GenericEntry | undefined): SeoFields | undefined {
    return Object.values(entry?.data ?? {})
        .flat()
        .find((item) => (item as { _type?: unknown } | null)?._type === SEO) as SeoFields | undefined;
}

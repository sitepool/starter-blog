import { cmsAlternates, cmsLookup, cmsPath, resolveTree } from '@sitepool/cms-loader';
import type { CmsAlternate, CmsContentLocales, CmsEntryLookup, CmsMenuItem, CmsReference, CmsTreeItem } from '@sitepool/cms-loader';
import { allContent, overviewPath, siteLocales, type GenericEntry } from './cms';

/**
 * What this blog knows about its content: the slugs of the content types, the order of the posts and the menus.
 * If you rename a content type or a field in the CMS, change it here and in `src/components/` as well.
 */
export const POST = 'post';
export const CATEGORY = 'category';
export const AUTHOR = 'author';
export const PAGE = 'page';
const SITE = 'site';
const NAVIGATION = 'navigation';

/** How many posts are on the home page and in the feed. */
export const HOME_POSTS = 10;
export const FEED_POSTS = 20;

export interface Image {
    url: string;
    width: number | null;
    height: number | null;
    alt: string | null;
    variants: { width: number; url: string }[];
    /** The point that stays visible when the image is cropped, 0 to 1 from the top left. */
    focalPoint?: { x: number; y: number } | null;
}

/** The fields of the content types. Any of them can be missing: drafts are incomplete. */
export interface PostFields {
    date?: string;
    description?: string;
    image?: Image;
    author?: CmsReference;
    categories?: CmsReference[];
    body?: string;
}

export interface CategoryFields {
    description?: string;
}

export interface AuthorFields {
    image?: Image;
    bio?: string;
}

export interface PageFields {
    description?: string;
    image?: Image;
    body?: string;
}

export interface Settings {
    name?: string;
    logo?: Image;
    claim?: string;
    archive?: CmsReference;
    email?: string;
    footer?: string;
}

export interface SiteContent {
    locale: string;
    locales: CmsContentLocales | null;
    configured: boolean;
    activeRelease: boolean;
    /** The posts of this locale, newest first. */
    posts: GenericEntry[];
    /** The "Website" entry of this locale, otherwise that of the default locale. */
    settingsEntry?: GenericEntry;
    settings: Settings;
    /** The page that lists all posts below its text. */
    archive?: GenericEntry;
    lookup: CmsEntryLookup;
    /** The entries of the content type "Navigation". */
    menus: GenericEntry[];
}

/** Everything a page in this locale needs besides its own entry. */
export async function loadSite(wanted?: string): Promise<SiteContent> {
    const locales = await siteLocales();
    const defaultLocale = locales?.defaultLocale ?? 'en';
    const locale = wanted ?? defaultLocale;
    const { configured, activeRelease, groups } = await allContent();

    const all = (type: string) => groups.find((group) => group.type.slug === type)?.entries ?? [];
    const inLocale = (type: string, code = locale) => all(type).filter((entry) => entry.data.cms.locale === code);

    const defaultSettings = inLocale(SITE, defaultLocale)[0];
    const settingsEntry = inLocale(SITE)[0] ?? defaultSettings;

    // By the id of the entry, so that the page of a further locale is found even if only the "Website" entry of
    // the default locale names it.
    const named = (entry?: GenericEntry) => (entry?.data as Settings | undefined)?.archive;
    const reference = named(settingsEntry) ?? named(defaultSettings);
    const archiveId = reference === undefined ? undefined : all(PAGE).find((page) => page.id === reference.id)?.data.cms.id;

    return {
        locale,
        locales,
        configured,
        activeRelease,
        posts: inLocale(POST).sort(newestFirst),
        settingsEntry,
        settings: (settingsEntry?.data ?? {}) as Settings,
        archive: archiveId === undefined ? undefined : inLocale(PAGE).find((page) => page.data.cms.id === archiveId),
        lookup: cmsLookup(...groups.map((group) => group.entries)),
        menus: inLocale(NAVIGATION),
    };
}

/** By date, on the same date by title. A draft without a date comes last. */
function newestFirst(a: GenericEntry, b: GenericEntry): number {
    const [dateA, dateB] = [(a.data as PostFields).date ?? '', (b.data as PostFields).date ?? ''];

    return dateA === dateB ? a.data.cms.title.localeCompare(b.data.cms.title, a.data.cms.locale) : dateA < dateB ? 1 : -1;
}

/** The categories of a post. `index` is their place in the field, which cmsAttrs() needs. */
export function categoriesOf(post: GenericEntry, site: SiteContent): { category: GenericEntry; index: number }[] {
    return ((post.data as PostFields).categories ?? []).flatMap((reference, index) => {
        const category = entryOf(reference, site);

        return category === undefined ? [] : [{ category, index }];
    });
}

export function authorOf(post: GenericEntry, site: SiteContent): GenericEntry | undefined {
    const reference = (post.data as PostFields).author;

    return reference === undefined ? undefined : entryOf(reference, site);
}

/** The target of a reference, or undefined if it is missing in this locale. */
function entryOf(reference: CmsReference, site: SiteContent): GenericEntry | undefined {
    return site.lookup(reference) as GenericEntry | undefined;
}

/** The posts of a category or an author, newest first. */
export function postsOf(entry: GenericEntry, site: SiteContent): GenericEntry[] {
    const { id } = entry.data.cms;

    return site.posts.filter(
        (post) => authorOf(post, site)?.data.cms.id === id || categoriesOf(post, site).some(({ category }) => category.data.cms.id === id),
    );
}

/** Up to three further posts from the same categories; the most in common first. */
export function relatedPosts(post: GenericEntry, site: SiteContent): GenericEntry[] {
    const own = new Set(categoriesOf(post, site).map(({ category }) => category.data.cms.id));
    const shared = (other: GenericEntry) => categoriesOf(other, site).filter(({ category }) => own.has(category.data.cms.id)).length;

    return site.posts
        .filter((other) => other.data.cms.id !== post.data.cms.id && shared(other) > 0)
        .sort((a, b) => shared(b) - shared(a))
        .slice(0, 3);
}

/**
 * A date from the CMS ("2026-04-19") in the language of the page. Always worked out in UTC, otherwise it shifts by a
 * day, depending on the time zone of the build server.
 */
export function formatDate(date: string, locale: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }): string {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(date));
}

/** The feed of this locale, `/rss.xml` or `/en/rss.xml`. */
export function feedPath(site: SiteContent): string {
    return `${overviewPath(site.locale, site.locales)}rss.xml`;
}

/** The menu with this slug (in the default locale), such as `main-menu`. Empty if there is none. */
export function menu(slug: string, site: SiteContent, current: string): CmsMenuItem[] {
    const entry = site.menus.find(({ data: { cms } }) => (cms.locales[cms.defaultLocale] ?? cms.slug) === slug);

    return resolveTree(entry?.data.items as CmsTreeItem[] | undefined, { lookup: site.lookup, targetField: 'target', current });
}

/**
 * The language versions for `hreflang`. The home page is no entry in the CMS, it exists in every locale of the
 * project.
 */
export function alternates(entry: GenericEntry | undefined, site: SiteContent, origin: URL | undefined): CmsAlternate[] {
    if (entry !== undefined) {
        return cmsAlternates(entry, origin);
    }
    if (site.locales === null || site.locales.locales.length < 2) {
        return [];
    }

    const href = (locale: string) => new URL(overviewPath(locale, site.locales), origin).href;

    return [
        ...site.locales.locales.map((locale) => ({ hreflang: locale, href: href(locale) })),
        { hreflang: 'x-default', href: href(site.locales.defaultLocale) },
    ];
}

/** The path of an entry. The prefix of its content type (`/blog/`) is already in it. */
export function pathOf(entry: GenericEntry): string {
    return cmsPath(entry) ?? '/';
}

/** The few words that do not come from the CMS. A further language is one more entry here. */
const WORDS = {
    de: {
        skip: 'Zum Inhalt springen',
        menu: 'Menü',
        mainMenu: 'Hauptmenü',
        footerMenu: 'Rechtliches',
        by: 'von',
        in: 'in',
        allPosts: 'Alle Beiträge',
        backTo: 'Zurück zu',
        noPosts: 'Hier ist noch kein Beitrag erschienen.',
        related: 'Auch interessant',
        undated: 'Ohne Datum',
        feed: 'RSS-Feed',
        notFound: 'Diese Seite gibt es nicht',
        notFoundText: 'Vielleicht wurde sie verschoben oder die Adresse hat einen Tippfehler.',
        toHome: 'Zur Startseite',
        home: 'Startseite',
        comingSoon: 'Hier entsteht ein Blog',
        notConnected:
            'Das Projekt ist noch nicht mit dem CMS verbunden. Im CMS unter „Git-Zugang“ den Prompt für die lokale Einrichtung kopieren und im Projektverzeichnis ausführen lassen.',
        noRelease: 'Die Umgebung hat noch kein aktives Release. Im CMS eines erstellen und aktivieren.',
    },
    en: {
        skip: 'Skip to content',
        menu: 'Menu',
        mainMenu: 'Main menu',
        footerMenu: 'Legal',
        by: 'by',
        in: 'in',
        allPosts: 'All posts',
        backTo: 'Back to',
        noPosts: 'Nothing has been published here yet.',
        related: 'Read next',
        undated: 'No date',
        feed: 'RSS feed',
        notFound: 'This page does not exist',
        notFoundText: 'It may have moved, or there is a typo in the address.',
        toHome: 'Go to the home page',
        home: 'Home',
        comingSoon: 'A blog is in the making',
        notConnected:
            'This project is not connected to the CMS yet. Copy the prompt for the local setup in the CMS under "Git access" and let an agent run it in the project directory.',
        noRelease: 'This environment has no active release yet. Create one in the CMS and activate it.',
    },
};

export function words(locale: string): (typeof WORDS)['de'] {
    return WORDS[locale.split('-')[0] as keyof typeof WORDS] ?? WORDS.en;
}

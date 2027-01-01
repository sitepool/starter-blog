// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import { cmsI18n } from '@sitepool/cms-loader';
import { cmsManifest } from '@sitepool/cms-loader/editable';
import { cmsRobots, cmsSitemap } from '@sitepool/cms-loader/seo';

// Load .env into process.env, because that is where @sitepool/cms-loader reads; Astro itself loads it
// into import.meta.env only. Variables that are already set win: the platform passes its values to a
// build from outside, and a leftover local .env must not override them.
if (existsSync('.env')) {
    process.loadEnvFile('.env');
}

// Always "static", for drafts too: a draft environment is built like any other, it only reads the
// working copies of the entries instead of a release.
export default defineConfig({
    site: process.env.SITE_URL ?? 'http://localhost:4321',
    output: 'static',
    // cmsManifest() makes a draft site editable: after a draft build it writes a manifest per page for the
    // browser extension. In any other build it removes the markers of cmsAttrs() without a trace.
    // cmsSitemap() writes /sitemap.xml from the finished pages, without those marked noindex.
    // cmsRobots() behind it writes a /robots.txt that names the sitemap and allows everything; whether an
    // environment may appear in search engines is decided in the CMS. A sitemap.xml or robots.txt of your
    // own in public/ wins.
    integrations: [cmsManifest(), cmsSitemap(), cmsRobots()],
    // Content locales: the default locale without a prefix (/contact/), every other one with it
    // (/fr/contact/). Undefined without a connection to the CMS and with a single locale, then i18n
    // stays off. No `fallback`: the CMS fills missing field values from its own fallback chain, and a
    // page without a translation is meant to be missing in that locale.
    i18n: await cmsI18n(),
});

import { cmsCollections } from '@sitepool/cms-loader';

/**
 * One collection per content type of the project, as the CMS knows them right now; none of it is
 * fixed here. A new content type in the CMS is a new collection at the next `astro sync`, with types
 * from its schema.
 *
 * The name of a collection is the slug of its content type. That is more than a convention: a
 * reference field arrives as { collection, id }, and the collection it names is the slug of the
 * target's type.
 *
 * The site also builds without a connection to the CMS (freshly cloned, no .env yet) and without an
 * active release, then without content and with a warning. To set it up, copy the prompt for the
 * local setup in the CMS under "Git access" and let an agent run it in the project directory.
 *
 * All content locales of the project end up in the same collections: an entry of the default locale
 * under its slug, any other one under `<locale>/<slug>`, so the id is the path. A reference points at
 * the target in the same locale. `cmsCollections({ locales: ['en'] })` restricts it to some locales.
 *
 * To declare collections by hand, use cmsLoader({ type: '<slug>' }) for each of them.
 */
export const collections = await cmsCollections();

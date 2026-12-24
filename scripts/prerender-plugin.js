// Pre-rendering: after the normal build, every page is rendered to plain HTML and written into the build folder, so the words,
// title, description and canonical address are in the file itself (View Source) and not only there after the scripts have run.
// Search engines and AI crawlers that do not run scripts can then read the site.
//
// The browser does not reuse this HTML: src/main.jsx clears it and draws the page as before, and it is kept hidden until then
// (index.html), so visitors see exactly what they saw before this existed.
//
// It runs inside `vite build` itself, so it does not depend on which build command the host uses. If a page fails to render,
// the build fails and the previous deploy stays live.
//
// A NEW PAGE needs three things: a <Route> in src/App.jsx, a line in PAGES below, and its address in vercel.json.
import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { servicePages } from '../src/data/servicePages.js';

const SITE = 'https://www.juxstudio.com';

// file: what gets written into the build folder. url: the address rendered. No title/description = keep the ones in index.html.
export const PAGES = [
    { url: '/', file: 'index.html' },
    // Addresses, titles and descriptions for the service pages live with their questions in src/data/servicePages.js
    ...Object.values(servicePages),
    {
        url: '/contact',
        file: 'contact.html',
        title: 'Contact | Jux Studio',
        description: 'Tell us about your product, launch or campaign. Jux Studio makes 3D product renders, motion and interactive web experiences for brands. The first call is free.',
    },
    {
        url: '/privacy',
        file: 'privacy.html',
        title: 'Privacy Policy | Jux Studio',
        description: 'How Jux Studio LLC collects, uses and protects information from visitors to juxstudio.com.',
    },
    {
        url: '/terms',
        file: 'terms.html',
        title: 'Terms & Conditions | Jux Studio',
        description: 'The terms that apply to using juxstudio.com, the website of Jux Studio LLC.',
    },
    {
        url: '/cookies',
        file: 'cookies.html',
        title: 'Cookie Policy | Jux Studio',
        description: 'The cookies juxstudio.com sets, what they are for and how to turn them off.',
    },
    // Served for every unknown address, with a 404 status (vercel.json)
    { url: '/page-not-found', file: '404.html', title: 'Page not found | Jux Studio', notFound: true },
];

const escapeAttr = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const CANONICAL_BLOCK = /<!-- canonical:start -->[\s\S]*?<!-- canonical:end -->/;
const ROOT = '<div id="root"></div>';

// Structured data for a service page: what the service is, who provides it, and where the page sits in the site
const serviceData = page => ({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Service',
            name: page.name,
            serviceType: page.serviceType,
            description: page.description,
            url: `${SITE}${page.url}`,
            provider: { '@type': 'Organization', name: 'Jux Studio', legalName: 'Jux Studio LLC', url: `${SITE}/` },
        },
        {
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
                { '@type': 'ListItem', position: 2, name: page.name, item: `${SITE}${page.url}` },
            ],
        },
    ],
});

function pageHtml(template, page, body) {
    for (const [name, pattern] of [['root element', ROOT], ['canonical block', CANONICAL_BLOCK], ['title', /<title>[\s\S]*?<\/title>/], ['description', /<meta name="description"[\s\S]*?\/>/]]) {
        if (typeof pattern === 'string' ? !template.includes(pattern) : !pattern.test(template)) {
            throw new Error(`prerender: index.html has no ${name} to fill in`);
        }
    }
    // Pictures that are not marked "eager" wait (lazy), and #root is display:none until the real page draws, so the browser
    // does not download below-the-fold pictures twice-over just because they are in this HTML.
    const lazyBody = body.replace(/<img\b(?![^>]*\bloading=)/g, '<img loading="lazy"');
    let html = template.replace(ROOT, () => `<div id="root" data-prerendered>${lazyBody}</div>`);
    html = html.replace(CANONICAL_BLOCK, () => (page.notFound
        ? '<meta name="robots" content="noindex" />'
        : `<link rel="canonical" href="${SITE}${page.url}" />`));
    if (page.title) {
        html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeAttr(page.title)}</title>`);
    }
    if (page.description) {
        html = html.replace(/<meta name="description"[\s\S]*?\/>/, () => `<meta name="description" content="${escapeAttr(page.description)}" />`);
    } else if (page.notFound) {
        html = html.replace(/<meta name="description"[\s\S]*?\/>\s*/, '');
    }
    if (page.serviceType) {
        html = html.replace('</head>', () => `    <script type="application/ld+json">${JSON.stringify(serviceData(page)).replace(/</g, '\\u003c')}</script>\n</head>`);
    }
    return html;
}

export default function prerenderPages() {
    let config;
    return {
        name: 'jux-prerender',
        apply: 'build',
        configResolved(resolved) {
            config = resolved;
        },
        async closeBundle() {
            if (config.build.ssr) {
                return;
            }
            const outDir = path.resolve(config.root, config.build.outDir);
            // Inside the project (not the build folder) so Node can find react and the other packages from it
            const ssrDir = path.join(config.root, 'node_modules', '.jux-prerender');
            const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');

            await build({
                root: config.root,
                logLevel: 'warn',
                build: { ssr: 'src/entry-server.jsx', outDir: ssrDir, emptyOutDir: true, copyPublicDir: false },
            });

            try {
                const { render } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
                for (const page of PAGES) {
                    const { html: body, errors } = await render(page.url);
                    if (errors.length) {
                        throw new Error(`prerender: ${page.url} failed to render: ${errors[0]?.stack || errors[0]}`);
                    }
                    if (body.length < 2000) {
                        throw new Error(`prerender: ${page.url} rendered almost nothing (${body.length} characters)`);
                    }
                    for (const [, asset] of body.matchAll(/["'(](\/assets\/[^"')\s?#]+)/g)) {
                        if (!fs.existsSync(path.join(outDir, asset))) {
                            throw new Error(`prerender: ${page.url} points at ${asset}, which is not in the build`);
                        }
                    }
                    fs.writeFileSync(path.join(outDir, page.file), pageHtml(template, page, body));
                    config.logger.info(`prerendered ${page.url} -> ${page.file} (${Math.round(body.length / 1024)} kB of HTML)`);
                }
            } finally {
                fs.rmSync(ssrDir, { recursive: true, force: true });
            }
        },
    };
}

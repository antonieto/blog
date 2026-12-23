// @ts-check
import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

// Tag images that link to another site so CSS can show a destination
// badge (e.g. "x.com") on hover/focus.
/** @returns {(tree: any) => void} */
function rehypeExternalImageLinks() {
	return (tree) => {
		/** @param {any} node */
		const walk = (node) => {
			if (node.type === 'element' && node.tagName === 'a') {
				const href = node.properties?.href;
				const wrapsImage = node.children?.some(
					(/** @type {any} */ child) => child.type === 'element' && child.tagName === 'img'
				);
				if (wrapsImage && typeof href === 'string' && /^https?:\/\//.test(href)) {
					try {
						const host = new URL(href).hostname.replace(/^www\./, '');
						if (host !== 'antonieto.dev') {
							node.properties.className = [
								...(node.properties.className ?? []),
								'linked-image',
							];
							node.properties['data-external-host'] = host;
							node.properties.title = `Open on ${host}`;
						}
					} catch {
						// Leave malformed URLs untouched.
					}
				}
			}
			node.children?.forEach(walk);
		};
		walk(tree);
	};
}

// https://astro.build/config
export default defineConfig({
	site: 'https://www.antonieto.dev',
	integrations: [react(), tailwind(), sitemap()],
	markdown: {
		rehypePlugins: [rehypeExternalImageLinks],
	},
});

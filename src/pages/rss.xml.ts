import rss from '@astrojs/rss';
import {getCollection} from 'astro:content';
import type {APIContext} from 'astro';

export async function GET(context: APIContext) {
	const blogs = await getCollection('blog', ({data}) => !data.draft);
	return rss({
		title: "Antonio's Blog",
		description: 'Antonio Chaires — writing about software, infrastructure, and things learned building projects.',
		site: context.site!,
		items: blogs.map((blog) => ({
			title: blog.data.title,
			description: blog.data.summary,
			pubDate: new Date(blog.data.date),
			link: `/blogs/${blog.slug}/`,
		})),
	});
}

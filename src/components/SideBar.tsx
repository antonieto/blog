import {getCollection} from "astro:content";

const blogs = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);

const SideBar = () => {
	return (
		<aside className="sticky top-8 hidden h-fit rounded-md border border-border bg-surface p-6 font-mono lg:block">
			<p className="font-bold">José Antonio Chaires Monroy</p>
			<p className="mt-1 text-sm text-fg-muted">Production Engineer @ Meta</p>
			<p className="text-sm text-fg-muted">New York City, NY</p>
			<p className="mt-1 text-sm text-fg-muted">antonioch.mon [at] gmail.com</p>
			<p className="mt-1 text-sm"><a className="text-fg underline-offset-4 hover:text-blue hover:underline" href="/resume.pdf">Resume ↗</a></p>
			<div className="my-4 border-b border-border" />
			<ul className="flex flex-col gap-3">
				{blogs.map(b => (
					<li key={b.slug}>
						<a className="text-fg underline-offset-4 hover:text-blue hover:underline" href={`/blogs/${b.slug}`}>
							{b.data.title}
						</a>
					</li>
				))}
			</ul>
		</aside>
	);
};

export default SideBar;

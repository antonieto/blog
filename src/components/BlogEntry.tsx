import {useEffect, useState, type FC, type ReactNode} from "react";
import Prose from "./Prose";
import Toc, {type ContentEntry} from "./Toc";

const BlogEntry: FC<{children: ReactNode, headings: ContentEntry[], draft?: boolean}> = ({children, headings, draft}) => {
	const [highlightIndex, setHighlightIndex] = useState(0);

	useEffect(() => {
		const els = headings
			.map(h => document.getElementById(h.slug))
			.filter((el): el is HTMLElement => el !== null);
		if (els.length === 0) return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setHighlightIndex(headings.findIndex(h => h.slug === entry.target.id));
					}
				}
			},
			{rootMargin: "-80px 0px -70% 0px"}
		);
		els.forEach(el => observer.observe(el));
		return () => observer.disconnect();
	}, [headings]);

	const showToc = headings.length >= 3;

	return (
		<>
		{draft && (
			<div className="mb-4 w-full bg-yellow px-4 py-1 text-center font-mono text-sm font-bold text-bg">
				DRAFT — not published
			</div>
		)}
		{showToc && (
			<details className="mb-6 rounded-lg border border-border bg-surface p-4 font-mono xl:hidden">
				<summary className="cursor-pointer text-sm font-bold text-fg">On this page</summary>
				<div className="mt-2">
					<Toc headings={headings} highlightIndex={highlightIndex} />
				</div>
			</details>
		)}
		<article className="flex w-full items-start gap-8">
			<Prose>{children}</Prose>
			{showToc && (
				<div className="sticky top-8 hidden shrink-0 xl:block">
					<Toc headings={headings} highlightIndex={highlightIndex} />
				</div>
			)}
		</article>
		</>
	);
};

export default BlogEntry;

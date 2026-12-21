import type {z} from "astro:content"
import {BlogSchema} from '../content/config';
import {formatDate} from '../util/date';
import type {FC} from "react";

type Blog = z.infer<typeof BlogSchema>;

interface Props extends Blog {
	href: string;
}

const BlogCard: FC<Props> = ({title, date, summary, draft, href}) => {
	return (
		<a
			href={href}
			className="group block space-y-1.5 rounded-md border border-border bg-surface p-5 hover:border-blue"
		>
			<div className="flex items-center gap-2">
				<h3 className="text-xl font-bold text-fg group-hover:text-blue group-hover:underline group-hover:underline-offset-4">{title}</h3>
				{draft && (
					<span className="rounded bg-yellow px-1.5 py-0.5 text-xs font-bold text-bg">DRAFT</span>
				)}
			</div>
			<time dateTime={date} className="block font-mono text-sm tabular-nums text-fg-muted">
				{formatDate(date)}
			</time>
			<p className="text-base text-fg/85">{summary}</p>
		</a>
	)
};

export default BlogCard;

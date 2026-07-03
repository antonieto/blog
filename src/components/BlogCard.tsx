import type {z} from "astro:content"
import {BlogSchema} from '../content/config';
import type {FC} from "react";

type Blog = z.infer<typeof BlogSchema>;

interface Props extends Blog {}

const BlogCard: FC<Props> = ({
	title,
	date,
	summary,
	draft,
}) => {
	return (
		<div className="bg-surface hover:bg-surface-hover p-4 rounded-md hover:shadow-md hover:cursor-pointer">
			<div className="flex items-center gap-2">
				<h3 className="text-red font-bold text-lg">{title}</h3>
				{draft && (
					<span className="text-xs font-bold bg-yellow text-bg px-1.5 py-0.5 rounded">DRAFT</span>
				)}
			</div>
			<span className="text-sm text-fg-muted">{date}</span>
			<p>{summary}</p>
		</div>
	)
};

export default BlogCard;

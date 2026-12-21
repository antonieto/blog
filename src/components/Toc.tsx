import {type FC} from "react"

interface Props {
	headings: ContentEntry[];
	highlightIndex: number;
	onHeadingClick?: (heading: ContentEntry) => void;
}

export type ContentEntry = {
	depth: number,
	slug: string,
	text: string
}

const Toc: FC<Props> = ({headings, highlightIndex, onHeadingClick}) => {
	if (headings.length < 3) return null;
	return (
		<nav aria-label="On this page" className="w-full max-w-72 rounded-lg border border-border bg-surface p-4 font-mono">
			<ul className="space-y-1">
				{headings.map((heading, i) => (
					<li
						key={heading.slug}
						className={`text-sm ${heading.depth === 2 ? 'ml-4' : ''} ${heading.depth === 3 ? 'ml-8' : ''} ${heading.depth > 3 ? 'ml-12' : ''}`}
					>
						<a
							onClick={() => onHeadingClick?.(heading)}
							href={`#${heading.slug}`}
							className={
								"block break-words border-l-2 py-1 pl-2 transition-colors duration-150 " +
								(i === highlightIndex
									? "border-blue font-bold text-blue"
									: "border-transparent text-fg-muted hover:text-blue")
							}
						>
							{heading.text}
						</a>
					</li>
				))}
			</ul>
		</nav>
	)
};

export default Toc;

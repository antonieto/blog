import {type FC} from "react"

interface Props {
	children: React.ReactNode
}

const Prose: FC<Props> = ({children}) => {
	return (
		<div
			className="prose max-w-[66ch] font-sans text-lg leading-[1.7] prose-p:text-fg prose-a:text-blue prose-a:underline-offset-4 prose-strong:text-fg prose-h1:text-orange prose-h2:font-bold prose-h2:text-fg prose-h3:text-fg prose-li:text-fg prose-li:marker:text-fg-muted prose-hr:border-border prose-code:rounded prose-code:bg-surface prose-code:px-[.35em] prose-code:py-[.1em] prose-code:font-mono prose-code:text-[.9em] prose-code:text-fg prose-code:before:content-none prose-code:after:content-none prose-pre:border prose-pre:border-border prose-pre:bg-surface"
		>
			{children}
		</div>
	)
};

export default Prose;

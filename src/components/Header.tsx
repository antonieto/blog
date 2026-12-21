import type {FC} from "react";

interface Props {
	pathname?: string;
	compact?: boolean;
}

const links = [
	{href: "/", label: "Posts", external: false},
	{href: "/me", label: "Me", external: false},
	{href: "https://www.linkedin.com/in/antonioch-mon/", label: "LinkedIn", external: true},
	{href: "https://github.com/antonieto", label: "GitHub", external: true},
];

const Header: FC<Props> = ({pathname = "/", compact = false}) => {
	const isActive = (href: string) =>
		href === "/" ? pathname === "/" || pathname.startsWith("/blogs") : pathname.startsWith(href);
	return (
		<header className="mb-8 font-mono">
			{compact ? (
				<p className="text-2xl font-bold leading-tight text-fg">
					<a href="/" className="hover:text-blue">Antonio Chaires</a>
				</p>
			) : (
				<h1 className="text-[clamp(1.75rem,6vw,3rem)] font-bold leading-tight text-fg">
					Antonio Chaires
				</h1>
			)}
			<nav aria-label="Main">
				<ul className="flex flex-wrap gap-x-2 text-[15px]">
					{links.map(({href, label, external}) => (
						<li key={href}>
							<a
								href={href}
								{...(external ? {target: "_blank", rel: "noreferrer"} : {})}
								aria-current={!external && isActive(href) ? "page" : undefined}
								className={
									"inline-block px-2 py-3 underline-offset-4 hover:text-blue hover:underline " +
									(!external && isActive(href)
										? "text-fg border-b-2 border-blue"
										: "text-fg-muted")
								}
							>
								{label}{external ? " \u2197" : ""}
							</a>
						</li>
					))}
				</ul>
			</nav>
		</header>
	);
};

export default Header;

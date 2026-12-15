import { useLayoutEffect } from 'react';
import Link from 'next/link';
import classNames from 'classnames/bind';
import { Container } from '../Container';
import { WorkItemMedia } from '../WorkItemMedia';
import { revealOnEnter } from '../../lib/page-enter';
import { useT } from '../../lib/i18n';
import styles from './PortfolioGrid.module.scss';

let cx = classNames.bind(styles);

// `works`: undefined/null while the query hasn't resolved yet (renders
// nothing), [] once it has and there's genuinely nothing published (renders
// the empty message below), or the real posts.
// `onOpen(index, rect)`: when given, a card opens an overlay in place
// (pages/projects.js's ProjectViewer) instead of navigating — same
// button + getBoundingClientRect() pattern as WorkFilmstrip.js's Tile.
// Omitted, cards keep the plain <Link> navigation (e.g. project-archives.js).
export default function PortfolioGrid({ works, onOpen }) {
	const t = useT();
	const projects = !works
		? null
		: works.map((work) => ({
				title: work.title,
				// WP excerpts come through as HTML (auto-generated <p>…</p>) — strip
				// tags rather than dangerouslySetInnerHTML for a one-line caption.
				excerpt: (work.excerpt ?? '').replace(/<[^>]+>/g, ''),
				year: work.workYear,
				href: `/work/${work.slug}`,
				work,
			}));

	// useLayoutEffect, not useEffect: the hidden state has to land before the
	// browser's first paint of these cards, or they flash visible for a frame.
	useLayoutEffect(() => {
		if (projects?.length) revealOnEnter(`.${styles.card}`, { stagger: 0.08 });
	}, [projects]);

	return (
		<section className={cx('component')}>
			<Container>
				{projects && projects.length ? (
					<ul className={cx('grid')}>
						{projects.map(({ title, excerpt, year, href, work }, i) => {
							const card = (
								<>
									<div className={cx('image')}>
										<WorkItemMedia work={work} />
									</div>
									<div className={cx('caption')}>
										<p className={cx('client')}>{t({ es: 'Cliente', en: 'Client' })}</p>
										<h3 className={cx('title')}>{title}</h3>
										<p className={cx('excerpt')}>{excerpt}</p>
										<p className={cx('year')}>{year}</p>
									</div>
								</>
							);

							return (
								<li key={title} className={cx('card')}>
									{onOpen && href ? (
										<button
											type="button"
											className={cx('link')}
											onClick={(e) => onOpen(i, e.currentTarget.getBoundingClientRect())}
										>
											{card}
										</button>
									) : href ? (
										<Link href={href} className={cx('link')}>
											{card}
										</Link>
									) : (
										card
									)}
								</li>
							);
						})}
					</ul>
				) : (
					projects && (
						<p className={cx('empty')}>
							{t({ es: 'Aún no hay proyectos.', en: 'No work/project yet.' })}
						</p>
					)
				)}
			</Container>
		</section>
	);
}

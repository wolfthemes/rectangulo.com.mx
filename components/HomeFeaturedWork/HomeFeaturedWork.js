import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gql } from '@apollo/client';
import classNames from 'classnames/bind';
import { Container } from '../Container';
import { ProjectViewer } from '../ProjectViewer';
import { ThumbnailShader } from '../ThumbnailShader';
import { WorkItemMedia } from '../WorkItemMedia';
import { useT } from '../../lib/i18n';
import styles from './HomeFeaturedWork.module.scss';

let cx = classNames.bind(styles);

// Matches $breakpoint-medium — same desktop-only, mouse-only gate pattern as
// WorkFilmstrip's PIN_QUERY: below this, or on touch, the preview stays
// static (no cursor to follow, and it'd just drift on scroll otherwise).
const FOLLOW_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

// How much of the remaining distance to the cursor the preview closes per
// frame — lower trails more, 1 would be an instant snap (no lerp at all).
const LERP = 0.15;

// How hard ThumbnailShader's RGBShiftEffect reacts to the preview's own lag
// behind the cursor (below) — this directly offsets a UV coordinate. 0.08
// turned out imperceptible in practice: LERP's steady-state lag is small
// except for a brief beat right after a fast mouse flick, so the effective
// offset rarely got large enough to read as a visible color fringe. Tune to
// taste — higher reads as a stronger/more constant smear.
const SHADER_STRENGTH = 0.5;

// Brief section 05/06: a curated, numbered selection (not the full archive —
// that's /projects) with a hover preview; a click opens the ProjectViewer
// overlay in place (the link href is only the new-tab / no-JS fallback).
export default function HomeFeaturedWork({ works }) {
	const t = useT();
	const [activeIndex, setActiveIndex] = useState(null);
	// Index into `works`, not the work itself — same shape as WorkFilmstrip's
	// `viewing`, so ProjectViewer gets the same onPrev/onNext here too.
	const [viewing, setViewing] = useState(null);
	// Gates the preview's visibility, not just its hover state: on the
	// fixed+transform desktop layout, `active` can flip true via a scroll
	// that moves the row under a stationary cursor (no mousemove), before
	// the preview's transform has ever been positioned — showing it then
	// flashes it at its untransformed (0,0) spot, top-left of the viewport.
	// Below FOLLOW_QUERY the preview is sticky/untransformed, so it's ready
	// from the start.
	const [ready, setReady] = useState(false);
	const layoutRef = useRef(null);
	const previewRef = useRef(null);
	const shaderRef = useRef(null);
	// Captured at click time: seeds ProjectViewer's thumbnail-morph entrance.
	const [sourceRect, setSourceRect] = useState(null);
	// Bumped on every fresh open (the list is inert behind the dialog once
	// one is, so a list click only ever happens from closed) — lets
	// ProjectViewer replay its entrance stagger without also replaying on a
	// future prev/next, which stays open and never re-hits this handler.
	const [openKey, setOpenKey] = useState(0);

	// Keyed on works?.length, not []: `works` is still null while the query
	// loads, so the component renders nothing yet and layoutRef.current is
	// null the first time this runs — with an empty dep array that bail-out
	// would be permanent, since nothing re-triggers it once real content (and
	// the ref) actually exists.
	useEffect(() => {
		const layout = layoutRef.current;
		if (!layout) return undefined;

		const mq = window.matchMedia(FOLLOW_QUERY);
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		// Target is wherever the cursor last was; current trails it a fraction
		// of the way per frame (lerp) instead of snapping straight there.
		const target = { x: 0, y: 0 };
		const current = { x: 0, y: 0 };
		// Cached rather than read via getBoundingClientRect() inside tick()
		// (a layout reflow every frame) — the preview's CSS size only changes
		// on resize, not per frame.
		const previewSize = { width: 1, height: 1 };
		let started = false;
		let raf = 0;

		// Non-follow layouts have no transform to wait on.
		setReady(!mq.matches);

		const syncPreviewSize = () => {
			const rect = previewRef.current?.getBoundingClientRect();
			if (rect?.width) previewSize.width = rect.width;
			if (rect?.height) previewSize.height = rect.height;
		};
		syncPreviewSize();
		window.addEventListener('resize', syncPreviewSize);

		const onMove = (e) => {
			if (!mq.matches) return;
			// Offset so the preview sits beside the cursor, not under it —
			// re-tuned for the larger (38rem-wide) preview so it stays clear
			// of the cursor and doesn't overshoot the viewport top as easily.
			target.x = e.clientX + 40;
			target.y = e.clientY - 170;
			if (!started) {
				// First move: jump straight there instead of lerping in from (0,0).
				current.x = target.x;
				current.y = target.y;
				started = true;
				setReady(true);
			}
			if (reduce && previewRef.current) {
				previewRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
			}
		};

		const tick = () => {
			current.x += (target.x - current.x) * LERP;
			current.y += (target.y - current.y) * LERP;
			if (previewRef.current) {
				previewRef.current.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;
			}
			// StretchEffect's own uOffset (wolf-supertheme reference): how far
			// the preview still has to travel to catch the cursor, normalized
			// by its own size so SHADER_STRENGTH reads the same regardless of
			// viewport/preview dimensions. Y flipped: screen space is
			// down-positive, UV space is up-positive.
			shaderRef.current?.setOffset(
				((target.x - current.x) / previewSize.width) * SHADER_STRENGTH,
				(-(target.y - current.y) / previewSize.height) * SHADER_STRENGTH
			);
			raf = requestAnimationFrame(tick);
		};

		layout.addEventListener('mousemove', onMove);
		if (!reduce) raf = requestAnimationFrame(tick);

		return () => {
			layout.removeEventListener('mousemove', onMove);
			window.removeEventListener('resize', syncPreviewSize);
			cancelAnimationFrame(raf);
		};
	}, [works?.length]);

	if (!works?.length) return null;

	const active = activeIndex != null ? works[activeIndex] : null;
	const viewed = viewing != null ? works[viewing] : null;

	return (
		<section className={cx('component')}>
			<Container>
				<h2 className={cx('heading')}>
					{t({
						es: (
							<>
								Trabajo
								<br />
								destacado
							</>
						),
						en: (
							<>
								Featured
								<br />
								Work
							</>
						),
					})}
				</h2>

				<div ref={layoutRef} className={cx('layout')}>
					<ol className={cx('list')}>
						{works.map((work, i) => {
							const category = work.workTypes?.nodes?.[0]?.name;
							return (
								<li key={work.slug} className={cx('item')}>
									<Link
										href={`/work/${work.slug}`}
										className={cx('link')}
										data-no-transition
										onClick={(e) => {
											// Plain click opens the in-place viewer; modified clicks keep the
											// normal link behaviour (new tab, etc.). data-no-transition keeps
											// PageTransition's capture-phase interceptor out of the way.
											if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
											e.preventDefault();
											// The hovered preview's own rect is the ideal morph source, but
											// activeIndex/ready are hover-tracking state that can lag behind
											// a fast click (or never engage at all — keyboard focus + Enter,
											// a click landing before the first mousemove sets `ready`) — fall
											// back to the clicked row itself so the morph entrance always has
											// a sourceRect and fires on every click, same as WorkFilmstrip's
											// Tile already does unconditionally.
											setSourceRect(
												activeIndex === i && ready && previewRef.current
													? previewRef.current.getBoundingClientRect()
													: e.currentTarget.getBoundingClientRect()
											);
											setOpenKey((k) => k + 1);
											setViewing(i);
										}}
										onMouseEnter={() => setActiveIndex(i)}
										onMouseLeave={() => setActiveIndex((cur) => (cur === i ? null : cur))}
										onFocus={() => setActiveIndex(i)}
										onBlur={() => setActiveIndex((cur) => (cur === i ? null : cur))}
									>
										<span className={cx('index')}>{String(i + 1).padStart(2, '0')}</span>
										<span className={cx('title')}>{work.title}</span>
										{category && <span className={cx('category')}>{category}</span>}
									</Link>
								</li>
							);
						})}
					</ol>

					<div
						ref={previewRef}
						className={cx('preview', { active: Boolean(active) && ready })}
						aria-hidden="true"
					>
						{active && <ThumbnailShader ref={shaderRef} work={active} />}
					</div>
				</div>

				<ProjectViewer
					work={viewed}
					sourceRect={sourceRect}
					openKey={openKey}
					onClose={() => {
						setViewing(null);
						// mouseenter/mouseleave only fire on real pointer movement, and the
						// overlay appears over the link without the cursor moving — so the
						// link never gets its mouseleave and stays "active" after closing.
						// Clear it explicitly; the next real hover sets it again.
						setActiveIndex(null);
					}}
					onPrev={viewing > 0 ? () => setViewing(viewing - 1) : undefined}
					onNext={
						viewing != null && viewing < works.length - 1
							? () => setViewing(viewing + 1)
							: undefined
					}
				/>

				<Link href="/projects" className={`${cx('view-all')} link-underline`}>
					{t({ es: 'Ver todo el trabajo', en: 'View all work' })} <span aria-hidden="true">→</span>
				</Link>
			</Container>
		</section>
	);
}

HomeFeaturedWork.fragments = {
	entry: gql`
		${WorkItemMedia.fragments.entry}
		fragment HomeFeaturedWorkFragment on Work {
			title
			excerpt
			slug
			date
			workFeatured
			workTypes {
				nodes {
					name
				}
			}
			...WorkMediaFragment
		}
	`,
};

import { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import * as MENUS from '../constants/menus';
import { useT } from '../lib/i18n';
import { BlogInfoFragment } from '../fragments/GeneralSettings';
import {
	Header,
	Footer,
	Main,
	SEO,
	NavigationMenu,
	PortfolioGrid,
	ProjectViewer,
	WorkItemMedia,
} from '../components';

// ponytail: same Next.js-first pattern as pages/about.js and pages/contact.js
// — Header/Footer pull real WP menu/site data. `works` is its own query, kept
// separate from the chrome query on purpose: a GraphQL error on one field
// fails the whole combined response (Apollo returns no data at all), which
// previously took the nav down with it whenever the CPT wasn't queryable yet.
//
// Client revision 03: this is now the poster grid of original productions
// (commissioned/commercial work moved to pages/work.js's WorkFilmstrip).
// Clicking a poster opens ProjectViewer in place — same sourceRect/openKey
// morph-entrance pattern as HomeFeaturedWork.js and WorkFilmstrip.js —
// instead of navigating to /work/[slug].
export default function ProjectsPage() {
	const t = useT();
	const { data } = useQuery(ProjectsPage.query, {
		variables: ProjectsPage.variables(),
	});
	const { data: worksData, loading: worksLoading } = useQuery(ProjectsPage.worksQuery, {
		errorPolicy: 'all',
	});
	// Index into `works`, not the work itself — same shape as
	// HomeFeaturedWork.js's `viewing`.
	const [viewing, setViewing] = useState(null);
	// Captured at click time: seeds ProjectViewer's thumbnail-morph entrance.
	const [sourceRect, setSourceRect] = useState(null);
	// Bumped on every fresh open so ProjectViewer replays its entrance.
	const [openKey, setOpenKey] = useState(0);

	const { title: siteTitle, description: siteDescription } = data?.generalSettings ?? {};
	const primaryMenu = data?.headerMenuItems?.nodes ?? [];
	const footerMenu = data?.footerMenuItems?.nodes ?? [];
	// Unset/false defaults to "original" (see register-work-fields.php's
	// workCommissioned resolver) — everything not explicitly commissioned
	// shows here.
	const works = worksLoading
		? null
		: (worksData?.works?.edges?.map((edge) => edge.node).filter((work) => !work.workCommissioned) ??
			[]);

	const viewed = works && viewing != null ? works[viewing] : null;

	return (
		<>
			<SEO title={t({ es: 'Proyectos', en: 'Projects' })} />
			<Header title={siteTitle} description={siteDescription} menuItems={primaryMenu} />
			<Main>
				<PortfolioGrid
					works={works}
					onOpen={(i, rect) => {
						setSourceRect(rect);
						setOpenKey((k) => k + 1);
						setViewing(i);
					}}
				/>
			</Main>
			<ProjectViewer
				work={viewed}
				sourceRect={sourceRect}
				openKey={openKey}
				onClose={() => setViewing(null)}
				onPrev={viewing > 0 ? () => setViewing(viewing - 1) : undefined}
				onNext={
					works && viewing != null && viewing < works.length - 1
						? () => setViewing(viewing + 1)
						: undefined
				}
			/>
			<Footer title={siteTitle} menuItems={footerMenu} />
		</>
	);
}

ProjectsPage.query = gql`
	${BlogInfoFragment}
	${NavigationMenu.fragments.entry}
	query GetProjectsPageChrome(
		$headerLocation: MenuLocationEnum
		$footerLocation: MenuLocationEnum
	) {
		generalSettings {
			...BlogInfoFragment
		}
		headerMenuItems: menuItems(where: { location: $headerLocation }) {
			nodes {
				...NavigationMenuItemFragment
			}
		}
		footerMenuItems: menuItems(where: { location: $footerLocation }) {
			nodes {
				...NavigationMenuItemFragment
			}
		}
	}
`;

// first: 20 — a simple page-load list, no pagination UI yet — bump/paginate
// once there are enough real posts for it to matter.
ProjectsPage.worksQuery = gql`
	${WorkItemMedia.fragments.entry}
	query GetWorks {
		works(first: 20) {
			edges {
				node {
					title
					excerpt
					slug
					workYear
					date
					workTypes {
						nodes {
							name
						}
					}
					featuredImage {
						node {
							sourceUrl
							altText
						}
					}
					...WorkMediaFragment
				}
			}
		}
	}
`;

ProjectsPage.variables = () => ({
	headerLocation: MENUS.PRIMARY_LOCATION,
	footerLocation: MENUS.FOOTER_LOCATION,
});

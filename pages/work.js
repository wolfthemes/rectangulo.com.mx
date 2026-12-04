import Link from 'next/link';
import { gql, useQuery } from '@apollo/client';
import classNames from 'classnames/bind';
import * as MENUS from '../constants/menus';
import { useT } from '../lib/i18n';
import { BlogInfoFragment } from '../fragments/GeneralSettings';
import {
	Header,
	Footer,
	Main,
	SEO,
	NavigationMenu,
	WorkFilmstrip,
	WorkItemMedia,
} from '../components';
import styles from './work.module.scss';

let cx = classNames.bind(styles);

// Client revision 03: the curated carousel (WorkFilmstrip, moved here from
// pages/projects.js) now shows commissioned/commercial productions only —
// original productions live on /projects instead (poster grid). Same
// Next.js-first chrome/content query split as pages/projects.js.
export default function WorkPage() {
	const t = useT();
	const { data } = useQuery(WorkPage.query, {
		variables: WorkPage.variables(),
	});
	const { data: worksData, loading: worksLoading } = useQuery(WorkPage.worksQuery, {
		errorPolicy: 'all',
	});

	const { title: siteTitle, description: siteDescription } = data?.generalSettings ?? {};
	const primaryMenu = data?.headerMenuItems?.nodes ?? [];
	const footerMenu = data?.footerMenuItems?.nodes ?? [];
	// Unset/false defaults to "original" (see register-work-fields.php's
	// workCommissioned resolver) — only explicitly-flagged works show here.
	const works = worksLoading
		? null
		: (worksData?.works?.edges?.map((edge) => edge.node).filter((work) => work.workCommissioned) ??
			[]);

	return (
		<>
			<SEO title={t({ es: 'Trabajo', en: 'Work' })} />
			<Header title={siteTitle} description={siteDescription} menuItems={primaryMenu} />
			<Main>
				<WorkFilmstrip works={works ?? []} />
				<Link href="/project-archives" className={`${cx('viewAll')} link-underline`}>
					{t({ es: 'Ver todos los proyectos', en: 'View all projects' })}{' '}
					<span aria-hidden="true">→</span>
				</Link>
			</Main>
			<Footer title={siteTitle} menuItems={footerMenu} />
		</>
	);
}

WorkPage.query = gql`
	${BlogInfoFragment}
	${NavigationMenu.fragments.entry}
	query GetWorkPageChrome($headerLocation: MenuLocationEnum, $footerLocation: MenuLocationEnum) {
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

// first: 20 — same pool size as pages/projects.js; WorkFilmstrip itself caps
// the strip at 7 tiles regardless of how many come back commissioned.
WorkPage.worksQuery = gql`
	${WorkItemMedia.fragments.entry}
	query GetCommissionedWorks {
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

WorkPage.variables = () => ({
	headerLocation: MENUS.PRIMARY_LOCATION,
	footerLocation: MENUS.FOOTER_LOCATION,
});

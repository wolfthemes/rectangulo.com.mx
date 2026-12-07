import Link from 'next/link';
import classNames from 'classnames/bind';
import { useT } from '../../lib/i18n';
import styles from './HomeExplore.module.scss';

let cx = classNames.bind(styles);

// Brief section 04: oversized links as the primary content-area nav.
// Client revision 03: no more animated backgrounds/marquee-text loop here —
// just the brand display typeface and a simple color hover.
// Doubled letters in both languages ("Seervices"/"Seervicios",
// "Proojects"/"Prooyectos"), same StretchPro brand trick as Footer's
// "Reectanguloo" wordmark — the font's calt/liga substitution merges them
// into the brand's ambigram shapes (see .label's own comment in
// HomeExplore.module.scss for why no letter-spacing here).
const PATHS = [
	{
		label: { es: 'Seervicios', en: 'Seervices' },
		href: '/about',
		// Curtain image for this row's hover reveal — see .link's own comment
		// in HomeExplore.module.scss.
		image: '/images/services/03-2-produccion.webp',
		description: {
			es: 'Capacidades disponibles para nuestros clientes.',
			en: 'Capabilities available to clients.',
		},
	},
	{
		label: { es: 'Prooyectos', en: 'Proojects' },
		href: '/projects',
		image: '/images/stage-1/_1389483.jpg',
		description: {
			es: 'Proyectos realizados para clientes y colaboraciones.',
			en: 'Completed client and collaboration work.',
		},
	},
];

export default function HomeExplore() {
	const t = useT();

	return (
		<section className={`${cx('component')} grain`}>
			<ul className={cx('list')}>
				{PATHS.map(({ label: labelCopy, href, image, description: descriptionCopy }) => {
					const label = t(labelCopy);
					const description = t(descriptionCopy);
					return (
						<li key={href} className={cx('item')}>
							<Link
								href={href}
								className={cx('link')}
								style={{ '--curtain-image': `url(${image})` }}
							>
								<span className={cx('label')}>{label}</span>
								<span className={cx('description')}>{description}</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

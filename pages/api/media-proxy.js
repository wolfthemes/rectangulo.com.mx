// Same-origin proxy for WordPress media (images/videos). The backend
// doesn't send Access-Control-Allow-Origin on /wp-content/uploads/* (static
// files served directly by the web server, bypassing WordPress/PHP
// entirely — there's nowhere for a WP-side fix to even hook in), which
// taints any <canvas>/WebGL texture sourced directly from it cross-origin
// (see ThumbnailShader.js). Routing through this same-origin endpoint
// sidesteps that: the browser never sees it as cross-origin at all.
//
// Restricted to the configured WordPress origin only, via an exact origin
// match (not a prefix/includes check — those are spoofable with a lookalike
// host), so this can't be used as an open proxy for arbitrary URLs.
const WORDPRESS_ORIGIN = new URL(process.env.NEXT_PUBLIC_WORDPRESS_URL).origin;

export default async function handler(req, res) {
	const { url } = req.query;
	if (typeof url !== 'string') {
		res.status(400).end('Missing url');
		return;
	}

	let target;
	try {
		target = new URL(url);
	} catch {
		res.status(400).end('Invalid url');
		return;
	}

	if (target.origin !== WORDPRESS_ORIGIN) {
		res.status(403).end('Origin not allowed');
		return;
	}

	let upstream;
	try {
		// Range forwarded so a <video> can still seek/buffer in chunks
		// (206 Partial Content) instead of always pulling the whole file.
		upstream = await fetch(target, {
			headers: req.headers.range ? { range: req.headers.range } : undefined,
		});
	} catch {
		res.status(502).end('Upstream fetch failed');
		return;
	}

	if (!upstream.ok && upstream.status !== 206) {
		res.status(upstream.status).end();
		return;
	}

	res.status(upstream.status);
	for (const header of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
		const value = upstream.headers.get(header);
		if (value) res.setHeader(header, value);
	}
	// Media rarely changes once uploaded — fall back to a modest cache
	// lifetime ourselves when the upstream doesn't set its own.
	res.setHeader('cache-control', upstream.headers.get('cache-control') || 'public, max-age=3600');

	res.end(Buffer.from(await upstream.arrayBuffer()));
}

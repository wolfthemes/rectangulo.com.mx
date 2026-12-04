import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import classNames from 'classnames/bind';
import { VIDEO_FILE_PATTERN } from '../../constants/media';
import { extractContentVideoUrl, resolveVideoFileUrl } from '../../utils/urls';
import styles from './ThumbnailShader.module.scss';

let cx = classNames.bind(styles);

// Ported from wolf-supertheme's StretchEffect (dev/wp-env/themes/wolf-supertheme/
// assets/js/t/overable/interactive-links/StretchEffect.js) — same vertex-shader
// "jelly stretch" deformation. The reference derived its own uOffset from a
// GSAP-tweened plane position lagging behind the cursor across a page-wide
// canvas; HomeFeaturedWork.js already runs an equivalent lerp loop for the
// preview's own CSS position, so this just exposes setOffset() for that same
// per-frame lag via a ref instead of tracking the mouse a second time.
const VERTEX_SHADER = `
	uniform vec2 uOffset;

	varying vec2 vUv;

	vec3 deformationCurve(vec3 position, vec2 uv, vec2 offset) {
		float M_PI = 3.1415926535897932384626433832795;
		position.x = position.x + (sin(uv.y * M_PI) * offset.x);
		position.y = position.y + (sin(uv.x * M_PI) * offset.y);
		return position;
	}

	void main() {
		vUv = uv;
		vec3 newPosition = deformationCurve(position, uv, uOffset);
		gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
	}
`;

// ponytail: no object-fit: cover equivalent — the plane always matches the
// canvas's own aspect ratio, so a texture whose natural ratio differs from
// the preview box stretches rather than crops. Add a uImageSize/uQuadSize
// UV correction here if art-directed cropping turns out to matter.
const FRAGMENT_SHADER = `
	uniform sampler2D uTexture;
	uniform bool uHasTexture;
	uniform float uAlpha;

	varying vec2 vUv;

	vec2 scaleUV(vec2 uv, float scale) {
		float center = 0.5;
		return ((uv - center) * scale) + center;
	}

	void main() {
		if (!uHasTexture) discard;
		vec3 color = texture2D(uTexture, scaleUV(vUv, 0.92)).rgb;
		gl_FragColor = vec4(color, uAlpha);
	}
`;

// `work`: resolved the same order as WorkItemMedia (self-hosted video meta,
// else the featured image) — rendered through the shader instead of a plain
// <video>/<img>. Exposes setOffset(x, y) via ref: the caller's own per-frame
// cursor-lag loop pushes the stretch amount in, this component never tracks
// the mouse itself.
const ThumbnailShader = forwardRef(function ThumbnailShader({ work }, ref) {
	const canvasRef = useRef(null);
	const videoElRef = useRef(null);
	const threeRef = useRef(null);

	const videoUrl =
		resolveVideoFileUrl(work?.workVideoUrl) ||
		resolveVideoFileUrl(extractContentVideoUrl(work?.content));
	const isVideo = Boolean(videoUrl) && VIDEO_FILE_PATTERN.test(videoUrl);
	const imageUrl = work?.featuredImage?.node?.sourceUrl;

	// Renderer/scene/camera/plane — set up once per mount (HomeFeaturedWork.js
	// only ever renders this while a work is hovered, same lifecycle
	// WorkItemMedia's own <video> already has there) and reused across
	// `work` changes for as long as this stays mounted.
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return undefined;

		const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
		camera.position.z = 3;

		const geometry = new THREE.PlaneGeometry(1, 1, 32, 32);
		const uniforms = {
			uTexture: { value: null },
			uHasTexture: { value: false },
			uOffset: { value: new THREE.Vector2(0, 0) },
			uAlpha: { value: 1 },
		};
		const material = new THREE.ShaderMaterial({
			uniforms,
			vertexShader: VERTEX_SHADER,
			fragmentShader: FRAGMENT_SHADER,
			transparent: true,
		});
		const plane = new THREE.Mesh(geometry, material);
		scene.add(plane);

		// Fits the plane to exactly fill the camera's view at z: 0 (the
		// plane's own resting depth) — same "fill the box" role the preview's
		// CSS aspect-ratio already plays for the plain <img>/<video> version.
		const resize = () => {
			const width = canvas.clientWidth;
			const height = canvas.clientHeight;
			if (!width || !height) return;
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			const vFov = (camera.fov * Math.PI) / 180;
			const viewHeight = 2 * Math.tan(vFov / 2) * camera.position.z;
			plane.scale.set(viewHeight * camera.aspect, viewHeight, 1);
		};

		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		resize();

		let raf = requestAnimationFrame(function loop() {
			renderer.render(scene, camera);
			raf = requestAnimationFrame(loop);
		});

		threeRef.current = { uniforms };

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			renderer.dispose();
			geometry.dispose();
			material.dispose();
			uniforms.uTexture.value?.dispose();
			threeRef.current = null;
		};
	}, []);

	// Texture: a VideoTexture fed by the hidden autoplaying <video> when this
	// work has a self-hosted video, else a plain image texture — swapped
	// whenever the hovered work changes without tearing down the renderer.
	useEffect(() => {
		const three = threeRef.current;
		if (!three) return undefined;

		let cancelled = false;
		let texture;

		const apply = (t) => {
			if (cancelled || !threeRef.current) return;
			t.colorSpace = THREE.SRGBColorSpace;
			texture = t;
			threeRef.current.uniforms.uTexture.value = t;
			threeRef.current.uniforms.uHasTexture.value = true;
		};

		if (isVideo && videoElRef.current) {
			const video = videoElRef.current;
			// Without this, WebGL refuses to upload the video's frames as a
			// texture at all ("video element contains cross-origin data") —
			// the backend is a different origin than the frontend, and plain
			// <video> playback doesn't need CORS clearance the way reading
			// pixel data into a canvas/texture does. Requires the media host
			// to actually send Access-Control-Allow-Origin for this to
			// succeed; if it doesn't, the video fails to load (silently, as
			// far as this component can tell — see the error listener below)
			// instead, leaving the texture permanently black.
			video.crossOrigin = 'anonymous';
			video.addEventListener('error', () => {
				if (cancelled) return;
				// Surfaces an otherwise silent load failure (most likely
				// missing CORS headers on the media host).
				console.error('ThumbnailShader: video failed to load', videoUrl, video.error);
			});
			video.src = videoUrl;
			video.play().catch(() => {});
			apply(new THREE.VideoTexture(video));
		} else if (imageUrl) {
			const loader = new THREE.TextureLoader();
			loader.setCrossOrigin('anonymous');
			loader.load(imageUrl, apply, undefined, (error) => {
				if (cancelled) return;
				console.error('ThumbnailShader: image failed to load', imageUrl, error);
			});
		}

		return () => {
			cancelled = true;
			three.uniforms.uHasTexture.value = false;
			// Only the now-superseded texture, not one a later effect run
			// already swapped in — this cleanup can fire after that happens.
			if (three.uniforms.uTexture.value === texture) texture?.dispose();
		};
	}, [isVideo, videoUrl, imageUrl]);

	useImperativeHandle(
		ref,
		() => ({
			setOffset(x, y) {
				threeRef.current?.uniforms.uOffset.value.set(x, y);
			},
		}),
		[]
	);

	return (
		<>
			<canvas ref={canvasRef} className={cx('canvas')} />
			{/* Not display:none — some browsers stop decoding/playing a video
			    that isn't actually rendered, which would starve the texture of
			    new frames. Kept technically visible but imperceptible instead. */}
			{isVideo && <video ref={videoElRef} className={cx('hiddenVideo')} muted loop playsInline />}
		</>
	);
});

export default ThumbnailShader;

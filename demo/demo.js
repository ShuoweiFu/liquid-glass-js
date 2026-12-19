import {
	createLiquidCanvas,
	createWebGpuCanvas,
	decideInk,
	glassTokens,
	flattenGlassTokens,
	contrastRatio,
	relativeLum,
	DPR_CAP,
	SCALES,
	PRESETS,
	SAFE_FPS,
	probeHardware
} from "../src/index.js";

/* ───────────────────────── procedural wallpapers ───────────────────────── */

const W = 1600;
const H = 1000;
const gen = document.createElement("canvas");
gen.width = W;
gen.height = H;
const gctx = gen.getContext("2d", { alpha: false });

function rng(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function softBlob(ctx, x, y, r, inner, outer) {
	const g = ctx.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, inner);
	g.addColorStop(1, outer);
	ctx.fillStyle = g;
	ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function paintWallpaper(id, t = 0) {
	const ctx = gctx;
	if (id === "aurora") {
		const bg = ctx.createLinearGradient(0, 0, W * 0.7, H);
		bg.addColorStop(0, "#03102a");
		bg.addColorStop(0.4, "#082a5e");
		bg.addColorStop(0.72, "#0a4a8f");
		bg.addColorStop(1, "#03122b");
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, W, H);
		const wob = Math.sin(t * 0.25) * 90;
		softBlob(ctx, W * 0.62 + wob * 0.4, H * 0.42 + Math.cos(t * 0.2) * 50, W * 0.52, "rgba(56,189,248,0.55)", "rgba(37,99,235,0)");
		softBlob(ctx, W * 0.2 + wob * 0.6, H * 0.78, W * 0.46, "rgba(168,85,247,0.35)", "rgba(59,130,246,0)");
		softBlob(ctx, W * 0.82 - wob * 0.3, H * 0.85, W * 0.36, "rgba(45,212,191,0.35)", "rgba(45,212,191,0)");
		ctx.save();
		ctx.filter = "blur(26px)";
		ctx.lineCap = "round";
		for (let i = 0; i < 4; i++) {
			const yOff = Math.sin(t * 0.4 + i * 0.8) * 40;
			const g = ctx.createLinearGradient(W * 0.1, H, W * 0.95, 0);
			g.addColorStop(0, "rgba(30,58,138,0.85)");
			g.addColorStop(0.5, `rgba(56,189,248,${0.7 - i * 0.12})`);
			g.addColorStop(1, "rgba(224,242,254,0.9)");
			ctx.strokeStyle = g;
			ctx.lineWidth = 110 - i * 20;
			ctx.beginPath();
			ctx.moveTo(-60, H * (0.84 - i * 0.05));
			ctx.bezierCurveTo(W * 0.3, H * (0.72 + yOff / 900), W * 0.6, H * (0.6 - i * 0.06), W + 80, H * (0.3 - i * 0.04));
			ctx.stroke();
		}
		ctx.restore();
		const rnd = rng(20261213);
		for (let i = 0; i < 46; i++) {
			const x = rnd() * W;
			const y = rnd() * H;
			const r = 2 + rnd() * 5;
			ctx.fillStyle = `rgba(224,242,254,${0.15 + rnd() * 0.3})`;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fill();
		}
	} else if (id === "ocean") {
		const bg = ctx.createLinearGradient(0, 0, 0, H);
		bg.addColorStop(0, "#032b46");
		bg.addColorStop(0.4, "#023a5c");
		bg.addColorStop(0.74, "#012235");
		bg.addColorStop(1, "#010f1a");
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, W, H);
		softBlob(ctx, W * 0.76, H * 0.06, W * 0.46, "rgba(224,247,255,0.85)", "rgba(56,189,248,0)");
		ctx.save();
		ctx.filter = "blur(18px)";
		for (let i = 0; i < 7; i++) {
			const x = W * (0.48 + i * 0.075);
			const g = ctx.createLinearGradient(x, 0, x - 240, H * 0.9);
			g.addColorStop(0, `rgba(125,211,252,${0.28 - Math.sin(t * 0.3 + i) * 0.05})`);
			g.addColorStop(1, "rgba(56,189,248,0)");
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.moveTo(x - 30, 0);
			ctx.lineTo(x + 30, 0);
			ctx.lineTo(x - 160, H * 0.92);
			ctx.lineTo(x - 280, H * 0.92);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
		ctx.save();
		ctx.filter = "blur(8px)";
		for (let i = 0; i < 12; i++) {
			const y = H * 0.62 + i * 32 + Math.sin(t * 0.6 + i) * 6;
			ctx.strokeStyle = `rgba(125,211,252,${0.08 + i * 0.012})`;
			ctx.lineWidth = 4 + i * 0.8;
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.bezierCurveTo(W * 0.3, y - 18, W * 0.7, y + 18, W, y - 6);
			ctx.stroke();
		}
		ctx.restore();
		const rnd = rng(42);
		for (let i = 0; i < 70; i++) {
			const x = rnd() * W;
			const y = H * 0.65 + rnd() * H * 0.35;
			const r = 3 + rnd() * 10;
			ctx.strokeStyle = `rgba(186,230,253,${0.06 + rnd() * 0.12})`;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.stroke();
		}
	} else if (id === "paper") {
		const bg = ctx.createLinearGradient(0, 0, W, H);
		bg.addColorStop(0, "#f7f3e8");
		bg.addColorStop(0.55, "#efe8d8");
		bg.addColorStop(1, "#d9d2c2");
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, W, H);
		ctx.save();
		ctx.filter = "blur(14px)";
		softBlob(ctx, W * 0.24 + Math.sin(t * 0.3) * 20, H * 0.3, 300, "rgba(11,13,16,0.72)", "rgba(11,13,16,0)");
		softBlob(ctx, W * 0.78, H * 0.72 + Math.cos(t * 0.25) * 20, 360, "rgba(8,145,178,0.45)", "rgba(8,145,178,0)");
		ctx.restore();
		ctx.strokeStyle = "rgba(11,13,16,0.5)";
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(W * 0.08, H * 0.62);
		ctx.bezierCurveTo(W * 0.3, H * 0.4, W * 0.5, H * 0.78, W * 0.72, H * 0.5);
		ctx.bezierCurveTo(W * 0.84, H * 0.34, W * 0.92, H * 0.42, W * 0.96, H * 0.38);
		ctx.stroke();
		ctx.fillStyle = "rgba(11,13,16,0.82)";
		ctx.font = "700 150px Georgia, 'Times New Roman', serif";
		ctx.fillText("液态", W * 0.56, H * 0.26);
		ctx.font = "600 34px ui-monospace, monospace";
		ctx.fillStyle = "rgba(11,13,16,0.55)";
		ctx.fillText("LIQUID GLASS — PAPER STUDY", W * 0.08, H * 0.12);
		ctx.fillStyle = "rgba(8,145,178,0.8)";
		ctx.fillRect(W * 0.08, H * 0.86, W * 0.24, 10);
	} else {
		const sky = ctx.createLinearGradient(0, 0, 0, H * 0.64);
		sky.addColorStop(0, "#050a15");
		sky.addColorStop(1, "#0d1b33");
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, W, H);
		const horizon = H * 0.64;
		const rnd = rng(431960);
		let x = -20;
		while (x < W) {
			const bw = 50 + rnd() * 70;
			const bh = 90 + rnd() * 190;
			ctx.fillStyle = "#091425";
			ctx.fillRect(x, horizon - bh, bw, bh);
			for (let wy = horizon - bh + 12; wy < horizon - 10; wy += 18) {
				for (let wx = x + 7; wx < x + bw - 7; wx += 14) {
					if (rnd() < 0.24) {
						ctx.fillStyle = rnd() < 0.6 ? "rgba(103,232,249,.7)" : "rgba(253,224,138,.75)";
						ctx.fillRect(wx, wy, 5, 8);
					}
				}
			}
			x += bw + 5;
		}
		const pulse = 0.65 + Math.sin(t * 1.3) * 0.2;
		ctx.save();
		ctx.shadowBlur = 30;
		ctx.lineWidth = 6;
		ctx.shadowColor = "#fbbf24";
		ctx.strokeStyle = `rgba(253,230,138,${pulse})`;
		ctx.strokeRect(70, 180, 70, 250);
		ctx.shadowColor = "#22d3ee";
		ctx.strokeStyle = `rgba(165,243,252,${1.25 - pulse})`;
		ctx.strokeRect(W - 150, 160, 76, 230);
		ctx.shadowColor = "#2dd4bf";
		ctx.strokeStyle = "#5eead4";
		ctx.strokeRect(W * 0.5, 210, 210, 64);
		ctx.restore();
		const street = ctx.createLinearGradient(0, horizon, 0, H);
		street.addColorStop(0, "#0a1626");
		street.addColorStop(1, "#03060c");
		ctx.fillStyle = street;
		ctx.fillRect(0, horizon, W, H - horizon);
		const refl = ctx.createLinearGradient(0, horizon, 0, H);
		refl.addColorStop(0, "rgba(34,211,238,0.35)");
		refl.addColorStop(1, "rgba(34,211,238,0)");
		ctx.fillStyle = refl;
		ctx.fillRect(W - 170, horizon + 6, 110, H - horizon);
	}
}

/* ───────────────────────── state ───────────────────────── */

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const heroCard = $("heroCard");
const state = {
	backend: "webgl",
	wallpaper: "aurora",
	uploadUrl: "",
	animate: false,
	blur: 10,
	flow: 0.9,
	saturation: 1.4,
	dim: 0.08,
	tint: 0.55,
	veil: 0.34,
	upscale: "off",
	upscaleScale: 0.65,
	msaa: 1,
	preset: "igpu",
	fps: 30,
	autoScale: true,
	fit: "cover",
	inkMode: "auto",
	glassMode: "dark",
	paused: false
};
let renderer = null;
let inkSample = null;
let renderEpoch = 0;
let animFrame = 0;
let animTime = 0;
let lastAnimPaint = 0;
let staticUrl = "";
let fpsWindow = [];
let measureFrame = 0;
let lastMeasure = 0;
let lastInkPaint = 0;

const logs = [];
function log(message) {
	const line = `${new Date().toLocaleTimeString("zh-CN", { hour12: false })}  ${message}`;
	logs.push(line);
	if (logs.length > 6) logs.shift();
	$("log").textContent = logs.join("\n");
}

function toastError(message) {
	if (document.querySelector(".error-banner")) return;
	const el = document.createElement("div");
	el.className = "error-banner";
	el.textContent = message;
	document.body.appendChild(el);
	setTimeout(() => el.remove(), 6000);
}

/* ───────────────────────── renderer plumbing ───────────────────────── */

function params() {
	return {
		blur: state.blur,
		flow: state.flow,
		sat: state.saturation,
		dim: state.dim,
		tint: state.tint,
		fit: ["cover", "contain", "stretch", "pixel"].indexOf(state.fit),
		pan: [0.5, 0.5],
		flip: [0, 0]
	};
}

function syncUpscale() {
	if (!renderer) return;
	if (typeof renderer.setUpscale === "function") {
		renderer.setUpscale({ mode: state.upscale, scale: state.upscaleScale, msaa: state.msaa });
	}
}

function canLiveCanvas() {
	return renderer && typeof renderer.setWallpaperCanvas === "function";
}

function applyWallpaper() {
	if (!renderer) return;
	renderEpoch += 1;
	stopWallpaperAnimation();
	if (state.wallpaper === "upload" && state.uploadUrl) {
		renderer.setWallpaper(state.uploadUrl, "image").then((ok) => {
			if (!ok) log("上传壁纸加载失败");
		});
		return;
	}
	paintWallpaper(state.wallpaper, animTime);
	if (state.animate && canLiveCanvas()) {
		renderer.setWallpaperCanvas(gen).then((ok) => {
			if (ok) startWallpaperAnimation();
		});
		return;
	}
	// Static source (or a backend without live-canvas support): snapshot to a blob URL.
	gen.toBlob((blob) => {
		if (!blob) return;
		if (staticUrl) URL.revokeObjectURL(staticUrl);
		staticUrl = URL.createObjectURL(blob);
		renderer?.setWallpaper(staticUrl, "image").catch(() => {});
	}, "image/png");
}

function stopWallpaperAnimation() {
	if (animFrame) cancelAnimationFrame(animFrame);
	animFrame = 0;
}

function startWallpaperAnimation() {
	stopWallpaperAnimation();
	const loop = (now) => {
		if (!state.animate || !renderer || state.paused) return;
		if (now - lastAnimPaint >= 33) {
			lastAnimPaint = now;
			animTime += 0.033;
			paintWallpaper(state.wallpaper, animTime);
		}
		animFrame = requestAnimationFrame(loop);
	};
	animFrame = requestAnimationFrame(loop);
}

function teardownRenderer() {
	stopWallpaperAnimation();
	if (renderer) {
		try {
			renderer.dispose();
		} catch {
			/* already gone */
		}
		renderer = null;
	}
}

async function mountRenderer() {
	const epoch = ++renderEpoch;
	teardownRenderer();
	if (state.backend === "webgpu" && typeof navigator === "undefined" || (state.backend === "webgpu" && !navigator.gpu)) {
		log("此浏览器没有 navigator.gpu，回退 WebGL2");
		state.backend = "webgl";
		$("backend").value = "webgl";
	}
	const options = {
		container: stage,
		powerPreference: state.preset === "beast" ? "high-performance" : "low-power",
		onFault: (kind) => {
			log(`onFault(${kind}) → 第五层保护：切换静态薄纱遮罩`);
			document.documentElement.dataset.lgWebgl = "static";
			var scrim = document.createElement("div");
			scrim.className = "lg-scrim";
			stage.appendChild(scrim);
		},
		onInk: (sample) => {
			inkSample = sample;
			updateHeroCard();
		},
		onLog: (message) => log(String(message))
	};
	let next = null;
	if (state.backend === "webgpu") {
		next = createWebGpuCanvas(options);
		if (next) {
			const ok = await (next.ready || Promise.resolve(true));
			if (!ok) {
				next.dispose();
				next = null;
				log("WebGPU 初始化失败 → 自动回落 WebGL2");
				state.backend = "webgl";
				$("backend").value = "webgl";
			}
		}
	}
	if (!next) next = createLiquidCanvas(options);
	if (epoch !== renderEpoch) {
		next?.dispose();
		return;
	}
	if (!next) {
		toastError("当前浏览器无法创建 WebGL2 上下文，液态玻璃背景不可用。");
		$("statMode").textContent = "unavailable";
		return;
	}
	renderer = next;
	document.documentElement.dataset.lgWebgl = state.backend === "webgpu" ? "gpu" : "on";
	renderer.setParams(params());
	renderer.setTargetFps(state.fps);
	renderer.setAutoScale(state.autoScale);
	if (typeof renderer.setUpscale === "function" && state.backend === "webgl") {
		syncUpscale();
	}
	renderer.setPaused("manual", state.paused);
	applyWallpaper();
	renderer.start();
	log(`renderer ready · backend=${state.backend} · tier=${probeHardware().tier} · dpr=${window.devicePixelRatio}`);
}

/* ───────────────────────── adaptive ink card ───────────────────────── */

function updateHeroCard() {
	const mode = state.glassMode;
	const sample = inkSample;
	let ink = state.inkMode;
	let autoVeil = state.veil;
	if (ink === "auto") {
		const decision = decideInk(sample ? sample.content ?? sample.lum : 0.2, state.tint, state.veil, mode === "dark");
		ink = decision.ink;
		autoVeil = mode === "dark" && decision.ink === "light" ? Math.max(state.veil, 0.34) : decision.veil;
	}
	// Keep the user's veil as a real floor on the glass card: the shader itself is
	// never thickened; only the CSS token pane over it is.
	const paneVeil = state.veil;
	const tokens = glassTokens(state.tint, paneVeil, ink, { force: mode, base: "" });
	const flat = flattenGlassTokens(tokens, mode);
	heroCard.style.backgroundColor = flat["--dsw-alias-bg-base"];
	heroCard.style.color = flat["--dsw-alias-label-primary"];
	heroCard.style.borderColor = mode === "dark" ? "rgba(255,255,255,0.16)" : "rgba(20,24,32,0.12)";
	const inkLabel = ink === "dark" ? "深色墨（dark）" : "浅色墨（light）";
	$("inkDecision").textContent = inkLabel;
	$("veilReadout").textContent = `${paneVeil.toFixed(2)} / auto ${autoVeil.toFixed(2)}`;

	// Contrast of the actual composite: frost alpha over sampled wallpaper luminance.
	const alpha = /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(flat["--dsw-alias-bg-base"]);
	const a = alpha ? Number(alpha[1]) : 0;
	const lum = sample ? sample.content ?? sample.lum : 0.2;
	const greyFromLum = (y) => 255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * Math.pow(y, 1 / 2.4) - 0.055);
	const sampleGrey = greyFromLum(lum);
	const glassGrey = mode === "dark" ? 11 : 253;
	const mixed = a * glassGrey + (1 - a) * sampleGrey;
	const backdropLum = relativeLum(mixed, mixed, mixed);
	const inkRgb = ink === "dark" ? [12, 14, 20] : [246, 248, 252];
	const ratio = contrastRatio(inkRgb, [mixed, mixed, mixed]);
	$("contrastReadout").textContent = `${ratio.toFixed(1)}:1`;
	void backdropLum;
}

function refreshStats() {
	if (!renderer) return;
	const stats = renderer.stats();
	const up = stats.upscale;
	$("statMs").textContent = `${stats.ms ?? 0} ms · gap ${stats.frameGap ?? 0}`;
	$("statCanvas").textContent = (stats.canvas || [0, 0]).join(" × ");
	$("statTex").textContent = stats.tex ? stats.tex.join(" × ") : "—";
	$("statScale").textContent = `${stats.scale ?? 1}×${stats.scaleIndex !== undefined ? "" : ""}`;
	$("statUpscale").textContent =
		state.backend === "webgl"
			? up && up.mode
				? `${up.mode} · ${up.scale}× · SSAA ${up.msaa}×${up.history ? " · hist" : ""}`
				: "—"
			: "WGSL blur prepass";
	$("statLum").textContent = inkSample ? `lum ${inkSample.lum} · content ${inkSample.content} · busy ${inkSample.busy}` : "—";
	$("statMode").textContent = `${stats.mode}${stats.paused?.length ? ` (${stats.paused.join(",")})` : ""}`;
	const now = performance.now();
	measureFrame += 1;
	if (!lastMeasure) lastMeasure = now;
	if (now - lastMeasure >= 500) {
		const fps = (measureFrame * 1000) / (now - lastMeasure);
		$("statFps").textContent = state.paused ? "—" : fps.toFixed(1);
		measureFrame = 0;
		lastMeasure = now;
	}
	// glass bevel follows the pointer
	document.documentElement.style.setProperty("--lg-dim", String(state.dim));
}

function measureLoop(now) {
	if (renderer) {
		refreshStats();
		// refresh the ink card periodically so a live wallpaper's change shows up
		if (now - lastInkPaint > 400) {
			lastInkPaint = now;
			if (inkSample) updateHeroCard();
		}
	}
	requestAnimationFrame(measureLoop);
}

/* ───────────────────────── controls ───────────────────────── */

function bindRange(id, key, format) {
	const input = $(id);
	const out = $(`${id}Out`);
	const apply = () => {
		state[key] = Number(input.value);
		out.textContent = format(state[key]);
		if (key === "upscaleScale") {
			syncUpscale();
		} else if (key === "tint" || key === "veil") {
			updateHeroCard();
		} else if (key === "blur" || key === "flow" || key === "saturation" || key === "dim") {
			renderer?.setParams(params());
			updateHeroCard();
		}
	};
	input.addEventListener("input", apply);
	apply();
}

bindRange("blur", "blur", (v) => `${v} px`);
bindRange("flow", "flow", (v) => v.toFixed(2));
bindRange("saturation", "saturation", (v) => v.toFixed(2));
bindRange("dim", "dim", (v) => v.toFixed(2));
bindRange("tint", "tint", (v) => v.toFixed(2));
bindRange("veil", "veil", (v) => v.toFixed(2));
bindRange("upscaleScale", "upscaleScale", (v) => v.toFixed(2));

$("upscale").addEventListener("change", (event) => {
	state.upscale = event.target.value;
	$("upscaleScale").disabled = state.upscale === "off";
	if (state.upscale !== "off" && state.msaa !== 1) {
		state.msaa = 1;
		$("msaa").value = "1";
	}
	syncUpscale();
	updateHeroCard();
});

$("msaa").addEventListener("change", (event) => {
	state.msaa = Number(event.target.value);
	if (state.msaa > 1 && state.upscale !== "off") {
		state.upscale = "off";
		$("upscale").value = "off";
		$("upscaleScale").disabled = true;
	}
	syncUpscale();
});

$("fps").addEventListener("change", (event) => {
	state.fps = Number(event.target.value);
	renderer?.setTargetFps(state.fps);
});

$("autoScale").addEventListener("change", (event) => {
	state.autoScale = event.target.checked;
	renderer?.setAutoScale(state.autoScale);
});

$("fit").addEventListener("change", (event) => {
	state.fit = event.target.value;
	renderer?.setParams(params());
});

$("preset").addEventListener("change", (event) => {
	state.preset = event.target.value;
	const preset = PRESETS[state.preset];
	state.fps = preset.fps;
	state.autoScale = preset.autoScale;
	$("fps").value = String(preset.fps);
	$("autoScale").checked = preset.autoScale;
	renderer?.setTargetFps(state.fps);
	renderer?.setAutoScale(state.autoScale);
	log(`preset=${state.preset} → fps=${preset.fps} autoScale=${preset.autoScale} (safe ≤ ${SAFE_FPS[state.preset]})`);
});

$("backend").addEventListener("change", (event) => {
	state.backend = event.target.value;
	mountRenderer();
});

$("inkMode").addEventListener("change", (event) => {
	state.inkMode = event.target.value;
	updateHeroCard();
});
$("glassMode").addEventListener("change", (event) => {
	state.glassMode = event.target.value;
	document.documentElement.dataset.lgMode = state.glassMode;
	updateHeroCard();
});

$("wallpaperButtons").addEventListener("click", (event) => {
	const btn = event.target.closest("[data-wallpaper]");
	if (!btn) return;
	state.wallpaper = btn.dataset.wallpaper;
	for (const el of $("wallpaperButtons").querySelectorAll("[data-wallpaper]")) {
		el.classList.toggle("active", el === btn);
	}
	applyWallpaper();
});

$("fileInput").addEventListener("change", (event) => {
	const file = event.target.files?.[0];
	if (!file) return;
	if (state.uploadUrl) URL.revokeObjectURL(state.uploadUrl);
	state.uploadUrl = URL.createObjectURL(file);
	state.wallpaper = "upload";
	for (const el of $("wallpaperButtons").querySelectorAll("[data-wallpaper]")) el.classList.remove("active");
	applyWallpaper();
});

$("animateWallpaper").addEventListener("change", (event) => {
	state.animate = event.target.checked;
	applyWallpaper();
});

$("pauseBtn").addEventListener("click", () => {
	state.paused = !state.paused;
	renderer?.setPaused("manual", state.paused);
	$("pauseBtn").textContent = state.paused ? "恢复" : "暂停";
	$("pauseBtn").setAttribute("aria-pressed", String(state.paused));
	if (!state.paused) {
		if (state.animate && canLiveCanvas()) startWallpaperAnimation();
		lastMeasure = 0;
		measureFrame = 0;
	} else {
		stopWallpaperAnimation();
		$("statFps").textContent = "—";
	}
});

function resetDefaults() {
	Object.assign(state, {
		blur: 10,
		flow: 0.9,
		saturation: 1.4,
		dim: 0.08,
		tint: 0.55,
		veil: 0.34,
		upscale: "off",
		upscaleScale: 0.65,
		msaa: 1,
		fps: 30,
		autoScale: true,
		fit: "cover",
		inkMode: "auto",
		glassMode: "dark",
		animate: false
	});
	$("blur").value = "10"; $("blurOut").textContent = "10 px";
	$("flow").value = "0.9"; $("flowOut").textContent = "0.90";
	$("saturation").value = "1.4"; $("saturationOut").textContent = "1.40";
	$("dim").value = "0.08"; $("dimOut").textContent = "0.08";
	$("tint").value = "0.55"; $("tintOut").textContent = "0.55";
	$("veil").value = "0.34"; $("veilOut").textContent = "0.34";
	$("upscale").value = "off"; $("upscaleScale").value = "0.65"; $("upscaleScaleOut").textContent = "0.65"; $("upscaleScale").disabled = true;
	$("msaa").value = "1";
	$("fps").value = "30"; $("autoScale").checked = true; $("fit").value = "cover";
	$("inkMode").value = "auto"; $("glassMode").value = "dark"; $("animateWallpaper").checked = false;
	document.documentElement.dataset.lgMode = "dark";
	renderer?.setParams(params());
	renderer?.setTargetFps(state.fps);
	renderer?.setAutoScale(state.autoScale);
	renderer?.setUpscale({ mode: state.upscale, scale: state.upscaleScale, msaa: state.msaa });
	applyWallpaper();
	updateHeroCard();
}

$("resetBtn").addEventListener("click", resetDefaults);

window.addEventListener("pointermove", (event) => {
	document.documentElement.style.setProperty("--lg-mx", `${event.clientX}px`);
	document.documentElement.style.setProperty("--lg-my", `${event.clientY}px`);
	renderer?.setMouse(event.clientX, event.clientY);
	renderer?.wake?.();
}, { passive: true });

window.addEventListener("resize", () => renderer?.wake?.(), { passive: true });

/* ───────────────────────── boot ───────────────────────── */

const hw = probeHardware();
log(`probe · tier=${hw.tier} · webgpu=${hw.webgpu} · DPR_CAP=${DPR_CAP} · SCALES=${SCALES.join("/")}`);
mountRenderer();
paintWallpaper(state.wallpaper, 0);
updateHeroCard();
requestAnimationFrame(measureLoop);

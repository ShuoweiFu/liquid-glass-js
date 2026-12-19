import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	BLACK_LUM,
	RECOVER_LUM,
	linearize,
	relativeLum,
	encodeLum,
	decideInk,
	createBlackWatch,
	contrastRatio,
	glassTokens,
	flattenGlassTokens,
	applyGlassTokens,
	hexRgb,
	mixRgb
} from "../src/ink.js";
import {
	DPR_CAP,
	SCALES,
	UPSCALE_MODES,
	DEFAULT_SETTINGS,
	classifyGpu,
	normalizeSettings,
	effectivePreset,
	PRESETS,
	SAFE_FPS
} from "../src/config.js";
import {
	VERTEX_SHADER,
	FRAGMENT_SHADER,
	BLUR_FRAGMENT_SHADER
} from "../src/shaders.js";
import { createContextGuard } from "../src/guard.js";

test("WCAG luminance helpers match sRGB endpoints and round-trip", () => {
	assert.equal(relativeLum(0, 0, 0), 0);
	assert.ok(Math.abs(relativeLum(255, 255, 255) - 1) < 1e-12);
	assert.ok(Math.abs(linearize(0.5) - 0.21404114048223255) < 1e-12);
	const enc = encodeLum(relativeLum(120, 130, 140));
	assert.ok(Math.abs(enc - 130 / 255) < 0.01);
});

test("contrast ratio meets WCAG reference values", () => {
	assert.ok(Math.abs(contrastRatio([0, 0, 0], [255, 255, 255]) - 21) < 1e-9);
	assert.ok(Math.abs(contrastRatio([255, 255, 255], [255, 255, 255]) - 1) < 1e-9);
});

test("decideInk picks dark ink on bright wallpaper and light ink on dark wallpaper", () => {
	const bright = decideInk(0.85, 0.55, 0.34, false);
	assert.equal(bright.ink, "dark");
	const dark = decideInk(0.08, 0.55, 0.34, true);
	assert.equal(dark.ink, "light");
	// A veil passed in is always a floor: auto never thins the user's frost.
	const forced = decideInk(0.5, 0.55, 0.7, false);
	assert.ok(forced.veil >= 0.7);
});

test("black-frame watch refuses at most two drops after a bright frame", () => {
	const watch = createBlackWatch();
	assert.equal(watch.isBlackSwap({ lum: 0.5 }), false);
	assert.equal(watch.isBlackSwap({ lum: BLACK_LUM - 0.01 }), true);
	assert.equal(watch.isBlackSwap({ lum: 0.02 }), true);
	// Third dark frame is believed so switching to a dark wallpaper works.
	assert.equal(watch.isBlackSwap({ lum: 0.02 }), false);
	assert.equal(watch.isBlackSwap({ lum: RECOVER_LUM - 0.03 }), false);
	assert.equal(watch.isBlackSwap({ lum: 0.6 }), false);
	watch.reset();
	assert.equal(watch.isBlackSwap({ lum: 0.9 }), false);
	assert.equal(watch.isBlackSwap({ lum: 0.01 }), true);
});

test("glassTokens: tint only shifts temperature, veil raises the frost floor", () => {
	const bare = flattenGlassTokens(glassTokens(0.55, 0.0, "light", { force: "light" }), "light");
	const frosted = flattenGlassTokens(glassTokens(0.55, 0.34, "light", { force: "light" }), "light");
	const alpha = (css) => Number(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(css)[1]);
	assert.ok(alpha(frosted["--dsw-alias-bg-base"]) > alpha(bare["--dsw-alias-bg-base"]));
	assert.ok(Math.abs(alpha(bare["--dsw-alias-bg-base"]) - 0.02) < 1e-9);
	// custom base mixes the glass colour while keeping the alpha curve
	const custom = flattenGlassTokens(glassTokens(0.55, 0.34, "dark", { force: "light", base: "#8ab4ff" }), "light");
	assert.notEqual(custom["--dsw-alias-bg-base"], frosted["--dsw-alias-bg-base"]);
	// ink family follows the ink polarity
	assert.match(frosted["--dsw-alias-label-primary"], /rgba\(246,248,252/);
	const darkInk = flattenGlassTokens(glassTokens(0.55, 0.34, "dark", { force: "light" }), "light");
	assert.match(darkInk["--dsw-alias-label-primary"], /rgba\(12,14,20/);
	// applyGlassTokens writes every token onto the style object
	const styles = {};
	const flat = applyGlassTokens({ style: { setProperty: (name, value) => { styles[name] = value; } } }, glassTokens(0.55, 0.34, "light", { force: "dark" }), "dark");
	assert.equal(Object.keys(styles).length, Object.keys(flat).length);
	assert.equal(styles["--dsw-alias-bg-base"], flat["--dsw-alias-bg-base"]);
});

test("colour helpers", () => {
	assert.deepEqual(hexRgb("#8ab4ff"), [138, 180, 255]);
	assert.equal(hexRgb("nope"), null);
	assert.deepEqual(mixRgb([0, 0, 0], [100, 100, 100], 0.5), [50, 50, 50]);
});

test("config constants and GPU classification mirror the plugin", () => {
	assert.equal(DPR_CAP, 1.5);
	assert.deepEqual(SCALES, [1, 0.8, 0.65, 0.5]);
	assert.ok(UPSCALE_MODES.includes("fsr1") && UPSCALE_MODES.includes("taau"));
	assert.equal(classifyGpu("Intel(R) Iris(R) Xe Graphics"), "igpu");
	assert.equal(classifyGpu("NVIDIA GeForce RTX 3060"), "balanced");
	assert.equal(classifyGpu("NVIDIA GeForce RTX 4070"), "beast");
	assert.equal(classifyGpu("AMD Radeon RX 9070 XT"), "beast");
	assert.equal(classifyGpu("Apple M3"), "igpu");
	assert.equal(classifyGpu("unknown renderer"), "unknown");
	assert.equal(effectivePreset("auto", "igpu"), "igpu");
	assert.equal(effectivePreset("beast", "igpu"), "beast");
	assert.equal(PRESETS.beast.renderMode, "webgpu");
	assert.equal(SAFE_FPS.igpu, 30);
});

test("normalizeSettings clamps ranges and keeps upscaler / SSAA mutually exclusive", () => {
	const out = normalizeSettings({ blur: 999, saturation: -2, flow: 9, msaa: 4, upscale: "off", fps: 999 });
	assert.equal(out.blur, 48);
	assert.equal(out.saturation, 1);
	assert.equal(out.flow, 1.5);
	assert.equal(out.msaa, 4);
	assert.equal(out.upscale, "off");
	assert.equal(out.fps, 240);
	const both = normalizeSettings({ msaa: 4, upscale: "fsr1", upscaleScale: 0.65 });
	assert.equal(both.upscale, "fsr1");
	assert.equal(both.msaa, 1);
	const fallback = normalizeSettings(null);
	assert.equal(fallback.blur, DEFAULT_SETTINGS.blur);
	assert.equal(fallback.upscale, "off");
});

test("shaders carry the extracted pipeline constants", () => {
	assert.match(VERTEX_SHADER, /gl_Position = vec4\(aPos, 0\.0, 1\.0\)/);
	for (const uniform of ["uRes", "uJitter", "uScreen", "uWin", "uScale", "uDpr", "uTexRes", "uBlend", "uSat", "uDim", "uFlow", "uBeat", "uRipple", "uMouse", "uFit", "uPan", "uFlip"]) {
		assert.ok(FRAGMENT_SHADER.includes(`uniform`) && FRAGMENT_SHADER.includes(uniform), `missing ${uniform}`);
	}
	assert.match(FRAGMENT_SHADER, /0\.05 \* uFlow/);
	assert.match(FRAGMENT_SHADER, /0\.004/);
	assert.match(BLUR_FRAGMENT_SHADER, /0\.1370/);
	assert.match(BLUR_FRAGMENT_SHADER, /0\.1044/);
	assert.match(BLUR_FRAGMENT_SHADER, /0\.0820/);
	assert.match(BLUR_FRAGMENT_SHADER, /0\.0294/);
});

test("WebGL2 pipeline: GLSL ES 3.00 shaders, VAO, webgl2 context, RGBA8 targets", () => {
	for (const [name, source] of [["VERTEX_SHADER", VERTEX_SHADER], ["FRAGMENT_SHADER", FRAGMENT_SHADER], ["BLUR_FRAGMENT_SHADER", BLUR_FRAGMENT_SHADER]]) {
		assert.ok(source.startsWith("#version 300 es"), `${name} must start with #version 300 es`);
		assert.doesNotMatch(source, /\bgl_FragColor\b|\btexture2D\s*\(|\battribute\b|\bvarying\b/, `${name} still uses GLSL ES 1.00 syntax`);
	}
	assert.match(VERTEX_SHADER, /layout\(location = 0\) in vec2 aPos/);
	assert.match(FRAGMENT_SHADER, /out vec4 fragColor;/);
	assert.match(BLUR_FRAGMENT_SHADER, /out vec4 fragColor;/);
	assert.match(FRAGMENT_SHADER, /fragColor = vec4\(color, 1\.0\);/);
	assert.match(BLUR_FRAGMENT_SHADER, /texture\(uTex,/);

	const webgl = readFileSync(new URL("../src/webgl.js", import.meta.url), "utf8");
	assert.match(webgl, /getContext\("webgl2"/);
	assert.doesNotMatch(webgl, /getContext\("webgl"/);
	assert.match(webgl, /createVertexArray\(\)/);
	assert.match(webgl, /gl\.bindVertexArray\(vao\)/);
	assert.match(webgl, /gl\.RGBA8/);
	assert.doesNotMatch(webgl, /texImage2D\(gl\.TEXTURE_2D, 0, gl\.RGBA,/);
	assert.doesNotMatch(webgl, /vertexAttribPointer\(aPos/);

	const upscale = readFileSync(new URL("../src/upscale.js", import.meta.url), "utf8");
	assert.match(upscale, /layout\(location = 0\) in vec2 aPos; out vec2 vUv/);
	assert.equal((upscale.match(/String\.raw`#version 300 es/g) || []).length, 5);
	assert.doesNotMatch(upscale, /\bgl_FragColor\b|\btexture2D\s*\(|\bvarying\b/);
	assert.match(upscale, /createVertexArray\(\)/);
	assert.match(upscale, /gl\.RGBA8/);
});

test("context guard switches to static on first loss and disables on second", () => {
	const events = [];
	const guard = createContextGuard({ onStatic: (e) => events.push(["static", e.count]), onDisable: (e) => events.push(["off", e.count]) });
	assert.equal(guard.handle("restored"), null);
	assert.equal(guard.handle("lost"), "static");
	assert.equal(guard.handle("lost"), "off");
	assert.deepEqual(events, [["static", 1], ["off", 2]]);
});

# liquid-glass-js

**Standalone liquid-glass background engine extracted from [DSH-Theme-Engine](https://github.com/ShuoweiFu/DSH-Theme-Engine).**

把一块会流动的玻璃放进任何网页：WebGL2（GLSL ES 3.00）液态着色器、13-tap 泊松高斯模糊预通道、FSR1 / TAAU / Bicubic / Lanczos 超分、2×2 / 4×4 SSAA 盒式解析、WebGPU（WGSL）实验后端、自适应墨色 token 与五层性能守卫。零依赖、纯 ESM、不依赖 React。

> 渲染器与 [DSH-Theme-Engine](https://github.com/ShuoweiFu/DSH-Theme-Engine) 中「液态玻璃背景」与「壁纸引擎」两个互斥背景模块共用的玻璃层同源：两边都是 WebGL2，内置 WebWallGL 场景播放器的画布也直接以 WebGL2 活纹理喂给本管线。

```js
import { createLiquidCanvas, glassTokens } from "liquid-glass-js";

const glass = createLiquidCanvas({ container: document.getElementById("stage") });
await glass.setWallpaper("/wallpaper.jpg");
glass.setParams({ blur: 10, flow: 0.9, saturation: 1.4, dim: 0.08 });
glass.setUpscale({ mode: "fsr1", scale: 0.65, msaa: 1 });
glass.start();
```

在线演示请打开 `demo/index.html`（需要任意静态服务器，例如 `npm run demo`）。

---

## 特性

| 能力 | 说明 |
| --- | --- |
| **液态玻璃片元着色器** | 屏幕空间映射、两倍频 fbm 域扭曲、指针涟漪（静止 2.5 s 自动整屏跳过）、红蓝通道反向色散、双正弦焦散、对角扫光、饱和度与压暗。GLSL ES 3.00。 |
| **13-tap 泊松高斯模糊预通道** | 归一化 13 抽样（中心 0.1370 / 轴 0.1044 / 对角 0.0820 / 远轴 0.0294），1–4 次 ping-pong FBO，按滑条半径自动决定 pass 数；`blur = 0` 直接采样原纹理。只在壁纸上传或滑条变化时运行，从不逐帧执行。 |
| **WebGL2 渲染器** | `getContext("webgl2")` + GLSL ES 3.00：VAO 共享全屏三角形、`RGBA8` 帧缓冲纹理、`layout(location = 0)` 属性绑定；纹理长边 ≤ 2048 上限、420 ms 换壁纸交叉淡入、`DPR_CAP = 1.5`、动态分辨率阶梯 `1 → 0.8 → 0.65 → 0.5`。 |
| **超分后处理** | `bilinear` / `bicubic`（4×4 Catmull-Rom）/ `lanczos`（Lanczos-2）/ `fsr1`（AMD FidelityFX FSR1：12-tap EASU + RCAS，MIT）/ `taau`（时域累积 + 3×3 邻域钳制，视频等动态源自动退化为双线性避免拖影）/ `checker` / `neural`（边缘锐化回退，非神经网络）。 |
| **SSAA 抗锯齿** | 设置键沿用插件历史的 `msaa`，实现是超采样抗锯齿：内部按 2×2 / 4×4 渲染，再在片元里对精确块做盒式平均（不是单次双线性采样）。4×4 受 16 MP 像素预算限制；与超分互斥。 |
| **WebGPU 后端（实验）** | WGSL 重写同一套屏幕空间管线（独立 13-tap 模糊前置通道、fit/pan/flip、live 纹理上传）。拿不到 adapter / device 时由 `createRenderer()` 自动回落 WebGL2。 |
| **活体壁纸** | 图片 / 视频 / gif·apng（`<video>` + `requestVideoFrameCallback`、隐藏 `<img>`、110/33 ms 兜底定时器）；也可传入任意 `<canvas>` 作为实时纹理源。 |
| **自适应墨色** | `measureInk()` 24×24 采样（`lum` / `content` / `busy`），`decideInk()` 以 WCAG 7:1 为目标选择深色或浅色墨并给出最小霜面浓度，`glassTokens()` 生成完整玻璃 token 表（每 token 含 light/dark 两套）。 |
| **五层性能守卫** | L1 失焦/隐藏暂停（`setPaused`）、L2 帧率上限（`setTargetFps`）、L3 动态分辨率（`autoScale`）、L4 按需渲染（`flow ≤ 0.02` 1.5 s 后挂起，`wake()` 唤醒）、L5 上下文丢失逃生舱（`onFault`）；另有 `createBudgetGuard()` 连续 5 秒超预算回滚与 `createContextGuard()` 10 分钟内二次丢失禁用。 |
| **黑帧防护** | `isBlackSwap()` 在第 1 帧亮帧之后最多拒绝 2 帧近黑帧，避免视频循环 / 采集抖动导致整屏闪黑。 |
| **CSS 玻璃层** | `GLASS_CSS`：启动/降级薄纱、柔光 sheen、边缘倒角与指针高光，以及 `suppressed` 隐藏规则。 |

## 目录结构

```
src/
  index.js      公共导出
  shaders.js    VERTEX_SHADER / FRAGMENT_SHADER / BLUR_FRAGMENT_SHADER / compileShader
  webgl.js      createLiquidCanvas — WebGL2 渲染器（+ 模糊预通道、live 源、DRS、五层保护钩子）
  webgpu.js     createWebGpuCanvas — WebGPU / WGSL 实验后端
  upscale.js    createUpscaler — 空间超分、FSR1、TAAU、checker、neural、SSAA box resolve
  capture.js    measureInk / frameFromVideo / createLiveWallpaper / liveWallpaperFrame
  ink.js        decideInk / isBlackSwap / glassTokens / glass token 工具
  config.js     DPR_CAP / SCALES / DEFAULT_SETTINGS / PRESETS / classifyGpu / probeHardware / normalizeSettings
  guard.js      attachWindowGuard / createBudgetGuard / createContextGuard
  styles.js     GLASS_CSS
  renderer.js   createRenderer — 选后端 + WebGPU→WebGL 自动回落
demo/           原生 HTML/JS 交互演示（无构建步骤）
tests/          node:test 单元测试
```

每个文件顶部注释标明了它来自 DSH-Theme-Engine 的哪个源文件（见 [NOTICE](NOTICE)）。

## 快速开始

### 1. 作为纯视口背景（还原插件默认行为）

不传 `container` 时，渲染器创建一个 `position: fixed; inset: 0; z-index: -2` 的全屏 canvas，并用 `window.screen` / `window.screenX` / DPR 把每个片元映射回真实桌面像素（窗口空间映射）。

```html
<div class="lg-scrim"></div>
<div class="lg-sheen"></div>
<div class="lg-bevel"></div>
<style>/* 或 import { GLASS_CSS } 后注入 <style> */</style>
<script type="module">
  import { createLiquidCanvas, GLASS_CSS } from "./src/index.js";
  document.head.insertAdjacentHTML("beforeend", `<style>${GLASS_CSS}</style>`);
  document.documentElement.dataset.lgEnabled = "on";

  const glass = createLiquidCanvas({
    onInk: (sample) => console.log("wallpaper ink probe", sample),
    onFault: (kind) => document.documentElement.dataset.lgWebgl = "static"
  });
  glass.setParams({ blur: 10, saturation: 1.4, flow: 0.9, dim: 0.08 });
  await glass.setWallpaper("/your-wallpaper.jpg");
  glass.start();
</script>
```

### 2. 作为容器内背景（场景模式）

传入 `container` 后 canvas 以 `position: absolute; inset: 0` 挂进容器，尺寸跟随容器并做 cover 映射——适合做某个区域的液态玻璃背景或在线演示。

```js
const glass = createLiquidCanvas({ container: document.querySelector("#stage") });
```

也可以在演示里直接喂 Canvas 实时源：

```js
const source = document.createElement("canvas"); // 自己每帧重绘
await glass.setWallpaperCanvas(source);
```

### 3. WebGPU 后端

```js
import { createRenderer } from "./src/index.js";

const glass = await createRenderer({ mode: "webgpu", container, fallbackToWebGL: true });
// WebGPU 不可用时自动回落到 createLiquidCanvas()
```

> WebGPU 后端沿用插件契约：`setUpscale` / `armIdle` 按需挂起目前只在 WebGL2 渲染器里实现；需要 FSR1/SSAA 时请用 WebGL2。

## API 参考

### `createLiquidCanvas(options?) → renderer | null`

| option | 默认 | 说明 |
| --- | --- | --- |
| `container` | `null` | 挂载容器；提供时启用场景模式（绝对定位、尺寸跟随容器、DPR 按 1 映射 CSS 像素）。不提供则固定全屏并映射桌面。 |
| `canvas` | 新建 | 复用已有 `<canvas>`。 |
| `zIndex` | `-2` | 全屏模式下 canvas 的 z-index。 |
| `powerPreference` | `"high-performance"` | 透传给 `getContext("webgl2")`。 |
| `onFault(kind)` | — | `"lost"` / `"restored"`：上下文丢失逃生舱（L5）。 |
| `onInk(sample)` | — | 每次成功上传壁纸纹理 / 2 Hz live 采样时回调 `{ lum, content, busy }`。 |
| `onBeat()` | — | 返回 0…1 的低音节拍强度，驱动扭曲/涟漪/焦散/扫光随律动呼吸。 |
| `onLog(message)` | — | 诊断日志（黑帧拒绝、WebGPU 回落等）。 |
| `keepCanvas` | `false` | `dispose()` 时是否保留 canvas 元素。 |

返回对象方法：

| 方法 | 说明 |
| --- | --- |
| `setWallpaper(url, kind = "image")` | `kind`: `"image"`（fetch→ImageBitmap，长边压到 ≤ 2048，420 ms 交叉淡入）或 `"video"` / `"animation"`（活体源）。返回 `Promise<boolean>`。 |
| `setWallpaperCanvas(canvas)` | 把任意 canvas 当作活体纹理源（每 33 ms 兜底上传，可配合 `onBeat` / 自绘动画）。 |
| `clearWallpaperSource()` | 停止 live 源但保留当前纹理。 |
| `setParams({ sat, dim, flow, blur, fit, pan, flip })` | `blur` 变化会立刻重跑一次模糊预通道；`fit` 为索引 `0=cover,1=contain,2=stretch,3=pixel`；`pan` 为 `[x,y]` 0…1（默认 `[0.5,0.5]`）；`flip` 为 `[x,y]` 0/1。 |
| `setUpscale({ mode, scale, msaa })` | `mode` ∈ `off,bilinear,bicubic,lanczos,fsr1,taau,checker,neural`；`scale` ∈ 0.25…1；`msaa` ∈ 1,2,4（SSAA 倍率）。超分与 SSAA 互斥，显式传入的那个生效。 |
| `setTargetFps(n)` | 0 = 不限制，最大 240。 |
| `setAutoScale(bool)` | 动态分辨率开关。 |
| `setPaused(reason, bool)` | 按来源暂停（例如 `"window"`、`"manual"`），全部解除后 300 ms 恢复。 |
| `wake()` | 唤醒按需挂起的渲染器（L4）。 |
| `setMouse(clientX, clientY)` | 更新指针涟漪中心（客户端 CSS 坐标）。 |
| `hasTexture()` / `stats()` / `benchmark(count?)` | 状态 / 统计 / 闭环 GPU 耗时（`gl.finish` + 1px `readPixels`）。 |
| `start()` / `stop()` / `dispose()` | 生命周期。 |

### 着色器参数（默认来自 `DEFAULT_SETTINGS`）

| 参数 | 范围 | 默认 | 作用 |
| --- | --- | --- | --- |
| `blur` | 0–48 px | 10 | 模糊预通道目标半径（CSS 像素，换算到纹理 texel 后 1–4 次 ping-pong）。0 = 清晰原图并释放模糊目标。 |
| `flow` | 0–1.5 | 0.9 | 域扭曲 / 涟漪 / 色散 / 焦散 / 扫光强度；≤ 0.02 且 1.5 s 后进入按需挂起。 |
| `sat` (`saturation`) | 1–2.4 | 1.4 | 饱和度。 |
| `dim` | 0–0.6 | 0.08 | 压暗系数（着色器内 `color *= 1 - dim * 0.85`）。 |
| `tint` | 0–1 | 0.55 | 玻璃着色：只参与 `glassTokens()` 的色温与 token alpha 提升（`0.9 + 0.2 * tint`），WebGPU WGSL 里另混入 6% 白。 |
| `veil` | 0–1 | 0.34 | 霜面浓度：`glassTokens()` 中唯一控制面板不透明度的旋钮。 |
| `fit` / `pan` / `flip` | — | cover / 0.5 / 0 | 壁纸对齐、平移与镜像，直接算在着色器 UV 里。 |

### 超分与 SSAA

所有模式都把 `sceneTarget`（可能是低分辨率 / 超采样分辨率）画到全分辨率画布，且上下文始终是 **WebGL2**（GLSL ES 3.00、VAO、RGBA8 纹理；无计算着色器、无 storage texture）。

| mode | 实现 |
| --- | --- |
| `off` | 直接画到默认帧缓冲；当 `msaa > 1` 时启用 SSAA 盒式解析。 |
| `bilinear` | 一次双线性采样。 |
| `bicubic` | 4×4 Catmull-Rom。 |
| `lanczos` | 4×4 Lanczos-2。 |
| `fsr1` | AMD FSR1：12-tap EASU 放大到临时 FBO，再 RCAS（`uSharp = 0.8`）锐化输出。 |
| `taau` | 时域累积（`uBlend = 0.16` + 3×3 邻域钳制）；live 动态源自动退化为双线性并重置历史。 |
| `checker` | 棋盘相位混合对角线邻居。 |
| `neural` | 边缘检测锐化，结果钳制在局部十字范围内避免光晕（非神经网络）。 |
| SSAA 2×2 / 4×4 | 内部以 2× / 4× 分辨率渲染主着色器，`boxDown()` 对精确 2×2 / 4×4 源 texel 块做平均；4×4 受 16 MP 预算约束自动降 factor。 |

### 自适应墨色与 token

```js
import { measureInk, decideInk, glassTokens, applyGlassTokens, relativeLum, contrastRatio } from "liquid-glass-js";

const sample = measureInk(imageBitmap); // { lum, content, busy }
const decision = decideInk(sample.content, 0.55, 0.34, /* darkTheme */ true);
// → { ink: "dark" | "light", veil: 0.34…1 }   (以 WCAG 7:1 为目标，veil 只会加厚不会变薄)

const tokens = glassTokens(0.55, decision.veil, decision.ink, {
  force: "dark",      // 把两套主题槽位都钉到 dark / light 调色板
  base: "#8ab4ff",    // 自定义玻璃基色（可选，来自 colorMode = custom/intelligent）
  density: 0          // 额外不透明度下限（0…0.85），用于局部区域补偿
});
// tokens 形如 { "--dsw-alias-bg-base": { light: "rgba(...)", dark: "rgba(...)" }, ... }
applyGlassTokens(document.documentElement, tokens, "dark");
```

`glassTokens()` 输出 50+ 个 token：`--dsw-alias-bg-base/layer-1/layer-2/overlay`、卡片/菜单/气泡/输入框底板、整套 `--dsw-alias-label-*` 文字层级、代码块底板等；`ink` 为 `"dark"` / `"light"` 时文字家族与底板极性一起翻转。

`isBlackSwap(sample)` 与 `createBlackWatch()`：亮帧之后最多拒绝 2 帧 `lum < 0.05` 的近黑帧，第 3 帧放行（允许切换到暗色壁纸）。

### 硬件档位与守卫

```js
import { probeHardware, PRESETS, SAFE_FPS, attachWindowGuard, createBudgetGuard } from "liquid-glass-js";

const hw = probeHardware(); // { renderer, vendor, tier: "igpu" | "balanced" | "beast" | "unknown", webgpu }
const preset = PRESETS[hw.tier === "unknown" ? "igpu" : hw.tier]; // { renderMode, fps, autoScale }

const detach = attachWindowGuard(glass, { onResume: () => glass.wake() });
const stopBudget = createBudgetGuard({
  renderer: glass,
  fps: () => currentFps,
  tier: () => hw.tier,
  onRollback: ({ preset }) => applyPreset(preset)
});
// 页面卸载：detach(); stopBudget(); glass.dispose();
```

档位表（`classifyGpu` 本地正则分类，不联网）：核显/未知 → `igpu`（WebGL / 30 fps / DRS 开）；GTX 10/16、RTX 20/30、RX 5000–7000、Arc A → `balanced`（WebGL / 60 fps / DRS 开）；RTX 40/50、RTX A、RX 9000、Arc B → `beast`（WebGPU / 144 fps / DRS 关）。

### 样式层

```js
import { GLASS_CSS } from "liquid-glass-js";
document.head.insertAdjacentHTML("beforeend", `<style>${GLASS_CSS}</style>`);
// html[data-lg-enabled="on"] data-lg-webgl="on|gpu|static" data-lg-mode="light|dark" data-lg-suppressed="on"
// .lg-scrim / .lg-sheen / .lg-bevel
```

## 渲染管线

```
壁纸 / 视频 / Canvas / 桌面捕获
        │  纹理上传（长边 ≤ 2048，UNPACK_FLIP_Y = false，着色器内翻 V）
        ▼
   blur > 0.5 ?
   ├─ 是 → 13-tap 泊松高斯 ×1–4 pass（ping-pong FBO，full-res）
   └─ 否 → 直接采样原纹理
        ▼
   超分 / SSAA 激活 ?
   ├─ 是 → 渲染主着色器到 sceneTarget（低分辨率 ×scale 或 SSAA 2×/4×）
   │        └→ createUpscaler：boxDown / bilinear / bicubic / lanczos / FSR1(EASU+RCAS) / TAAU / checker / neural
   └─ 否 → 主着色器直接画到 canvas
        ▼
   全屏 canvas（fixed z -2 / 容器内 absolute）
```

## 交互演示

```bash
npm run demo        # 等价于 npx serve .，然后打开 /demo/
# 或者
python -m http.server 8080
```

演示页用 `demo/` 里的程序化壁纸（极光 / 深海 / 纸墨 / 霓虹夜，可自身动画）或上传本地图片，实时调节全部外观参数、8 种超分模式、2×2 / 4×4 SSAA、三档性能预设、WebGL2/WebGPU 后端，并显示 `decideInk()` 墨色与对比度读数。

## 测试

```bash
npm test
npm run check
```

单元测试覆盖 WCAG 亮度 / 对比度、`decideInk()`、黑帧守卫、`glassTokens()` 的 alpha 曲线与墨色家族翻转、配置常量与 GPU 分类、`normalizeSettings()` 的互斥规则、着色器关键常量、上下文守卫。

## 提取映射（与 DSH-Theme-Engine 源码对应）

| liquid-glass-js | DSH-Theme-Engine |
| --- | --- |
| `src/shaders.js` | `client/src/08-shaders.js` |
| `src/webgl.js` | `client/src/10-webgl.js`（WebGL2 / GLSL ES 3.00；新增 `container` 场景模式与 `onLog`，其余逻辑保持一致） |
| `src/webgpu.js` | `client/src/09-webgpu.js`（新增 `container` 模式；`setMouse` 改为与 WebGL 一致的客户端坐标） |
| `src/upscale.js` | `client/src/10a-upscale.js` |
| `src/ink.js` | `client/src/05-ink.js`、`06-guard.js`（黑帧守卫）、`03-settings.js`（`glassTokens`） |
| `src/capture.js` | `client/src/04-capture.js` |
| `src/config.js` | `client/src/01-bootstrap.js`、`03-settings.js`（`normalize`） |
| `src/guard.js` | `client/src/12-apply.js`（生命周期暂停 / 预算回滚 / 上下文降级） |
| `src/styles.js` | `client/src/07-styles.js`（玻璃薄纱 / sheen / bevel） |

## 许可

[Apache-2.0](LICENSE)。FSR1 EASU / RCAS 着色器移植遵循 AMD MIT 许可，见 [NOTICE](NOTICE)。

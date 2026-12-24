// src/curve.ts
var CURVE = [
	0,
	0,
	0,
	1,
	1,
	1,
	2,
	2,
	3,
	3,
	3,
	3,
	4,
	4,
	5,
	5,
	6,
	6,
	6.5,
	7,
	8,
	8,
	8,
	9,
	9.5,
	10,
	10,
	11,
	11,
	12,
	12,
	13,
	13,
	14,
	14,
	15,
	15,
	16,
	16,
	16.5,
	17,
	18,
	18,
	19,
	19,
	20,
	20,
	21,
	21,
	22,
	22,
	22,
	23,
	23,
	24,
	24,
	25,
	25,
	26,
	26,
	26.5,
	27,
	27,
	28,
	29,
	30,
	30,
	30.5,
	31,
	31,
	31,
	32,
	32,
	33,
	34,
	34,
	35,
	35.5,
	36.5,
	37,
	37.5,
	38,
	38,
	39,
	39.5,
	40,
	40,
	41,
	41.5,
	42,
	43,
	43.5,
	44,
	44.5,
	45,
	45,
	46,
	47,
	47.5,
	48,
	49,
	49.5,
	50.5,
	51,
	52,
	52.5,
	53.5,
	54,
	55,
	56,
	56.5,
	57,
	57.5,
	58.5,
	59.5,
	60,
	60.5,
	61,
	62,
	62.5,
	63,
	63.5,
	64,
	64.5,
	65.5,
	66.5,
	67.5,
	68,
	68.5,
	69.5,
	70.5,
	71,
	72,
	72,
	73,
	73,
	74,
	74,
	75,
	75.5,
	76,
	77,
	78,
	79,
	81,
	81.5,
	83,
	84,
	85,
	85,
	86,
	87,
	88,
	89,
	90,
	90.5,
	92,
	92,
	93,
	94,
	95,
	96,
	96.5,
	97.5,
	98,
	99,
	100,
	101.5,
	103,
	105,
	106,
	108,
	110,
	111,
	112,
	113.5,
	116,
	117,
	118,
	119,
	120.5,
	122,
	123,
	125,
	125.5,
	127.5,
	129,
	130.5,
	131.5,
	132.5,
	133.5,
	133.5,
	134.5,
	136,
	136,
	137,
	138,
	138.5,
	140.5,
	142,
	143,
	144,
	144.5,
	146,
	147,
	148,
	149,
	150,
	151,
	152,
	154,
	155.5,
	157,
	157.5,
	158.5,
	159.5,
	161,
	162,
	163,
	164,
	165,
	166.5,
	167.5,
	168,
	169,
	170,
	170.5,
	172,
	172.5,
	174,
	174.5,
	176,
	177.5,
	178.5,
	180,
	181,
	183,
	185,
	186.5,
	188,
	190,
	191,
	192.5,
	194.5,
	196,
	198.5,
	201.5,
	203,
	206,
	207.5,
	210,
	212,
	218.5,
	222,
	228.5,
	239,
	255
];
// src/grade.ts
var MIX = [
	45,
	42,
	13
];
var MATCH = .85;
var KNEE = 206;
var clamp$3 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function histogram(rgba) {
	const h = new Float64Array(256);
	for (let i = 0; i < rgba.length; i += 4) h[Math.min(255, Math.round((rgba[i] * MIX[0] + rgba[i + 1] * MIX[1] + rgba[i + 2] * MIX[2]) / 100))]++;
	return h;
}
function shape(v, t) {
	const gain = 2 ** (Math.abs(t.exposure) / 50);
	v = t.exposure >= 0 ? 1 - (1 - v) ** gain : v / gain;
	const hi = t.highlights / 100, lo = t.shadows / 100;
	for (let i = 0; i < 2; i++) v = clamp$3(v + .92 * v * (1 - v) * (hi * v + lo * (1 - v)), 0, 1);
	const s = 2 ** (Math.max(0, t.contrast) / 80);
	v = v < .4 ? .4 * (v / .4) ** s : 1 - .6 * ((1 - v) / .6) ** s;
	v += (.4 - v) * (Math.max(0, -t.contrast) / 160);
	v *= 1 + t.whites / 300;
	const b = t.blacks / 100;
	return clamp$3(b >= 0 ? v + b * .2 * (1 - v) : (v + b * .2) / (1 + b * .2), 0, 1);
}
function makeLut(hist, t) {
	const total = hist.reduce((a, b) => a + b, 0) || 1;
	const pulled = new Float64Array(256), lut = new Float32Array(256);
	let below = 0;
	for (let x = 0; x < 256; x++) {
		below += hist[x];
		const at = below / total * 256, i = Math.min(255, Math.floor(at));
		pulled[x] = .15000000000000002 * x + MATCH * (CURVE[i] + (CURVE[i + 1] - CURVE[i]) * (at - i));
	}
	let top = 0, black = 0;
	for (let x = 0; x < 256; x++) {
		let sum = 0;
		for (let d = -4; d <= 4; d++) sum += pulled[clamp$3(x + d, 0, 255)];
		top = Math.max(top, sum / 9);
		if (x === 0) black = top;
		let v = top - black;
		if (v > KNEE) v = KNEE + 30 * Math.tanh((v - KNEE) / 30);
		lut[x] = shape(clamp$3(v / 255, 0, 1), t);
	}
	return lut;
}
// src/colour.ts
var STRENGTH = 1.5;
var GREY = 7;
var towards = (degrees) => {
	const at = (d) => Math.cos((degrees - d) * Math.PI / 180) * Math.sqrt(2 / 3);
	return [
		at(0),
		at(120),
		at(240)
	];
};
var HUES = [
	{
		name: "reds",
		dir: towards(5)
	},
	{
		name: "yellows",
		dir: towards(50)
	},
	{
		name: "greens",
		dir: towards(130)
	},
	{
		name: "blues",
		dir: towards(225)
	}
];
var packed = (a) => HUES.flatMap((h) => [...h.dir, a[h.name] / 100 * STRENGTH]);
function hueOf([r, g, b]) {
	const mean = (r + g + b) / 3;
	if (Math.hypot(r - mean, g - mean, b - mean) < GREY) return null;
	const along = (h) => r * h.dir[0] + g * h.dir[1] + b * h.dir[2];
	return HUES.reduce((a, h) => along(h) > along(a) ? h : a).name;
}
function sample(px, w, h, x, y) {
	const at = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n))), i0 = at(x, w), j0 = at(y, h), c = [
		0,
		0,
		0
	];
	let n = 0;
	for (let j = Math.max(0, j0 - 1); j <= Math.min(h - 1, j0 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(w - 1, i0 + 1); i++, n++) for (let k = 0; k < 3; k++) c[k] += px[(j * w + i) * 4 + k];
	return hueOf([
		c[0] / n,
		c[1] / n,
		c[2] / n
	]);
}
// src/look.ts
var START = {
	exposure: 0,
	highlights: 0,
	shadows: 0,
	contrast: 0,
	whites: 0,
	blacks: 0,
	reds: 0,
	yellows: 0,
	greens: 0,
	blues: 0,
	sharpness: 10,
	clarity: 0,
	grain: 10,
	vignette: 0,
	straighten: 0,
	zoom: 100,
	cx: .5,
	cy: .5,
	shape: "original",
	turn: 0
};
var SHAPES = {
	original: 0,
	"1:1": 1,
	"4:5": .8,
	"3:4": .75,
	"9:16": 9 / 16,
	"16:9": 16 / 9
};
var GROUPS = {
	light: [
		[
			"exposure",
			-100,
			100
		],
		[
			"highlights",
			-100,
			100
		],
		[
			"shadows",
			-100,
			100
		]
	],
	tone: [
		[
			"contrast",
			-100,
			100
		],
		[
			"whites",
			-100,
			100
		],
		[
			"blacks",
			-100,
			100
		]
	],
	colour: HUES.map((h) => [
		h.name,
		-100,
		100
	]),
	detail: [
		[
			"sharpness",
			0,
			100
		],
		[
			"clarity",
			-100,
			100
		],
		[
			"grain",
			0,
			100
		],
		[
			"vignette",
			0,
			100
		]
	],
	crop: [[
		"straighten",
		-15,
		15
	], [
		"zoom",
		100,
		400
	]]
};
// src/crop.ts
var clamp$2 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function frameOf(pw, ph, c) {
	const [W, H] = c.turn % 2 ? [ph, pw] : [pw, ph], ratio = SHAPES[c.shape] || W / H, angle = c.straighten * Math.PI / 180;
	const cos = Math.cos(Math.abs(angle)), sin = Math.sin(Math.abs(angle));
	let w = Math.min(W, H * ratio), h = w / ratio;
	const k = Math.min(1, W / (w * cos + h * sin), H / (w * sin + h * cos)) / (c.zoom / 100);
	w *= k;
	h *= k;
	const bx = (w * cos + h * sin) / 2, by = (w * sin + h * cos) / 2;
	return {
		W,
		H,
		w,
		h,
		angle,
		x: clamp$2(c.cx * W, bx, W - bx),
		y: clamp$2(c.cy * H, by, H - by)
	};
}
function toPhoto(u, v, f, turn) {
	const dx = (u - .5) * f.w, dy = (v - .5) * f.h, cos = Math.cos(f.angle), sin = Math.sin(f.angle);
	const x = (f.x + cos * dx - sin * dy) / f.W, y = (f.y + sin * dx + cos * dy) / f.H;
	return [
		[x, y],
		[y, 1 - x],
		[1 - x, 1 - y],
		[1 - y, x]
	][turn % 4];
}
var turned = (c) => ({
	turn: (c.turn + 1) % 4,
	cx: 1 - c.cy,
	cy: c.cx
});
// src/dial.ts
var clamp$1 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var words = (k, v) => (k === "zoom" ? `${(v / 100).toFixed(1)}×` : k === "straighten" ? `${v.toFixed(1)}°` : String(Math.round(v))).replace(/^-(0(\.0)?)(?=°|$)/, "$1");
function dial(key, min, max, on) {
	const el = document.createElement("div"), home = START[key], span = max - min, unit = key === "straighten" ? .1 : 1;
	el.className = "dial";
	el.tabIndex = 0;
	el.setAttribute("role", "slider");
	el.setAttribute("aria-label", key);
	el.setAttribute("aria-valuemin", String(min));
	el.setAttribute("aria-valuemax", String(max));
	el.innerHTML = `<span>${key}</span><div class="rail"><i></i><b></b></div><output></output>`;
	const rail = el.querySelector(".rail"), fill = rail.querySelector("i"), knob = rail.querySelector("b"), out = el.querySelector("output");
	const place = (v) => clamp$1((v - min) / span, 0, 1), zero = place(clamp$1(0, min, max));
	const move = (raw) => on.change(clamp$1(Math.abs(raw - home) < span * .018 ? home : Math.round(raw / unit) * unit, min, max));
	let from = null, tapped = 0;
	el.addEventListener("pointerdown", (e) => {
		if (from || e.button) return;
		const r = rail.getBoundingClientRect();
		let v = on.value();
		if (e.pointerType === "mouse" && e.clientX >= r.left - 9 && e.clientX <= r.right + 9 && Math.abs(e.clientX - (r.left + place(v) * r.width)) > 12) {
			v = min + clamp$1((e.clientX - r.left) / r.width, 0, 1) * span;
			move(v);
		}
		from = {
			id: e.pointerId,
			x: e.clientX,
			v
		};
		el.setPointerCapture(e.pointerId);
		el.classList.add("held");
	});
	el.addEventListener("pointermove", (e) => {
		if (from?.id === e.pointerId && e.clientX !== from.x) move(from.v + (e.clientX - from.x) / rail.clientWidth * span);
	});
	const end = (e) => {
		if (from?.id !== e.pointerId) return;
		const still = Math.abs(e.clientX - from.x) < 6;
		from = null;
		el.classList.remove("held");
		if (still && e.timeStamp - tapped < 320) {
			on.change(home);
			tapped = 0;
		} else tapped = still ? e.timeStamp : 0;
		on.done();
	};
	el.addEventListener("pointerup", end);
	el.addEventListener("pointercancel", end);
	el.addEventListener("keydown", (e) => {
		const by = {
			ArrowLeft: -1,
			ArrowDown: -1,
			ArrowRight: 1,
			ArrowUp: 1,
			PageDown: -10,
			PageUp: 10
		}[e.key], to = {
			Home: min,
			End: max,
			Backspace: home,
			Delete: home
		}[e.key];
		if (by === void 0 && to === void 0) return;
		e.preventDefault();
		on.change(clamp$1(to ?? on.value() + by * (e.shiftKey ? 10 : 1) * unit, min, max));
		on.done();
	});
	let last = NaN;
	return {
		el,
		show(v) {
			if (v === last) return;
			last = v;
			const p = place(v);
			knob.style.left = `${p * 100}%`;
			fill.style.left = `${Math.min(p, zero) * 100}%`;
			fill.style.width = `${Math.abs(p - zero) * 100}%`;
			const text = words(key, v);
			if (out.textContent !== text) {
				out.textContent = text;
				el.setAttribute("aria-valuenow", String(Math.round(v * 10) / 10));
				el.setAttribute("aria-valuetext", text);
			}
		}
	};
}
// src/photo.ts
var MAX_PIXELS = 167e5;
var SMALL = 256;
function fit(w, h, maxEdge, maxPixels = 1e400) {
	const k = Math.min(1, maxEdge / Math.max(w, h), Math.sqrt(maxPixels / (w * h)));
	return k === 1 ? [w, h] : [Math.max(1, Math.floor(w * k)), Math.max(1, Math.floor(h * k))];
}
var saveName = (name) => `${name.replace(/\.[^.]*$/, "") || "photo"}-mono.jpg`;
function scaled(src, w, h) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	const x = c.getContext("2d", { willReadFrequently: Math.max(w, h) <= SMALL });
	if (Math.max(w, h) <= SMALL) x.imageSmoothingEnabled = false;
	else x.imageSmoothingQuality = "high";
	x.drawImage(src, 0, 0, w, h);
	return c;
}
async function decode(blob, name, maxEdge) {
	let full = await createImageBitmap(blob);
	const [w, h] = fit(full.width, full.height, maxEdge, MAX_PIXELS);
	if (w !== full.width) {
		const c = scaled(full, w, h);
		full.close();
		full = await createImageBitmap(c);
		c.width = c.height = 0;
	}
	const small = scaled(full, ...fit(w, h, SMALL));
	const px = small.getContext("2d").getImageData(0, 0, small.width, small.height).data;
	return {
		name,
		blob,
		w,
		h,
		full,
		px,
		pw: small.width,
		ph: small.height
	};
}
// src/render.ts
var WHOLE = {
	x: 0,
	y: 0,
	w: 1,
	h: 1
};
var VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
var FRAGMENT = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D photo,lut;uniform vec2 outSize,full,middle,size;uniform vec4 view,hue[4];uniform vec3 mixw;
uniform int turn;uniform float angle,lod,px,sharp,clarity,grain,vignette,colour;out vec4 o;
vec2 at(vec2 p){vec2 d=(p-.5)*size;float c=cos(angle),s=sin(angle);vec2 q=(middle+vec2(c*d.x-s*d.y,s*d.x+c*d.y))/full;
 return turn==0?q:turn==1?vec2(q.y,1.-q.x):turn==2?1.-q:vec2(1.-q.y,q.x);}
float tone(vec2 p,float l){vec3 c=textureLod(photo,at(p),l).rgb;float g=dot(c,mixw),strength=length(c-(c.r+c.g+c.b)/3.);
 for(int n=0;n<4;n++){float a=dot(c,hue[n].xyz);g+=hue[n].w*max(a,0.)*smoothstep(0.,.8,a/(strength+.000004));}
 g=clamp(g,0.,1.)*255.;int i=int(g);return mix(texelFetch(lut,ivec2(i,0),0).r,texelFetch(lut,ivec2(min(i+1,255),0),0).r,g-float(i));}
float hash(vec2 p){uvec2 q=uvec2(ivec2(p)+32768);uint n=q.x*1597334677u^q.y*3812015801u;n=(n^(n>>15))*2246822519u;n^=n>>13;return float(n&0xffffffu)/16777215.;}
float speck(vec2 p){return(hash(p)+hash(p+971.)+hash(p+1733.)-1.5)*2.;}
float noise(vec2 p){vec2 i=floor(p),f=p-i;return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),mix(speck(i+vec2(0,1)),speck(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=view.xy+vec2(gl_FragCoord.x,outSize.y-gl_FragCoord.y)/outSize*view.zw;
 vec3 raw=colour>0.?textureLod(photo,at(p),lod).rgb:vec3(0);
 vec2 unit=vec2(max(size.x,size.y)/1334.)/size;float v=tone(p,lod);
 vec2 t=unit*1.2;float near=(tone(p+vec2(t.x,0),lod)+tone(p-vec2(t.x,0),lod)+tone(p+vec2(0,t.y),lod)+tone(p-vec2(0,t.y),lod))*.25,crisp=v-near;
 if(clarity!=0.){float l=max(lod,log2(20.*px)),far=0.;vec2 r=unit*34.;
  far+=tone(p+r*vec2(1,0),l)+tone(p-r*vec2(1,0),l)+tone(p+r*vec2(0,1),l)+tone(p-r*vec2(0,1),l);
  r*=.62;far+=tone(p+r,l)+tone(p-r,l)+tone(p+r*vec2(1,-1),l)+tone(p-r*vec2(1,-1),l);
  v+=clarity*(v-far*.125)*(1.-pow(abs(v*2.-1.),3.));}
 v+=sharp*crisp;vec2 e=(p-.5)*2.;v*=max(1.-vignette*dot(e,e)*.5,0.);
 v+=grain*noise(p/unit*.5);o=vec4(mix(vec3(clamp(v,0.,1.)),raw,colour),1);}`;
var NAMES = [
	"photo",
	"lut",
	"outSize",
	"full",
	"middle",
	"size",
	"view",
	"hue",
	"mixw",
	"turn",
	"angle",
	"lod",
	"px",
	"sharp",
	"clarity",
	"grain",
	"vignette",
	"colour"
];
var Renderer = class {
	canvas;
	maxEdge;
	gl;
	u;
	texture = null;
	hist = new Float64Array(256);
	pw = 1;
	ph = 1;
	constructor(canvas) {
		this.canvas = canvas;
		const gl = canvas.getContext("webgl2", {
			alpha: false,
			antialias: false,
			depth: false
		});
		if (!gl) throw new Error("no webgl2");
		this.gl = gl;
		this.maxEdge = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
		this.start();
	}
	start() {
		const gl = this.gl, p = gl.createProgram();
		for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			gl.attachShader(p, s);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`shader: ${gl.getProgramInfoLog(p)}`);
		gl.useProgram(p);
		this.u = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(p, n)]));
		gl.bindVertexArray(gl.createVertexArray());
		gl.uniform1i(this.u.photo, 0);
		gl.uniform1i(this.u.lut, 1);
		gl.uniform3f(this.u.mixw, MIX[0] / 100, MIX[1] / 100, MIX[2] / 100);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		this.texture = null;
	}
	load(photo) {
		const gl = this.gl;
		gl.activeTexture(gl.TEXTURE0);
		gl.deleteTexture(this.texture);
		this.texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo.full);
		gl.generateMipmap(gl.TEXTURE_2D);
		photo.full.close();
		photo.full = null;
		this.hist = histogram(photo.px);
		this.pw = photo.w;
		this.ph = photo.h;
	}
	draw(s, turn, view, w, h) {
		const gl = this.gl, u = this.u, c = this.canvas, scale = s.w * view.w / w;
		if (c.width !== w || c.height !== h) {
			c.width = w;
			c.height = h;
		}
		gl.viewport(0, 0, w, h);
		gl.activeTexture(gl.TEXTURE1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, 1, 0, gl.RED, gl.FLOAT, makeLut(this.hist, s));
		gl.uniform2f(u.outSize, w, h);
		if (turn % 2) gl.uniform2f(u.full, this.ph, this.pw);
		else gl.uniform2f(u.full, this.pw, this.ph);
		gl.uniform2f(u.middle, s.x, s.y);
		gl.uniform2f(u.size, s.w, s.h);
		gl.uniform4f(u.view, view.x, view.y, view.w, view.h);
		gl.uniform4fv(u.hue, packed(s));
		gl.uniform1i(u.turn, turn);
		gl.uniform1f(u.angle, s.angle);
		gl.uniform1f(u.lod, Math.max(0, Math.log2(scale)));
		gl.uniform1f(u.px, Math.max(s.w, s.h) / 1334);
		gl.uniform1f(u.sharp, s.sharpness * .015);
		gl.uniform1f(u.clarity, s.clarity * .009);
		gl.uniform1f(u.grain, s.grain * 6e-4);
		gl.uniform1f(u.vignette, s.vignette / 100);
		gl.uniform1f(u.colour, s.colour);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
};
// src/main.ts
var $ = (id) => document.getElementById(id);
var app = $("app");
var stage = $("stage");
var pic = $("pic");
var canvas = $("view");
var spot = $("spot");
var toast = $("toast");
var undo = $("undo");
var redo = $("redo");
var save = $("save");
var file = $("file");
var calm = matchMedia("(prefers-reduced-motion:reduce)");
var wait = (ms) => new Promise((r) => setTimeout(r, ms));
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var renderer;
var photo = null;
var look = { ...START };
var settled = look;
var past = [];
var future = [];
var tab = "light";
var frame;
var FINE = {
	colour: .003,
	z: .002,
	vx: 2e-4,
	vy: 2e-4,
	angle: 2e-4,
	straighten: .01
};
var eye = {
	z: 1,
	vx: .5,
	vy: .5
};
var goal;
var now = null;
var colour = 0;
var fade = 60;
var running = 0;
var before = 0;
var room = [1, 1];
var dense = 1;
function aim() {
	if (!photo) return;
	frame = frameOf(photo.w, photo.h, look);
	look.cx = frame.x / frame.W;
	look.cy = frame.y / frame.H;
	const { shape: _s, turn: _t, cx: _x, cy: _y, ...dials } = look;
	goal = {
		...dials,
		x: frame.x,
		y: frame.y,
		w: frame.w,
		h: frame.h,
		angle: frame.angle,
		colour,
		...eye
	};
	now ??= { ...goal };
	if (!running) {
		before = performance.now();
		running = requestAnimationFrame(tick);
	}
}
function snap(...keys) {
	aim();
	if (now) for (const k of keys) now[k] = goal[k];
}
function tick(time) {
	const dt = clamp(time - before, 1, 100);
	before = time;
	let moving = false;
	for (const k of Object.keys(goal)) {
		const d = goal[k] - now[k];
		if (Math.abs(d) <= (FINE[k] ?? .1) || calm.matches) now[k] = goal[k];
		else {
			now[k] += d * (1 - Math.exp(-dt / (k === "colour" ? fade : 55)));
			moving = true;
		}
	}
	paint();
	running = moving ? requestAnimationFrame(tick) : 0;
}
function box(s) {
	const fit = Math.min(room[0] / s.w, room[1] / s.h) * s.z, w = Math.min(room[0], s.w * fit), h = Math.min(room[1], s.h * fit);
	const vw = w / (s.w * fit), vh = h / (s.h * fit);
	return {
		w,
		h,
		view: {
			x: clamp(s.vx - vw / 2, 0, 1 - vw),
			y: clamp(s.vy - vh / 2, 0, 1 - vh),
			w: vw,
			h: vh
		}
	};
}
function paint() {
	if (!now) return;
	const b = box(now), w = Math.max(1, Math.round(b.w)), h = Math.max(1, Math.round(b.h));
	canvas.style.width = `${w}px`;
	canvas.style.height = `${h}px`;
	renderer.draw(now, look.turn, b.view, Math.round(w * dense), Math.round(h * dense));
	for (const [k, row] of rows) row.show(now[k]);
}
function edit(part) {
	look = {
		...look,
		...part
	};
	aim();
}
function settle() {
	if (JSON.stringify(look) !== JSON.stringify(settled)) {
		past.push(settled);
		future = [];
	}
	settled = { ...look };
	sync();
}
function sync() {
	undo.disabled = !past.length;
	redo.disabled = !future.length;
	document.querySelectorAll("[data-shape]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.shape === look.shape)));
}
function step(from, to) {
	const next = from.pop();
	if (!next) return;
	to.push(settled);
	const spun = next.turn !== look.turn;
	settled = next;
	look = { ...next };
	home();
	sync();
	if (spun) snap("x", "y", "w", "h", "angle");
	else aim();
}
function home() {
	eye.z = 1;
	eye.vx = eye.vy = .5;
}
function rotate() {
	const old = canvas.clientHeight;
	home();
	look = {
		...look,
		...turned(look)
	};
	snap("x", "y", "w", "h", "angle", "z", "vx", "vy");
	paint();
	settle();
	if (!calm.matches) pic.animate([{ transform: `rotate(-90deg) scale(${old / canvas.clientWidth})` }, { transform: "none" }], {
		duration: 420,
		easing: "cubic-bezier(.32,.72,0,1)"
	});
}
function show(original) {
	if (!photo || colour === +original) return;
	colour = +original;
	fade = 55;
	$("compare").setAttribute("aria-pressed", String(original));
	aim();
}
var ICONS = {
	light: "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400\"/>",
	tone: "<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><path class=\"fill\" d=\"M12 3.500a8.500 8.500 0 010 17z\"/>",
	colour: "<circle cx=\"12\" cy=\"8.500\" r=\"5\"/><circle cx=\"8.500\" cy=\"14.500\" r=\"5\"/><circle cx=\"15.500\" cy=\"14.500\" r=\"5\"/>",
	detail: "<path d=\"M12 4l8.500 15.500h-17z\"/><path class=\"fill\" d=\"M12 4l8.500 15.500H12z\"/>",
	crop: "<path d=\"M7 2.500V17h14.500M2.500 7H17v14.500\"/>"
};
var rows = new Map();
var order = Object.keys(GROUPS);
for (const name of order) {
	const t = document.createElement("button"), g = document.createElement("div");
	t.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>${name}`;
	t.id = `tab-${name}`;
	t.setAttribute("role", "tab");
	t.setAttribute("aria-controls", `group-${name}`);
	t.addEventListener("click", () => choose(name));
	g.id = `group-${name}`;
	g.className = "group";
	g.setAttribute("role", "tabpanel");
	g.setAttribute("aria-labelledby", t.id);
	if (name === "crop") {
		const s = document.createElement("div");
		s.className = "shapes";
		s.innerHTML = Object.keys(SHAPES).map((k) => `<button role="radio" data-shape="${k}">${k}</button>`).join("") + "<button class=\"icon\" id=\"turn\" aria-label=\"turn right\"><svg viewBox=\"0 0 24 24\"><rect x=\"4\" y=\"10\" width=\"11\" height=\"10\" rx=\"2\"/><path d=\"M9 5.500h6a4.500 4.500 0 014.500 4.500v3M17 10.500l2.500 2.500 2.500-2.500\"/></svg></button>";
		s.addEventListener("click", (e) => {
			const b = e.target.closest("button");
			if (b?.id === "turn") rotate();
			else if (b?.dataset.shape) {
				edit({ shape: b.dataset.shape });
				settle();
			}
		});
		g.append(s);
	}
	for (const [key, min, max] of GROUPS[name]) {
		const row = dial(key, min, max, {
			value: () => look[key],
			change: (v) => edit({ [key]: v }),
			done: settle
		});
		rows.set(key, row);
		g.append(row.el);
	}
	$("tabs").append(t);
	$("groups").append(g);
}
function choose(name) {
	tab = app.dataset.tab = name;
	const at = order.indexOf(name);
	order.forEach((n, i) => {
		const g = $(`group-${n}`);
		g.classList.toggle("on", i === at);
		g.classList.toggle("left", i < at);
		$(`tab-${n}`).setAttribute("aria-selected", String(i === at));
	});
	if (name === "crop") {
		home();
		aim();
	}
}
$("tabs").addEventListener("keydown", (e) => {
	const by = {
		ArrowLeft: -1,
		ArrowRight: 1
	}[e.key];
	if (by) {
		const n = order[(order.indexOf(tab) + by + order.length) % order.length];
		choose(n);
		$(`tab-${n}`).focus();
	}
});
var fingers = new Map();
var act = null;
var lastTap = {
	at: 0,
	x: 0,
	y: 0
};
var scale = () => Math.min(room[0] / frame.w, room[1] / frame.h) * eye.z;
function middle() {
	const r = stage.getBoundingClientRect();
	return {
		x: r.x + r.width / 2,
		y: r.y + r.height / 2
	};
}
function pinned() {
	const half = (r, s) => Math.min(.5, r / (s * scale()) / 2), a = half(room[0], frame.w), b = half(room[1], frame.h);
	eye.vx = clamp(eye.vx, a, 1 - a);
	eye.vy = clamp(eye.vy, b, 1 - b);
}
function closer(to, x, y) {
	const m = middle(), dx = x - m.x, dy = y - m.y, a = scale();
	eye.z = clamp(to, 1, Math.max(4, 3 / (scale() / eye.z)));
	const b = scale();
	eye.vx += dx / (a * frame.w) - dx / (b * frame.w);
	eye.vy += dy / (a * frame.h) - dy / (b * frame.h);
	pinned();
}
function under(x, y) {
	const m = middle(), u = eye.vx + (x - m.x) / (scale() * frame.w), v = eye.vy + (y - m.y) / (scale() * frame.h);
	return u < 0 || v < 0 || u > 1 || v > 1 ? null : [u, v];
}
var gapOf = () => {
	const [a, b] = [...fingers.values()];
	return {
		gap: Math.hypot(a.x - b.x, a.y - b.y) || 1,
		x: (a.x + b.x) / 2,
		y: (a.y + b.y) / 2
	};
};
function stopAct() {
	if (act) clearTimeout(act.timer);
	spot.classList.remove("on");
	show(false);
}
stage.addEventListener("pointerdown", (e) => {
	if (!photo || app.dataset.at !== "edit" || e.button || fingers.size > 1) return;
	stage.setPointerCapture(e.pointerId);
	fingers.set(e.pointerId, {
		x: e.clientX,
		y: e.clientY
	});
	const base = {
		x: e.clientX,
		y: e.clientY,
		at: e.timeStamp,
		far: false,
		look: { ...look },
		eye: { ...eye },
		gap: 1,
		hue: null,
		timer: 0
	};
	if (fingers.size === 2) {
		stopAct();
		if (act?.kind === "colour") {
			look = act.look;
			base.look = { ...look };
			aim();
		}
		const g = gapOf();
		act = {
			...base,
			kind: "pinch",
			x: g.x,
			y: g.y,
			gap: g.gap,
			far: true
		};
		return;
	}
	act = {
		...base,
		kind: tab === "crop" ? "crop" : tab === "colour" ? "colour" : eye.z > 1.01 ? "pan" : "wait"
	};
	const p = under(e.clientX, e.clientY);
	if (act.kind === "wait") act.timer = window.setTimeout(() => {
		if (act?.kind === "wait") {
			act.kind = "original";
			show(true);
		}
	}, 160);
	if (act.kind === "colour" && p) {
		act.hue = sample(photo.px, photo.pw, photo.ph, ...toPhoto(p[0], p[1], frame, look.turn));
		if (act.hue) {
			const r = pic.getBoundingClientRect();
			spot.style.left = `${e.clientX - r.x}px`;
			spot.style.top = `${e.clientY - r.y}px`;
			spot.classList.add("on");
			rows.get(act.hue).el.classList.add("held");
		}
	}
});
stage.addEventListener("pointermove", (e) => {
	const f = fingers.get(e.pointerId);
	if (!f || !act) return;
	f.x = e.clientX;
	f.y = e.clientY;
	if (act.kind === "pinch") {
		if (fingers.size < 2) return;
		const g = gapOf(), k = g.gap / act.gap;
		if (tab === "crop") {
			const s = scale();
			edit({
				zoom: clamp(act.look.zoom * k, 100, 400),
				cx: act.look.cx - (g.x - act.x) / s / frame.W,
				cy: act.look.cy - (g.y - act.y) / s / frame.H
			});
			snap("zoom", "x", "y", "w", "h");
			return;
		}
		Object.assign(eye, act.eye);
		closer(act.eye.z * k, act.x, act.y);
		eye.vx -= (g.x - act.x) / (scale() * frame.w);
		eye.vy -= (g.y - act.y) / (scale() * frame.h);
		pinned();
		return snap("z", "vx", "vy");
	}
	const dx = e.clientX - act.x, dy = e.clientY - act.y;
	if (!act.far && Math.hypot(dx, dy) < 6) return;
	if (!act.far && act.kind === "wait") {
		clearTimeout(act.timer);
		act.kind = "none";
	}
	act.far = true;
	if (act.kind === "pan") {
		eye.vx = act.eye.vx - dx / (scale() * frame.w);
		eye.vy = act.eye.vy - dy / (scale() * frame.h);
		pinned();
		snap("vx", "vy");
	}
	if (act.kind === "crop") {
		const s = scale();
		edit({
			cx: act.look.cx - dx / s / frame.W,
			cy: act.look.cy - dy / s / frame.H
		});
		snap("x", "y");
	}
	if (act.kind === "colour" && act.hue) edit({ [act.hue]: Math.round(clamp(act.look[act.hue] - dy / 1.8, -100, 100)) });
});
var lift = (e) => {
	if (!fingers.delete(e.pointerId) || !act) return;
	if (act.kind === "pinch" && fingers.size) return;
	if (act.hue) rows.get(act.hue).el.classList.remove("held");
	stopAct();
	const tap = !act.far && e.type === "pointerup" && e.timeStamp - act.at < 260;
	act = null;
	settle();
	if (!tap) return;
	if (tab !== "crop" && e.timeStamp - lastTap.at < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
		if (eye.z > 1.01) home();
		else closer(3, e.clientX, e.clientY);
		aim();
		lastTap.at = 0;
	} else lastTap = {
		at: e.timeStamp,
		x: e.clientX,
		y: e.clientY
	};
};
stage.addEventListener("pointerup", lift);
stage.addEventListener("pointercancel", lift);
var wheeling = 0;
stage.addEventListener("wheel", (e) => {
	e.preventDefault();
	if (!photo || app.dataset.at !== "edit") return;
	const k = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002));
	if (tab === "crop") {
		edit({ zoom: clamp(look.zoom * k, 100, 400) });
		clearTimeout(wheeling);
		wheeling = window.setTimeout(settle, 250);
	} else {
		closer(eye.z * k, e.clientX, e.clientY);
		aim();
	}
}, { passive: false });
var telling = 0;
function tell(text) {
	toast.textContent = text;
	toast.classList.add("on");
	clearTimeout(telling);
	telling = window.setTimeout(() => toast.classList.remove("on"), 2e3);
}
var turnOf = 0;
async function open(blob, name) {
	const ticket = ++turnOf, body = document.body.classList;
	body.add("busy");
	let next;
	try {
		[next] = await Promise.all([decode(blob, name, renderer.maxEdge), wait(calm.matches ? 0 : 260)]);
	} catch {
		if (ticket === turnOf) {
			body.remove("busy");
			tell("this photo can't be opened");
		}
		return;
	}
	if (ticket !== turnOf) {
		next.full?.close();
		return;
	}
	photo = next;
	look = { ...START };
	settled = { ...look };
	past = [];
	future = [];
	now = null;
	colour = 1;
	app.dataset.at = "edit";
	body.add("editing");
	choose("light");
	renderer.load(next);
	home();
	measure();
	sync();
	body.remove("busy");
	await wait(420);
	if (ticket === turnOf) {
		colour = 0;
		fade = 260;
		aim();
	}
}
var ask = () => file.click();
$("open").addEventListener("click", ask);
$("choose").addEventListener("click", ask);
file.addEventListener("change", () => {
	const f = file.files?.[0];
	file.value = "";
	if (f) open(f, f.name);
});
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => {
	e.preventDefault();
	const f = e.dataTransfer?.files[0];
	if (f) open(f, f.name);
});
addEventListener("paste", (e) => {
	const f = [...e.clipboardData?.files ?? []].find((x) => x.type.startsWith("image/"));
	if (f) open(f, f.name);
});
undo.addEventListener("click", () => step(past, future));
redo.addEventListener("click", () => step(future, past));
addEventListener("keydown", (e) => {
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && app.dataset.at === "edit") {
		e.preventDefault();
		if (e.shiftKey) step(future, past);
		else step(past, future);
	}
});
var compare = $("compare");
compare.addEventListener("pointerdown", () => show(true));
compare.addEventListener("contextmenu", (e) => e.preventDefault());
for (const t of [
	"pointerup",
	"pointercancel",
	"blur"
]) addEventListener(t, () => compare.ariaPressed === "true" && show(false));
compare.addEventListener("keydown", (e) => {
	if (e.key === " " || e.key === "Enter") show(true);
});
compare.addEventListener("keyup", () => show(false));
async function saveOnDesktop(photo, name) {
	const headers = {
		"X-Mono-Token": document.querySelector("meta[name=token]").content,
		"X-Mono-Name": encodeURIComponent(name)
	};
	const status = await fetch("/save", {
		method: "POST",
		headers,
		body: photo
	}).then(async (r) => (await r.json()).status).catch(() => "error");
	if (status === "saved") tell("saved");
	if (status === "error") tell("this photo couldn't be saved");
}
save.addEventListener("click", () => {
	if (!photo) return;
	save.disabled = true;
	const name = saveName(photo.name);
	renderer.draw({
		...goal,
		colour: 0
	}, look.turn, WHOLE, Math.max(1, Math.round(frame.w)), Math.max(1, Math.round(frame.h)));
	canvas.toBlob(async (blob) => {
		save.disabled = false;
		if (!blob) return tell("this photo couldn't be saved");
		return saveOnDesktop(blob, name);
	}, "image/jpeg", .95);
	paint();
});
function measure() {
	room = [Math.max(1, stage.clientWidth), Math.max(1, stage.clientHeight)];
	dense = Math.min(devicePixelRatio || 1, 2);
	if (photo) {
		aim();
		paint();
	}
}
async function begin() {
	const played = wait(calm.matches ? 300 : 2e3);
	choose("light");
	try {
		renderer = new Renderer(canvas);
	} catch {
		await played;
		document.querySelector("#splash p").textContent = "mono can't use this computer's graphics";
		return;
	}
	canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
	canvas.addEventListener("webglcontextrestored", async () => {
		renderer.start();
		if (!photo) return;
		photo.full = (await decode(photo.blob, photo.name, renderer.maxEdge)).full;
		renderer.load(photo);
		aim();
		paint();
	});
	new ResizeObserver(measure).observe(stage);
	await Promise.all([played, document.fonts.ready]);
	document.body.classList.add("ready");
}
begin();

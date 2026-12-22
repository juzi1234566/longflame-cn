import{i as e,r as t,t as n}from"./hooks.module.DYiUj8nj.js";import{t as r}from"./jsxRuntime.module.BSRj_Pgi.js";function i(){if(typeof window>`u`)return`t3`;let e=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,t=navigator.connection;if(e||t?.saveData)return`t3`;let n=navigator.hardwareConcurrency||2;if(window.matchMedia(`(pointer: coarse)`).matches||n<6)return`t2`;try{if(document.createElement(`canvas`).getContext(`webgl2`))return`t1`}catch{}return`t2`}var a=`#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`,o=`#version 300 es
precision mediump float;
in vec2 v_uv;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_res;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p *= 1.92;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = u_time * 0.10;

  float n1 = fbm(p * 1.35 + vec2(t, -t * 0.55));
  float n2 = fbm(p * 2.1 - vec2(t * 0.45, t * 0.7) + n1 * 0.65);

  vec3 lacquer = vec3(0.043, 0.039, 0.035);     // #0B0A09 玄漆
  vec3 ember   = vec3(0.490, 0.255, 0.105);     // 2700K 窑火琥珀
  vec3 celadon = vec3(0.140, 0.295, 0.340);     // 钧瓷天青
  vec3 plum    = vec3(0.285, 0.115, 0.145);     // 窑变暗绛

  vec2 mShift = (u_mouse - 0.5) * 0.16;
  float glowA = smoothstep(1.15, 0.0, length(p - vec2(-0.34, 0.18) - mShift));
  float glowB = smoothstep(1.15, 0.0, length(p - vec2(0.45, -0.18) + mShift * 0.6));
  float glowC = smoothstep(1.05, 0.0, length(p - vec2(0.06, -0.42)));

  vec3 col = lacquer;
  col += ember   * glowA * (0.34 + 0.36 * n2);
  col += celadon * glowB * (0.28 + 0.30 * n1);
  col += plum    * glowC * (0.18 + 0.22 * n2);

  // 顶部与边缘暗角保护文字高对比度
  float vig = smoothstep(1.6, 0.18, length(p * vec2(0.8, 1.0)));
  float topEdge = smoothstep(1.0, 0.42, uv.y) * 0.22 + 0.78;
  col = mix(lacquer, col, vig * topEdge);

  fragColor = vec4(col, 1.0);
}`;function s(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null}function c({className:c=``}){let l=n(null),[u,d]=t(`t3`);return e(()=>{let e=i();if(d(e),e!==`t1`)return;let t=l.current;if(!t)return;let n=t.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`low-power`});if(!n){d(`t2`);return}let r=s(n,n.VERTEX_SHADER,a),c=s(n,n.FRAGMENT_SHADER,o);if(!r||!c){d(`t2`);return}let u=n.createProgram();if(!u)return;if(n.attachShader(u,r),n.attachShader(u,c),n.linkProgram(u),!n.getProgramParameter(u,n.LINK_STATUS)){d(`t2`);return}let f=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,f),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),n.STATIC_DRAW);let p=n.getAttribLocation(u,`a_pos`),m=n.getUniformLocation(u,`u_time`),h=n.getUniformLocation(u,`u_mouse`),g=n.getUniformLocation(u,`u_res`);n.useProgram(u),n.enableVertexAttribArray(p),n.vertexAttribPointer(p,2,n.FLOAT,!1,0,0);let _=window.matchMedia(`(max-width: 767px)`).matches,v=Math.min(window.devicePixelRatio||1,_?1.5:2),y=()=>{let e=t.getBoundingClientRect(),r=Math.max(1,Math.round(e.width*v*.6)),i=Math.max(1,Math.round(e.height*v*.6));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i,n.viewport(0,0,r,i))};y();let b=.5,x=.5,S=.5,C=.5,w=e=>{S=e.clientX/Math.max(1,window.innerWidth),C=1-e.clientY/Math.max(1,window.innerHeight)};window.addEventListener(`pointermove`,w,{passive:!0}),window.addEventListener(`resize`,y,{passive:!0});let T=0,E=!0,D=!document.hidden,O=performance.now(),k=e=>{!E||!D?T=0:(b+=(S-b)*.04,x+=(C-x)*.04,n.uniform1f(m,(e-O)*.001),n.uniform2f(h,b,x),n.uniform2f(g,t.width,t.height),n.drawArrays(n.TRIANGLE_STRIP,0,4),T=requestAnimationFrame(k))},A=()=>{!T&&E&&D&&(T=requestAnimationFrame(k))},j=new IntersectionObserver(e=>{(E=!!e[0]?.isIntersecting)?A():T&&=(cancelAnimationFrame(T),0)},{threshold:.01});j.observe(t);let M=()=>{(D=!document.hidden)?A():T&&=(cancelAnimationFrame(T),0)};document.addEventListener(`visibilitychange`,M);let N=e=>{e.preventDefault(),T&&cancelAnimationFrame(T),d(`t2`)};return t.addEventListener(`webglcontextlost`,N),A(),()=>{T&&cancelAnimationFrame(T),j.disconnect(),document.removeEventListener(`visibilitychange`,M),window.removeEventListener(`pointermove`,w),window.removeEventListener(`resize`,y),t.removeEventListener(`webglcontextlost`,N),n.deleteBuffer(f),n.deleteShader(r),n.deleteShader(c),n.deleteProgram(u)}},[]),r(`div`,{class:`hero-shader hero-shader--${u} ${c}`,"aria-hidden":`true`,children:[u===`t1`&&r(`canvas`,{ref:l,class:`hero-shader__canvas`}),r(`div`,{class:`hero-shader__glow hero-shader__glow--amber`}),r(`div`,{class:`hero-shader__glow hero-shader__glow--celadon`}),r(`div`,{class:`hero-shader__vignette`})]})}export{c as default};
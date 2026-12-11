// Audited first-party runtime. Generated scripts are never trusted by the lab preview.
// No network, storage, navigation, dynamic code, HTML interpolation or parent-frame access.
export const SITE_MOTION_CSS=`
[data-nav] a[aria-current="location"]{text-decoration-thickness:2px;text-underline-offset:.3em}
[data-progress]{transform-origin:left center;pointer-events:none}
@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
 [data-hover="image"]{overflow:hidden}
 [data-hover="image"] img:not([data-scroll]){transition:transform 350ms cubic-bezier(.22,1,.36,1)}
 [data-hover="image"]:hover img:not([data-scroll]){transform:scale(1.04)}
}
@media(prefers-reduced-motion:reduce){html:root{scroll-behavior:auto!important}*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}[data-scroll],[data-reveal],[data-progress]{transform:none!important;opacity:1!important}}
`;
export const SITE_MOTION_SCRIPT=`(()=>{"use strict";
const q=(s,r=document)=>Array.from(r.querySelectorAll(s)),reduce=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width: 768px)'),active=new Set(),seen=new WeakSet();
let observer=null,frame=0,enabled=false;
const cancel=()=>{active.forEach(a=>a.cancel());active.clear();};
const scrollImages=q('img[data-scroll="zoom"],img[data-scroll="pan"]').slice(0,8),scenes=q('[data-scene]').slice(0,8),headers=q('[data-header]');
const render=()=>{frame=0;headers.forEach(h=>h.dataset.scrolled=scrollY>24?'true':'false');if(!enabled||document.hidden)return;
 const updates=scrollImages.map(img=>{const r=(img.parentElement||img).getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));return {img,r,p};});
 const bars=scenes.map(s=>{const r=s.getBoundingClientRect();return {items:q('[data-progress]',s),p:Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)))};});
 updates.forEach(({img,r,p})=>{if(r.bottom<0||r.top>innerHeight)return;img.style.transform=img.dataset.scroll==='pan'&&wide.matches?'scale(1.07) translateY('+((p-.5)*4).toFixed(3)+'%)':'scale('+(1+p*.055).toFixed(4)+')';});
 bars.forEach(({items,p})=>items.forEach(b=>b.style.transform='scaleX('+p.toFixed(4)+')'));
};
const schedule=()=>{if(!frame)frame=requestAnimationFrame(render);};
const reset=()=>{cancel();observer?.disconnect();observer=null;scrollImages.forEach(i=>i.style.removeProperty('transform'));q('[data-progress]').forEach(i=>i.style.removeProperty('transform'));};
const setup=()=>{reset();enabled=!reduce.matches;if(enabled&&'IntersectionObserver' in window){
 const targets=q('[data-reveal]').filter(el=>{if(el.matches('h1')||el.querySelector('h1')||el.closest('header'))return false;if(el.getBoundingClientRect().top<innerHeight){seen.add(el);return false;}return true;}).slice(0,40);
 observer=new IntersectionObserver(entries=>entries.forEach(entry=>{const el=entry.target;if(!entry.isIntersecting||seen.has(el))return;seen.add(el);observer.unobserve(el);if(!enabled||!el.animate||el.matches(':focus-within'))return;
 const mode=el.getAttribute('data-reveal'),from=mode==='slide'?'translateX(-16px)':mode==='soft'?'translateY(8px)':'translateY(20px)';
 const a=el.animate([{transform:from,opacity:.82},{transform:'none',opacity:1}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)',fill:'none'});active.add(a);a.finished.then(()=>active.delete(a),()=>active.delete(a));
 }),{threshold:.12});targets.forEach(el=>observer.observe(el));}schedule();};
const links=q('[data-nav] a[href]'),anchors=links.map(a=>{try{const h=new URL(a.getAttribute('href'),location.href).hash;return {a,target:h?document.getElementById(decodeURIComponent(h.slice(1))):null};}catch{return {a,target:null};}}).filter(x=>x.target);
if('IntersectionObserver' in window){const visible=new Map();const nav=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting)visible.set(e.target,e.boundingClientRect.top);else visible.delete(e.target);});const winner=Array.from(visible.keys()).sort((a,b)=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top))[0];anchors.forEach(({a,target})=>{if(target===winner)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});},{rootMargin:'-10% 0px -45% 0px',threshold:0});new Set(anchors.map(x=>x.target)).forEach(t=>nav.observe(t));}
q('details').filter(d=>d.closest('header')).forEach(d=>{d.addEventListener('keydown',e=>{if(e.key==='Escape'){d.open=false;d.querySelector('summary')?.focus();}});q('a[href]',d).forEach(a=>a.addEventListener('click',()=>{d.open=false;}));});
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});reduce.addEventListener('change',setup);wide.addEventListener('change',schedule);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();if(frame)cancelAnimationFrame(frame);frame=0;}else schedule();});setup();
})();`;
export function siteMotionMarkup(nonce?:string){return `<style data-site-motion="5">${SITE_MOTION_CSS}</style><script data-site-motion="5"${nonce?` nonce="${nonce}"`:""}>${SITE_MOTION_SCRIPT}</script>`;}

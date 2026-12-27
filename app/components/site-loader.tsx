import type { CSSProperties } from 'react';
import bookAvif from '@/app/assets/loader/book.avif';
import bookMoving from '@/app/assets/loader/book-moving.webp';
import bookAtRest from '@/app/assets/loader/book-at-rest.webp';
import bookStill from '@/app/assets/loader/book-still.webp';

// The load screen (SITE LOADER in globals.css): a recording of the open book, its title written in
// and its leaves riffling over, shown while the page's images, fonts and styles load.
// SITE_LOADER_SCRIPT runs in <head> before the first paint. It shows the screen by setting
// <html data-loader="on">, and once the window has loaded and its fonts are ready (4s at most) sets
// "out", which fades the screen away, then "gone". On a reader's first visit it also waits for the
// book to play through once, so that a quick load shows the whole loop rather than a flash: it marks
// <html data-loader-first>, adds data-loader-book once the moving copy has arrived, which fades the book
// in at the start of its loop, and holds the screen until the leaves have landed (6.5s at most); only
// then is the visit remembered (localStorage "nb-loader-seen"). Not with reduced motion. It
// doesn't wait for the CMS: sections that fetch their own data show their own loading. Without the
// script there is no load screen at all. Add ?show-loader to an address to keep the screen up until a
// click or a key.
export const SITE_LOADER_SCRIPT = `(function(){var r=document.documentElement;try{
var out=false,set=function(s){r.setAttribute('data-loader',s)},K='nb-loader-seen';
var done=function(){if(out)return;out=true;set('out');setTimeout(function(){set('gone')},500)};
set('on');
if(/[?&]show-loader(?:[=&]|$)/.test(location.search)){addEventListener('click',done);addEventListener('keydown',done);return}
var wait=function(ms){return new Promise(function(y){setTimeout(y,ms)})};
var ready=new Promise(function(y){if(document.readyState==='complete')y();else addEventListener('load',function(){y()})})
.then(function(){return document.fonts&&document.fonts.ready});
var first=false;try{first=!localStorage.getItem(K)&&!matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
if(first)r.setAttribute('data-loader-first','');
var loop=first&&new Promise(function(y){var shown=0,got=0,arrive=function(at){if(got)return;got=at;r.setAttribute('data-loader-book','');go()};
var go=function(){if(shown&&got)setTimeout(function(){try{localStorage.setItem(K,'1')}catch(e){}y()},Math.max(shown,got)+2550-performance.now())};
addEventListener('animationstart',function(e){if(!shown&&e.animationName==='site-loader-in'){shown=performance.now();go()}});
try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){var n=e.name.split('/').pop();
if(n.indexOf('book.')===0||n.indexOf('book-moving.')===0)arrive(e.responseEnd||performance.now())})}).observe({type:'resource',buffered:true})}catch(e){arrive(1)}
setTimeout(function(){arrive(performance.now())},3000);setTimeout(function(){if(!shown)y()},3500)});
Promise.all([Promise.race([ready,wait(4000)]),loop&&Promise.race([loop,wait(6500)])]).then(done,done)
}catch(e){r.setAttribute('data-loader','gone')}})();`;

// The recording's copies (each browser downloads only those the styles pick for it): the AVIF; for
// Safari, the moving parts as a WebP over a still of the book at rest; and a still of the written title
const BOOK = {
  '--loader-avif': `url(${bookAvif.src})`,
  '--loader-moving': `url(${bookMoving.src})`,
  '--loader-at-rest': `url(${bookAtRest.src})`,
  '--loader-still': `url(${bookStill.src})`,
} as CSSProperties;

export default function SiteLoader() {
  return (
    <div className="site-loader" aria-hidden="true">
      <div className="site-loader__book" style={BOOK} />
    </div>
  );
}

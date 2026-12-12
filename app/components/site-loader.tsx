import type { CSSProperties } from 'react';
import bookAvif from '@/app/assets/loader/book.avif';
import bookMoving from '@/app/assets/loader/book-moving.webp';
import bookAtRest from '@/app/assets/loader/book-at-rest.webp';
import bookStill from '@/app/assets/loader/book-still.webp';

// The load screen (SITE LOADER in globals.css): a recording of the open book, its title written in
// and its leaves riffling over, shown while the page's images, fonts and styles load.
// SITE_LOADER_SCRIPT runs in <head> before the first paint. It shows the screen by setting
// <html data-loader="on">, and once the window has loaded and its fonts are ready (4s at most) sets
// "out", which fades the screen away, then "gone". It doesn't wait for the CMS: sections that fetch
// their own data show their own loading. Without the script there is no load screen at all. Add
// ?show-loader to an address to keep the screen up until a click or a key.
export const SITE_LOADER_SCRIPT = `(function(){var r=document.documentElement;try{
var out=false,set=function(s){r.setAttribute('data-loader',s)};
var done=function(){if(out)return;out=true;set('out');setTimeout(function(){set('gone')},500)};
set('on');
if(/[?&]show-loader(?:[=&]|$)/.test(location.search)){addEventListener('click',done);addEventListener('keydown',done);return}
new Promise(function(y){if(document.readyState==='complete')y();else addEventListener('load',function(){y()})})
.then(function(){return document.fonts&&document.fonts.ready}).then(done,done);
setTimeout(done,4000)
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

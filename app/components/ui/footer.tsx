'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { StarLattice } from '../ornaments'
import Flourish from '../flourish'

const Footer = () => {
  // Filled in by the browser. Pages are built ahead of time, so a year worked out while rendering would
  // be the build's, and from New Year it would not match the browser's (a hydration error that makes
  // React render the whole page again)
  const [currentYear, setCurrentYear] = useState<number | null>(null)
  useEffect(() => {
    setCurrentYear(new Date().getFullYear())
  }, [])

  const collections = [
    { name: 'Orations', href: '/orations' },
    { name: 'Letters', href: '/letters' },
    { name: 'Sayings', href: '/sayings' },
    { name: 'Manuscripts', href: '/manuscripts' },
  ]

  const resources = [
    { name: 'Introduction', href: '/radis' },
    { name: 'Indexes', href: '/indexes' },
    { name: 'Conclusion', href: '/conclusions' },
    { name: 'About', href: '/about-nahj-al-balaghah' },
  ]

  return (
    <footer className="footer flourish-host">
      {/* The faint line-work of f. 8v, near the start of the Qurʾān Ibn al-Bawwāb copied */}
      <Flourish right="f8v" inks={['line']} className="flourish--on-dark" />

      {/* Top accent line */}
      <div className="footer__accent-line" />

      {/* A band of eight-pointed stars along the top, like a manuscript's border */}
      <div className="footer__band" aria-hidden="true">
        <StarLattice tile={28} />
      </div>

      {/* Subtle frame corners */}
      <div className="footer__corner footer__corner--tl" />
      <div className="footer__corner footer__corner--tr" />

      {/* Main Footer Content - min padding to stay inside corners */}
      <div className="footer__container">
        <div className="footer__grid">
          {/* Brand Column - Now clickable */}
          <div>
            <Link href="/" className="group footer__brand-link">
              {/* Calligraphy logo (public/calligraphy/web), drawn in our theme colour via CSS mask */}
              <span className="calligraphy-mark calligraphy-mark--logo footer__logo-mark" role="img" aria-label="نهج البلاغة" />
              <div>
                <h2 className="footer__brand-title">
                  Nahj al-Balaghah
                </h2>
                <p className="footer__brand-subtitle">
                  The Way of Eloquence
                </p>
              </div>
            </Link>
            <p className="footer__description">
              A comprehensive digital archive preserving and presenting the sermons,
              letters, and sayings of Imam Ali ibn Abi Talib, compiled by Sharif al-Radi.
            </p>

            {/* Decorative line */}
            <div className="footer__est-line">
              <div className="footer__est-dash" />
              <span className="footer__est-text">Completed 400 AH · 1010 CE</span>
            </div>
          </div>

          {/* Navigation Columns */}
          <div>
            <div className="footer__nav-grid">
              {/* Collections */}
              <div>
                <h3 className="footer__nav-heading">
                  Text & Translation
                </h3>
                <ul className="footer__nav-list">
                  {collections.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className="group footer__nav-link"
                      >
                        <span className="footer__nav-link-text">{item.name}</span>
                        <ArrowUpRight className="w-3 h-3 footer__nav-link-icon" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Resources */}
              <div>
                <h3 className="footer__nav-heading">
                  Resources
                </h3>
                <ul className="footer__nav-list">
                  {resources.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className="group footer__nav-link"
                      >
                        <span className="footer__nav-link-text">{item.name}</span>
                        <ArrowUpRight className="w-3 h-3 footer__nav-link-icon" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer__bottom">
          {/* Accent on divider */}
          <div className="footer__bottom-accent" />

          <div className="footer__bottom-inner">
            <p className="footer__copyright">
              © {currentYear} Nahj al-Balaghah Digital Archive
            </p>
            <div className="footer__bottom-links">
              <Link href="/contact" className="footer__bottom-link">
                Contact
              </Link>
              <Link href="/privacy" className="footer__bottom-link">
                Privacy
              </Link>
            </div>
          </div>

          {/* Where the illuminations on these pages come from. The photographs of the pages are in the
              public domain. */}
          <p className="footer__credit">
            Ornament adapted from the Qurʾān that <span className="whitespace-nowrap">Ibn al-Bawwāb</span> copied
            in Baghdad in <span className="whitespace-nowrap">1000–01</span>&nbsp;· <span className="whitespace-nowrap">Chester Beatty</span>,
            Dublin, <span className="whitespace-nowrap">Is 1431</span>
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer

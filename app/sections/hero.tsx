"use client";
import React, { useState, useEffect, useRef, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { postsApi } from '@/api'
// Full title-page calligraphy (public/calligraphy/web/title.png)
import TitleCalligraphy from '@/public/calligraphy/web/title.png'
import pictureAvif from '@/app/assets/images/hero-bg.avif'
import pictureJpg from '@/app/assets/images/hero-bg.jpg'
import EditionPicker from '@/app/components/edition-picker'
import { StarMedallion } from '@/app/components/ornaments'
import { editionInfo } from '@/app/utils/editions'
import { useHomeEdition } from './home-edition'
import Goldwork from '@/app/components/goldwork'

// The picture behind the title, in two formats; the styles say which is used where
const PICTURE = { '--hero-avif': `url(${pictureAvif.src})`, '--hero-jpg': `url(${pictureJpg.src})` } as CSSProperties

type Counts = { orations: number; letters: number; sayings: number }

const HeroSection = () => {
  const [isVisible, setIsVisible] = useState(false)
  const { edition, setEdition, editions, changes, editionsFailed } = useHomeEdition()
  // Each edition's counts, fetched when it is first chosen ('error' when the CMS didn't answer)
  const [countsByEdition, setCountsByEdition] = useState<Record<string, Counts | 'error'>>({})

  useEffect(() => {
    setIsVisible(true)
  }, [])

  // The chosen edition's counts first, then every other edition's, so switching shows them at once
  const requestedRef = useRef(new Set<string>())
  useEffect(() => {
    for (const title of [edition, ...editions]) {
      if (requestedRef.current.has(title)) continue
      requestedRef.current.add(title)
      Promise.all([
        postsApi.countTexts('Oration', title),
        postsApi.countTexts('Letter', title),
        postsApi.countTexts('Saying', title)
      ])
        .then(([orations, letters, sayings]) => {
          setCountsByEdition(prev => ({ ...prev, [title]: { orations, letters, sayings } }))
        })
        .catch(error => {
          console.error('Error fetching counts:', error)
          // Asked again the next time this edition is chosen
          requestedRef.current.delete(title)
          setCountsByEdition(prev => ({ ...prev, [title]: 'error' }))
        })
    }
  }, [edition, editions])

  const counts = countsByEdition[edition]
  const editionName = editionInfo(edition).name
  const editionQuery = `?edition=${encodeURIComponent(edition)}`

  const contentTypes = [
    {
      arabic: "الخطب",
      calligraphy: "orations",
      label: "Orations",
      count: counts && counts !== 'error' ? counts.orations : null,
      href: `/orations${editionQuery}`,
      description: "Sermons & discourses"
    },
    {
      arabic: "الكتب",
      calligraphy: "letters",
      label: "Letters",
      count: counts && counts !== 'error' ? counts.letters : null,
      href: `/letters${editionQuery}`,
      description: "Epistles & correspondence"
    },
    {
      arabic: "الحِكَم",
      calligraphy: "sayings",
      label: "Sayings",
      count: counts && counts !== 'error' ? counts.sayings : null,
      href: `/sayings${editionQuery}`,
      description: "Wisdom & aphorisms"
    }
  ]

  return (
    <>
      <section className="hero-section">
        {/* Background */}
        <div className="hero-background" />

        {/* Decorative page frame - like manuscript edges */}
        <div className="hero-page-frame">
          <div className="hero-page-frame__corner hero-page-frame__corner--tl" />
          <div className="hero-page-frame__corner hero-page-frame__corner--tr" />
          <div className="hero-page-frame__corner hero-page-frame__corner--bl" />
          <div className="hero-page-frame__corner hero-page-frame__corner--br" />
        </div>

        {/* Main Content */}
        <div className="hero-main" style={PICTURE}>
          <div className="hero-backdrop">
            {/* A thin gold frame with a half-palmette growing from each corner (HERO CORNERS in globals.css) */}
            <div className="hero-corners" aria-hidden="true">
              {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                <div key={corner} className={`hero-corners__corner hero-corners__corner--${corner}`}>
                  <span className="hero-corners__palmette" />
                  <span className="hero-corners__palmette hero-corners__palmette--mirror" />
                </div>
              ))}
            </div>
            {/* Arabic Title Image */}
            <div className="hero-title-image-wrapper">
              <Image
                src={TitleCalligraphy}
                alt="نهج البلاغة من كلام أمير المؤمنين علي بن أبي طالب صلوات الله عليه للشريف الرضي محمد بن الحسين بن موسى"
                className="hero-title-image"
                priority
              />
            </div>

            {/* Decorative Ornament */}
            <div className={`hero-ornament-row fade-in-up--slow hero-ornament-delay ${isVisible ? "fade-in--visible" : "fade-in--hidden"}`}
            >
              <div className="hero-ornament-line hero-ornament-line--right" />
              <div className="hero-ornament-diamond" />
              <div className="hero-ornament-line hero-ornament-line--left" />
            </div>

            {/* English Title */}
            <h1 className={`hero-english-title fade-in-up--slow fade-delay-300 ${isVisible ? "fade-in-up--visible" : "fade-in-up--hidden"}`}>
              The Way of Eloquence
            </h1>

            {/* Subtitle */}
            <p className={`hero-subtitle fade-in-up--slow fade-delay-400 ${isVisible ? "fade-in-up--visible" : "fade-in-up--hidden"}`}>
              Selections from the Words of the Commander of the Faithful
            </p>

            {/* Name */}
            <p className={`hero-author-name fade-in-up--slow fade-delay-500 ${isVisible ? "fade-in-up--visible" : "fade-in-up--hidden"}`}>
              ʿAli ibn Abi Talib
            </p>

            {/* Compiler Credit */}
            <div className={`compiled-cred fade-in-up--slow fade-delay-600 ${isVisible ? "fade-in-up--visible" : "fade-in-up--hidden"}`}>
              <p className="hero-compiler-label">
                Compiled by
              </p>
              <p className="hero-compiler-name">
                al-Sharif al-Radi
              </p>
            </div>
          </div>
        </div>

        {/* Edition, cards and Raḍī's introduction and conclusion, on the page backdrop */}
        <div className="hero-lower">

        {/* Content Type Cards */}
        <div className="hero-cards-section hero-content-cards">
          <div className="hero-cards-container">
            {/* Edition used across listing & details pages (saved as a preference) */}
            {!editionsFailed && <EditionPicker
              editions={editions}
              value={edition}
              onChange={setEdition}
              className={`hero-edition-picker fade-in-up--slow fade-delay-700 ${isVisible ? 'fade-in--visible' : 'fade-in--hidden'}`}
            />}
            <div className="hero-cards-grid">
              {contentTypes.map((content, index) => {
                // The edition has none of these yet, so the card isn't a link (its listing would be empty)
                const empty = content.count === 0
                const wrapper = {
                  className: `${empty ? '' : 'group '}block fade-in-up ${isVisible ? 'fade-in-up--visible' : 'fade-in-up-lg--hidden'}`,
                  style: { transitionDelay: `${800 + index * 100}ms` },
                }
                const card = (
                  <div className={`hero-content-card ${empty ? 'hero-content-card--empty' : ''}`}>
                    {/* A brief glow when the reader picks another edition */}
                    {changes > 0 && <span key={changes} className="hero-content-card-flash" aria-hidden="true" />}

                    {/* An eight-pointed star medallion behind the calligraphy */}
                    <StarMedallion className="hero-content-card-medallion" />

                    {/* Arabic */}
                    <span
                      className={`calligraphy-mark calligraphy-mark--${content.calligraphy} hero-content-card-calligraphy`}
                      role="img"
                      aria-label={content.arabic}
                    />

                    {/* English */}
                    <h2 className="hero-content-card-title">
                      {content.label}
                    </h2>
                    <p className="hero-content-card-desc">
                      {content.description}
                    </p>

                    {/* How many the chosen edition has */}
                    <p key={`${edition}-${changes}`} className={`hero-content-card-count ${changes > 0 ? 'hero-content-card-count--changed' : ''}`}>
                      {counts === 'error' ? (
                        <span className="hero-content-card-count__label">In the {editionName} edition</span>
                      ) : content.count === null ? (
                        <span className="hero-content-card-count__label">Counting…</span>
                      ) : content.count > 0 ? (
                        <>
                          <span className="hero-content-card-count__num">{content.count.toLocaleString('en-US')}</span>
                          <span className="hero-content-card-count__label">in {editionName}</span>
                        </>
                      ) : (
                        <span className="hero-content-card-count__label">None yet in {editionName}</span>
                      )}
                    </p>

                    {/* Hover indicator line (kept on an empty card for its height, but never shown) */}
                    <div className="hero-hover-indicator" aria-hidden={empty || undefined}>
                      <div className="hero-hover-indicator__line" />
                      <span className="hero-hover-indicator__text">
                        Explore
                      </span>
                    </div>

                    {/* Corner accents - appear on hover */}
                    <div className="corner-accent-hover corner-accent-hover--top-left" />
                    <div className="corner-accent-hover corner-accent-hover--bottom-right" />
                  </div>
                )
                return empty ? (
                  <div key={content.label} {...wrapper}>{card}</div>
                ) : (
                  <Link key={content.label} href={content.href} {...wrapper}>{card}</Link>
                )
              })}
            </div>
          </div>
        </div>

        {/* Radi's Introduction & Conclusion */}
        <div className="hero-radi-section">
          {/* "His tree is the best tree, its branches straight and tall, its fruits hanging low" (Oration 159) */}
          <Goldwork className="goldwork--bough" />
          {/* Decorative top line */}
          <div className="hero-radi-divider" />

          <div className="hero-radi-container">
            <div className="hero-radi-grid">
              {/* Left link - right aligned */}
              <Link href="/radis" className="group hero-radi-link-left">
                <span className="hero-radi-link">
                  ← Radi's Introduction
                </span>
              </Link>

              {/* Center ornament */}
              <div className="hero-radi-ornament-row">
                <div className="hero-ornament-line hero-ornament-line--right" />
                <div className="hero-ornament-diamond" />
                <div className="hero-ornament-line hero-ornament-line--left" />
              </div>

              {/* Right link - left aligned */}
              <Link href="/conclusions" className="group text-left">
                <span className="hero-radi-link">
                  Radi's Conclusion →
                </span>
              </Link>
            </div>
          </div>

          {/* Scroll Indicator */}
          <div className="hero-radi-container hero-radi-scroll-wrapper">
            <div className={`hero-radi-grid fade-in-up--slow fade-delay-1000 ${isVisible ? 'fade-in--visible' : 'fade-in--hidden'}`}>
              <div />
              <ChevronDown className="hero-scroll-indicator animate-bounce" />
              <div />
            </div>
          </div>
        </div>
        </div>
      </section>
    </>
  )
}

export default HeroSection

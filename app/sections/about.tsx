'use client'
import React, { useState, useEffect, useRef } from 'react'
import Goldwork from '@/app/components/goldwork'

const AboutSection = () => {
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      // Measured by the window: with the largest text on a small phone, a fifth of the section never fits in it
      { rootMargin: '0px 0px -15% 0px' }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className="section-parchment about-section">
      {/* The gate: "I am the city of knowledge and Ali is its gate" (hadith) */}
      <Goldwork className="goldwork--gate" />

      <div className="section-container section-container--relative">
        <div className="about-content-grid">
          {/* Left Column - Content */}
          <div>
            <div
              className={`fade-in-up ${isVisible ? 'fade-in-up--visible' : 'fade-in-up--hidden'}`}
            >
              <span className="section-label">
                About the Text
              </span>
              <span className="section-label-ar" lang="ar" dir="rtl">عن الكتاب</span>
            </div>

            <h2
              className={`section-title mb-8 fade-in-up fade-delay-100 ${isVisible ? 'fade-in-up--visible' : 'fade-in-up--hidden'}`}
            >
              A Treasury of<br />
              <span className="italic">Islamic Wisdom</span>
            </h2>

            <div
              className={`section-accent-bar mb-8 fade-in-up fade-delay-200 ${isVisible ? 'fade-in--visible' : 'fade-in--hidden'}`}
            />

            <div
              className={`about-body-text fade-in-up fade-delay-300 ${isVisible ? 'fade-in-up--visible' : 'fade-in-up--hidden'}`}
            >
              <p>
                <span className="about-lead-text">Nahj al-Balaghah</span>,
                meaning “Way of Eloquence,” is a collection of sermons, letters, and sayings attributed
                to Imam Ali ibn Abi Talib, compiled by Sharif al-Radi, who completed it in 1010 CE (400 AH).
              </p>
              <p className="about-secondary-text">
                This masterwork addresses themes of governance, justice, spirituality, and ethics
                with profound eloquence. Its Arabic prose is considered second only to the Quran
                in linguistic beauty and depth, transcending sectarian and cultural boundaries
                to inspire readers across the centuries.
              </p>
            </div>
          </div>

          {/* Right Column - A saying, beside the gate */}
          <figure
            className={`about-quote fade-in-up--slow fade-delay-400 ${isVisible ? 'fade-in-right--visible' : 'fade-in-right--hidden'}`}
          >
            <blockquote>
              <p className="about-quote-arabic-text" lang="ar" dir="rtl">
                قِيمَةُ كُلِّ ٱمْرِئٍ مَا يُحْسِنُ
              </p>
              <p className="about-quote-text">
                “The measure of a man is the good he does.”
              </p>
            </blockquote>

            {/* Attribution */}
            <figcaption className="about-quote-attribution">
              <p className="about-attribution-name">
                Imam Ali ibn Abi Talib
              </p>
              <p className="about-attribution-source">
                Nahj al-Balaghah, Saying 72
              </p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default AboutSection

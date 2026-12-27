'use client'
import React, { useState, useEffect, useRef } from 'react'
import { orationsApi, lettersApi, sayingsApi } from '@/api'

const AboutSection = () => {
  const [isVisible, setIsVisible] = useState(false)
  const [counts, setCounts] = useState({ orations: 241, letters: 79, sayings: 489 })
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [orationsRes, lettersRes, sayingsRes] = await Promise.all([
          orationsApi.getOrations(1, 1),
          lettersApi.getLetters(1, 1),
          sayingsApi.getSayings(1, 1)
        ])
        setCounts({
          orations: orationsRes.meta.pagination.total,
          letters: lettersRes.meta.pagination.total,
          sayings: sayingsRes.meta.pagination.total
        })
      } catch (error) {
        console.error('Error fetching counts:', error)
      }
    }
    fetchCounts()
  }, [])

  return (
    <section ref={sectionRef} className="section-parchment about-section">
      {/* The gate: "I am the city of knowledge and Ali is its gate" (hadith) */}
      <span className="goldwork goldwork--gate" aria-hidden="true" />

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
                meaning "Way of Eloquence," is a collection of sermons, letters, and sayings attributed
                to Imam Ali ibn Abi Talib, compiled by Sharif al-Radi in the 10th century CE.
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
                قِيمَةُ كُلِّ امْرِئٍ مَا يُحْسِنُهُ
              </p>
              <p className="about-quote-text">
                "The worth of a man lies in what he does well."
              </p>
            </blockquote>

            {/* Attribution */}
            <figcaption className="about-quote-attribution">
              <p className="about-attribution-name">
                Imam Ali ibn Abi Talib
              </p>
              <p className="about-attribution-source">
                Nahj al-Balaghah, Saying 81
              </p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default AboutSection

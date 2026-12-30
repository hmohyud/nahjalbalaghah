import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/contact';
import Goldwork from '@/app/components/goldwork';

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for the Nahj al-Balaghah digital archive.",
};

export default function PrivacyPage() {
  return (
    <div className="privacy-page goldwork-host">
      {/* "You protect your own secret best" (Letter 31) */}
      <Goldwork className="goldwork--shanashil" />
      <div className="privacy-page__container">
        {/* Header */}
        <div className="privacy-page__header">
          <h1 className="privacy-page__title">
            Privacy Policy
          </h1>
          <div className="privacy-page__divider">
            <div className="privacy-page__divider-line--left" />
            <div className="privacy-page__divider-diamond" />
            <div className="privacy-page__divider-line--right" />
          </div>
        </div>

        {/* Content */}
        <div className="privacy-page__card">
          {/* Corner accents */}
          <div className="privacy-page__corner-accent--top-left" />
          <div className="privacy-page__corner-accent--bottom-right" />

          <div className="privacy-page__body">
            <p className="privacy-page__date">
              Last updated: December 2026
            </p>

            <h2 className="privacy-page__section-heading">Information We Collect</h2>
            <p className="privacy-page__paragraph">
              The Nahj al-Balaghah Digital Archive is committed to protecting your privacy. This website is designed primarily as an educational and scholarly resource, and we collect minimal personal information.
            </p>
            <p className="privacy-page__paragraph">
              We may collect anonymous usage data to improve the website experience, including pages visited and time spent on the site. This data is collected through standard web analytics and does not personally identify you.
            </p>

            <h2 className="privacy-page__section-heading">Use of Information</h2>
            <p className="privacy-page__paragraph">
              Any information collected is used solely to improve the functionality and content of this digital archive. We do not sell, trade, or otherwise transfer your information to outside parties, apart from Google Firebase, which keeps readers&apos; accounts and notes for us, and Web3Forms, which delivers the messages sent from the contact page, both as described below.
            </p>

            <h2 className="privacy-page__section-heading">Accounts and Notes</h2>
            <p className="privacy-page__paragraph">
              You can read everything on this website without an account. If you choose to create one, we keep your name, your email address and, if you sign in with Google, a link to your Google profile picture, along with the notes you write, the texts they are on and when you wrote them. Firebase also records when you created the account and when you last signed in.
            </p>
            <p className="privacy-page__paragraph">
              Accounts and notes are held by Google Firebase (Firebase Authentication and Cloud Firestore). Your notes are not shared with other readers: the site lets each account read only its own notes. As with any website that stores data, the people who run this website can reach the database.
            </p>
            <p className="privacy-page__paragraph">
              The sign-in code, provided by Google, loads only when you open sign-in or your notes, and on later visits while you stay signed in on this device. Google&apos;s own sign-in scripts load when you sign in with Google; on phones and in Safari they load as soon as you open sign-in or your notes, so that Google&apos;s sign-in window can open straight away. To keep you signed in, your browser stores a sign-in token on your device until you sign out.
            </p>
            <p className="privacy-page__paragraph">
              While you’re signed in, your browser also keeps a copy of your notes in its storage on your device, so that they work offline. It is deleted when you sign out, or when the site finds that Firebase has ended your session (for example, because your password was changed on another device). The exception is notes written on the device that haven’t reached Firebase yet, such as ones written offline, whether by you or by anyone else who signed in there: the copy stays on the device until they have. They’re saved the next time their account signs in there, and once nothing is left waiting, the next sign-out deletes the copy.
            </p>
            <p className="privacy-page__paragraph">
              To delete your account and all of your notes, sign in and open <Link href="/notes" className="privacy-page__link">My notes</Link>; the option is at the end of that page.
            </p>

            <h2 className="privacy-page__section-heading">Messages from the Contact Page</h2>
            <p className="privacy-page__paragraph">
              A message you send from the <Link href="/contact" className="privacy-page__link">contact page</Link> reaches us at {CONTACT_EMAIL} through Web3Forms, a service that emails it to us. It carries what you write in the form: your name, your email address, so that we can reply, and your message. Web3Forms checks each message for spam, which can mean passing your email address and your IP address to spam-checking services, and keeps a copy for a time, as its <a href="https://web3forms.com/privacy" className="privacy-page__link" target="_blank" rel="noopener noreferrer">privacy policy</a> describes.
            </p>

            <h2 className="privacy-page__section-heading">Cookies</h2>
            <p className="privacy-page__paragraph">
              This website may use cookies to enhance your browsing experience. You can choose to disable cookies through your browser settings, though this may affect some functionality.
            </p>

            <p className="privacy-page__paragraph">
              If you change the display settings (text size, colour-blind friendly colours, high contrast or whether the drawings move), your choice is kept on your device in a cookie and in your browser’s storage, so the site looks the same on your next visit. It holds only those settings, and only this website reads it. Reset, in the display settings, returns them to the defaults.
            </p>

            <p className="privacy-page__paragraph">
              On your first visit the site plays its opening animation through once before showing the page, then notes in your browser’s storage that you have seen it, so later visits aren’t held up. The note holds nothing else, and only this website reads it.
            </p>

            <h2 className="privacy-page__section-heading">Third-Party Links</h2>
            <p className="privacy-page__paragraph">
              This website may contain links to external sites. We are not responsible for the privacy practices or content of these external sites.
            </p>

            <h2 className="privacy-page__section-heading">Contact</h2>
            <p className="privacy-page__paragraph">
              If you have any questions about this privacy policy, please write to us at <a href={`mailto:${CONTACT_EMAIL}`} className="privacy-page__link">{CONTACT_EMAIL}</a> or through the <Link href="/contact" className="privacy-page__link">contact page</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

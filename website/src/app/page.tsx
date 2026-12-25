import type { Metadata } from "next";
import Link from "next/link";
import { Demo } from "@/components/Demo";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallButtons } from "@/components/InstallButtons";
import { GITHUB, ISSUES, SITE } from "@/lib/links";
import { VERSION } from "@/lib/version";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const settings = [
  ["Typing speed", "20 to 150 wpm", "60 wpm", "It drifts around this number and slows down for punctuation and new lines."],
  ["Typos", "0 to 25%", "3%", "It hits a key next to the right one, then backspaces and fixes it."],
  ["False starts", "0 to 20%", "3%", "It types the wrong word, stops, deletes it and carries on."],
  ["Breaks", "every 15 to 180 s", "every 55 s", "It rests for a few seconds, but only between words."]
];

const faq = [
  {
    q: "Does it write for me?",
    a: "No. Clankwriter only types the text you give it. There is no AI in the extension."
  },
  {
    q: "Is it free?",
    a: "Yes, for any noncommercial use, and the source code is public. Commercial use needs a separate license."
  },
  {
    q: "Can I use the computer while it types?",
    a: "Leave the cursor in the text box while it works. You can switch to another tab. If the cursor gets lost, Clankwriter stops and tells you instead of typing somewhere else."
  },
  {
    q: "Can I stop halfway?",
    a: "Yes. Open the popup and press Stop. Resume picks up at the same letter, as long as you haven't changed the text."
  },
  {
    q: "What about Firefox?",
    a: "Firefox is paused for now. Chrome and Edge are supported."
  },
  {
    q: "Wasn't this called Dripwriter Origin?",
    a: "Yes, through version 3.3. Version 4 is the same extension with a new name. If you already have it, it updates by itself and keeps your settings. The project is independent and not affiliated with Dripwriter, LLC."
  }
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Clankwriter",
      url: SITE,
      image: `${SITE}/logo-1024.png`,
      applicationCategory: "BrowserApplication",
      operatingSystem: "Chrome, Edge",
      softwareVersion: VERSION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@type": "Person", name: "Alexey Fedorov" },
      sameAs: [GITHUB]
    },
    {
      "@type": "FAQPage",
      mainEntity: faq.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a }
      }))
    }
  ]
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="gold">
        <Header onGold />
        <main id="main" className="hero">
          <div className="hero__copy">
            <h1>
              You paste it. <em>It types it.</em>
            </h1>
            <p>
              Clankwriter is a free browser extension that types your text into Google Docs, Word on the web, Canvas or
              any other text box. It goes one key at a time, changes pace, hits the wrong key and fixes it.
            </p>
            <InstallButtons />
            <p className="hero__note">
              Formerly Dripwriter Origin. The stores may show the old name until they approve the new one.
            </p>
          </div>
          <Demo />
        </main>
      </div>

      <section id="settings" className="band">
        <h2>You decide how human it is</h2>
        <div className="table-wrap">
          <table className="settings">
            <thead>
              <tr>
                <th>Setting</th>
                <th>Range</th>
                <th>Default</th>
                <th>What it does</th>
              </tr>
            </thead>
            <tbody>
              {settings.map(([name, range, standard, does]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td data-label="Range">{range}</td>
                  <td data-label="Default">{standard}</td>
                  <td>{does}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="paper">
        <div>
          <h2>Where it works</h2>
          <ul>
            <li>
              <strong>Google Docs.</strong> It checks that each letter really landed.
            </li>
            <li>
              <strong>Word on the web.</strong> Several paragraphs, stop and resume included.
            </li>
            <li>
              <strong>Canvas and Packback.</strong> Even when the editor is embedded in another page.
            </li>
            <li>
              <strong>Ordinary text boxes</strong> on almost any website.
            </li>
          </ul>
        </div>
        <div>
          <h2>Where it doesn’t</h2>
          <ul>
            <li>
              <strong>Desktop apps,</strong> including desktop Word. It can only reach web pages.
            </li>
            <li>
              <strong>Your browser’s own pages,</strong> like settings and the extension stores. Browsers block that.
            </li>
          </ul>
        </div>
      </section>

      <section id="install" className="band band--split">
        <div>
          <h2>Set it up in a minute</h2>
          <ol>
            <li>Add Clankwriter to your browser and pin it to the toolbar.</li>
            <li>Click into the text box where the typing should start.</li>
            <li>Open Clankwriter, paste your text and press Start.</li>
          </ol>
          <InstallButtons />
        </div>
        <div>
          <h2>Your text stays with you</h2>
          <p>
            The extension has no account, no tracking and no server. Your text and settings are saved in your own browser
            and never sent anywhere. <Link href="/privacy">Read the privacy policy</Link> or{" "}
            <a href={GITHUB}>check the source code</a>.
          </p>
          <p>
            You can also control it from a script or <Link href="/ai">let Claude drive it</Link>. That part is off until
            you turn it on. The <Link href="/api">API reference</Link> covers the details.
          </p>
        </div>
      </section>

      <section id="faq" className="band faq">
        <h2>Questions</h2>
        <div>
          {faq.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <p>
            Something broken? <a href={ISSUES}>Report it on GitHub</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}

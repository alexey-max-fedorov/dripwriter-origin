import type { Metadata } from "next";
import Link from "next/link";
import { preload } from "react-dom";
import { AutoType } from "@/components/AutoType";
import { Demo } from "@/components/Demo";
import { Film } from "@/components/Film";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InstallButtons } from "@/components/InstallButtons";
import { Pace, Rests } from "@/components/Rhythm";
import { Places } from "@/components/Places";
import { Steps } from "@/components/Steps";
import { TypedLine } from "@/components/TypedLine";
import { GITHUB, ISSUES, SITE } from "@/lib/links";
import { VERSION } from "@/lib/version";

export const metadata: Metadata = { alternates: { canonical: "/" } };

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
    q: "Does it work in Firefox?",
    a: "Yes, in Firefox for desktop. It is newer there than in Chrome, so please report anything that acts up."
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
      operatingSystem: "Chrome, Edge, Firefox",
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

const promises = [
  ["No account", "Install it and it works. There is nothing to sign up for."],
  ["No server", "Your text and settings are saved in your own browser and never sent anywhere."],
  ["No tracking", "The extension makes no network requests at all."],
  ["No secrets", "The source code is public, so you can check all of the above."]
];

export default function HomePage() {
  preload("/media/typewriter.webp", { as: "image", fetchPriority: "high" });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main id="main">
        <section className="hero">
          <Film name="typewriter" sound />
          <div className="hero__copy">
            <h1>
              You paste it. <TypedLine />
            </h1>
            <p>
              A free browser extension that types your text into Google Docs, Word, Canvas or any other text box. One key
              at a time, at a human pace, wrong keys and all.
            </p>
            <InstallButtons />
          </div>
          <p className="hero__proof">
            <strong>6,000+ people</strong> use it on Chrome.
            <br />
            Formerly Dripwriter Origin. The stores may still show that name.
          </p>
        </section>

        <section id="try" className="section">
          <h2>
            Give it a page. <span>Watch it work.</span>
          </h2>
          <Demo />
        </section>

        <section className="section">
          <h2>
            Nobody types perfectly. <span>So it doesn’t either.</span>
          </h2>
          <div className="traits">
            <article className="trait trait--wide">
              <div className="scene scene--bars">
                <AutoType
                  className="trait__line"
                  text="I definitely meant to write that the first time."
                  settings={{ wpm: 70, typoRate: 16, detourRate: 0 }}
                />
              </div>
              <h3>Wrong keys</h3>
              <p>It hits the key next door, notices, backspaces and fixes it.</p>
              <p className="trait__spec">0 to 25% of letters. Starts at 3%.</p>
            </article>
            <article className="trait">
              <div className="scene">
                <Pace />
              </div>
              <h3>Uneven pace</h3>
              <p>It drifts around your speed and slows down for punctuation and new lines.</p>
              <p className="trait__spec">20 to 150 wpm. Starts at 60.</p>
            </article>
            <article className="trait">
              <div className="scene">
                <Rests />
              </div>
              <h3>Short breaks</h3>
              <p>Every so often it rests for a few seconds, but only between words.</p>
              <p className="trait__spec">Every 15 to 180 seconds. Starts at 55.</p>
            </article>
            <article className="trait trait--wide">
              <div className="scene scene--room">
                <AutoType
                  className="trait__line"
                  text="The second paragraph should probably come before this one."
                  settings={{ wpm: 80, typoRate: 0, detourRate: 24 }}
                />
              </div>
              <h3>Second thoughts</h3>
              <p>It starts the wrong word, stops, deletes it and carries on.</p>
              <p className="trait__spec">0 to 20% of words. Starts at 3%.</p>
            </article>
          </div>
        </section>

        <section className="section">
          <h2>
            It types right where <span>your cursor is.</span>
          </h2>
          <Places />
        </section>

        <section id="how" className="section">
          <h2>
            Three steps. <span>Then hands off.</span>
          </h2>
          <Steps />
        </section>

        <section className="section privacy">
          <div>
            <h2>
              Your words stay <span>in your browser.</span>
            </h2>
            <p>
              <Link href="/privacy">Read the privacy policy</Link>
              <a href={GITHUB}>Check the source code</a>
            </p>
          </div>
          <dl>
            {promises.map(([name, detail]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="section agent">
          <div className="agent__copy">
            <h2>
              Or let Claude <span>press the keys.</span>
            </h2>
            <p>
              Turn on API mode and any script or browser agent can start, stop and tune the typing. It is off until you
              turn it on.
            </p>
            <p>
              <Link href="/ai">Set it up with Claude</Link>
              <Link href="/api">Read the API reference</Link>
            </p>
          </div>
          <pre className="glass" tabIndex={0}>
            <code>
              <i>{"// On any page with a text box\n"}</i>
              {"const clank = window._clankwriter;\n\nclank.config.text = "}
              <b>{'"Two sentences about supply."'}</b>
              {";\nclank.config.wpm = "}
              <b>72</b>
              {";\nclank.config.typoRate = "}
              <b>4</b>
              {";\n\nawait clank.start();"}
            </code>
          </pre>
        </section>

        <section id="faq" className="section faq">
          <div>
            <h2>
              Good questions. <span>Short answers.</span>
            </h2>
            <p>
              Something broken? <a href={ISSUES}>Report it on GitHub</a>.
            </p>
          </div>
          <div>
            {faq.map(({ q, a }, index) => (
              <details key={q} name="faq" open={index === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="finale">
            <Film name="library" />
            <div className="finale__copy">
              <h2>
                Your text is ready. <span>Rest your hands.</span>
              </h2>
              <p>Free for noncommercial use, on Chrome, Edge and Firefox.</p>
              <InstallButtons />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

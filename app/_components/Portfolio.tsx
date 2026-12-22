import Link from "next/link";
import { CONTACT_EMAIL } from "../_lib/contact";
import { ContactDialog, ContactTrigger } from "./ContactDialog";

export type Variant = "sequence" | "magazine" | "contact";

type Shot = { src: string; alt: string; w: number; h: number };

const shot = (name: string, w: number, h: number, alt: string): Shot => ({
  src: `/photos/${name}.webp`,
  alt,
  w,
  h,
});

/** Every referenced photo ships as `<base>-480`, `<base>-900` and the full-size original. */
const responsiveSrcSet = (image: Shot) => {
  const base = image.src.slice(0, -".webp".length);
  return `${base}-480.webp 480w, ${base}-900.webp 900w, ${image.src} ${image.w}w`;
};

/** Column spans for the twelve-column offset grid, as viewport widths. */
const SEQUENCE_STORY_1_SIZES = ["56vw", "31vw", "31vw", "39vw"];

/**
 * `sizes` has to describe the box the browser will actually paint into, and the
 * story grids hand different column counts to different frames — one value per
 * story made Chrome pick a 480w file for a 919px slot. Every width below is
 * measured off the grids in `globals.css` across 1024px–1600px, rounded up so
 * the picked source is never narrower than the box.
 */
const storySizes = (variant: Variant, storyIndex: number, frameIndex: number) => {
  // Four-up contact sheet, five-up for the second story; two-up under 720px.
  if (variant === "contact") {
    if (storyIndex === 1) return `(max-width: 720px) ${frameIndex === 0 ? "97vw" : "48vw"}, 20vw`;
    return "(max-width: 720px) 48vw, 25vw";
  }
  // Two columns, with every third frame from the first bleeding across both.
  // The second story has five frames, so only its first one bleeds.
  if (variant === "magazine" && storyIndex === 1) return frameIndex === 0 ? "97vw" : "48vw";
  if (variant === "magazine") return frameIndex % 3 === 0 ? "97vw" : "48vw";
  // Twelve-column offset grid spanning 7 / 4 / 4 / 5 columns; half width on mobile.
  if (storyIndex === 0) return `(max-width: 720px) 47vw, ${SEQUENCE_STORY_1_SIZES[frameIndex] ?? "39vw"}`;
  // Two large frames, then three smaller ones; one column on mobile.
  if (storyIndex === 1) return `(max-width: 720px) calc(100vw - 32px), ${frameIndex < 2 ? "49vw" : "33vw"}`;
  // 1.15fr / .85fr pair — odd frames take the wide column; one column on mobile.
  return `(max-width: 720px) calc(100vw - 32px), ${frameIndex % 2 === 0 ? "54vw" : "40vw"}`;
};

/** The magazine hero is pulled left by -18vw, so it is wider than its grid track. */
const heroSizes = (variant: Variant) =>
  variant === "magazine"
    ? "(max-width: 720px) calc(100vw - 32px), 54vw"
    : "(max-width: 720px) calc(100vw - 32px), 60vw";

/** Three shoots, tightly edited so every frame earns its place. */
export const stories: Shot[][] = [
  [
    shot("natural-02", 1200, 1800, "Full-length portrait of Sophia Coon standing against a white plaster wall"),
    shot("hero-sequence", 1200, 1800, "Sophia Coon against a white wall, hair caught mid-motion"),
    shot("natural-03", 1200, 1800, "Close daylight beauty portrait of Sophia Coon"),
    shot("natural-04", 1800, 1200, "Sophia Coon seated on a park bench, chin resting on her hand, palms behind her"),
  ],
  [
    shot("sea-01", 1600, 2399, "Sophia Coon smiling by the sea in a burgundy halter top and white skirt, holding sunglasses"),
    shot("sea-02", 1600, 2399, "Sophia Coon in a burgundy halter top and white skirt against a clear blue sky, one hand in her hair"),
    shot("sea-03", 1600, 2399, "Sophia Coon in a burgundy halter top with both arms raised, harbor behind her"),
    shot("sea-04", 1600, 2399, "Close portrait of Sophia Coon looking over her shoulder in low sunlight"),
    shot("sea-05", 1600, 2399, "Close portrait of Sophia Coon framed by her raised arms, hair across her face"),
  ],
  [
    shot("after-02", 1800, 1350, "Sophia Coon reclining on a green tennis court in late afternoon light"),
    shot("after-04", 1350, 1800, "Sophia Coon on a rooftop at golden hour with the city skyline behind her"),
  ],
];

/** The contact sheet opens on the grid itself, so it deliberately has no hero frame. */
const heroes: Record<Variant, Shot | null> = {
  sequence: shot("headshot-01", 1600, 2399, "Close portrait of Sophia Coon facing the camera in golden light, wearing layered gold necklaces"),
  magazine: shot("headshot-01", 1600, 2399, "Close portrait of Sophia Coon facing the camera in golden light, wearing layered gold necklaces"),
  contact: null,
};

const links: { href: string; number: string; variant: Variant }[] = [
  { href: "/sequence", number: "01", variant: "sequence" },
  { href: "/magazine", number: "02", variant: "magazine" },
  { href: "/contact-sheet", number: "03", variant: "contact" },
];

export const EMAIL = CONTACT_EMAIL;

export function Portfolio({ variant, showExamples = true }: { variant: Variant; showExamples?: boolean }) {
  const hero = heroes[variant];

  return (
    <main className={`portfolio ${variant}`}>
      {showExamples ? (
        <aside className="concept-nav" aria-label="Portfolio examples">
          <Link className="all-concepts" href="/">Final portfolio</Link>
          <div>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={link.variant === variant ? "current" : ""}
                aria-current={link.variant === variant ? "page" : undefined}
              >
                <span>{link.number}</span>Example
              </Link>
            ))}
          </div>
        </aside>
      ) : null}

      <header className="site-header">
        <a className="wordmark" href="#top">Sophia Coon</a>
        <nav aria-label="Portfolio navigation">
          <a href="#work">Portfolio</a>
          <a href="#details">Details</a>
          <ContactTrigger>Contact</ContactTrigger>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <h1>Sophia<br />Coon</h1>
        </div>
        {hero ? (
          <figure className="hero-image">
            <img
              src={hero.src}
              srcSet={responsiveSrcSet(hero)}
              sizes={heroSizes(variant)}
              alt={hero.alt}
              width={hero.w}
              height={hero.h}
              fetchPriority="high"
              decoding="async"
            />
            <figcaption>01</figcaption>
          </figure>
        ) : null}
      </section>

      <section className="about-strip" aria-label="About Sophia">
        <span>About me</span>
        <p>Mixed Black &amp; White · Tennis player · Surfer · Entrepreneur</p>
      </section>

      <section className="quick-stats" aria-label="Model details summary">
        <div><span>Height</span><strong>5&apos;9&quot; / 176 cm</strong></div>
        <div><span>Measurements</span><strong>77–64–88 cm</strong></div>
        <div><span>Hair / Eyes</span><strong>Brown–Blonde / Green</strong></div>
        <div><span>Hometown</span><strong>Los Angeles</strong></div>
        <ContactTrigger>Leave a message</ContactTrigger>
      </section>

      <section className="experience" aria-labelledby="experience-title">
        <h2 id="experience-title">Experience</h2>
        <ol className="experience-timeline">
          <li>
            <h3>R+Co</h3>
            <p>Los Angeles</p>
          </li>
          <li>
            <h3>Tower 28 Beauty</h3>
            <p>Los Angeles</p>
          </li>
        </ol>
      </section>

      <section className="stories" id="work" aria-label="Selected portfolio work">
        {stories.map((images, storyIndex) => (
          <article className="story" key={storyIndex}>
            <div className="story-grid">
              {images.map((image, imageIndex) => (
                <figure key={image.src}>
                  <img
                    src={image.src}
                    srcSet={responsiveSrcSet(image)}
                    sizes={storySizes(variant, storyIndex, imageIndex)}
                    alt={image.alt}
                    width={image.w}
                    height={image.h}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{String(2 + stories.slice(0, storyIndex).reduce((total, story) => total + story.length, 0) + imageIndex).padStart(2, "0")}</figcaption>
                </figure>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="details" id="details">
        <div className="details-title">
          <h2>Sophia Coon</h2>
        </div>
        <dl>
          <div><dt>Age</dt><dd>23</dd></div><div><dt>Height</dt><dd>5&apos;9&quot; / 176 cm</dd></div>
          <div><dt>Hair type</dt><dd>Curly · Brown / Blonde</dd></div><div><dt>Eyes</dt><dd>Green</dd></div>
          <div><dt>Measurements</dt><dd>77–64–88 cm</dd></div><div><dt>Dress</dt><dd>XS / EU 34</dd></div>
          <div><dt>Pants</dt><dd>US 2–4 / EU 34–36</dd></div><div><dt>Shoes</dt><dd>US 8.5 / EU 39.5</dd></div>
        </dl>
      </section>

      <footer><a href={`mailto:${EMAIL}`}>{EMAIL}</a><a href="#top">Back to top ↑</a></footer>
      <ContactDialog email={EMAIL} />
    </main>
  );
}

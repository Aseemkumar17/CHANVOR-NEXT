import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "./api/categories";
import { getHeroBanners } from "./api/hero-banners";
import { CategoryCarousel } from "./category-carousel";
import { PieceGrid } from "./edit";
import HeroMedia from "./hero-media";
import styles from "./home.module.css";

const contactEmail = process.env.CONTACT_EMAIL?.trim();
const supportEmail = contactEmail && /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(contactEmail) ? contactEmail : null;

async function HeroBanners() {
  const slides = await getHeroBanners();
  return slides.length > 0 ? <HeroMedia slides={slides} /> : null;
}

async function CategoryGrid() {
  const categories = await getCategories();
  if (!categories) return <p className="catalog-status">Could not load categories. Please refresh to try again.</p>;
  if (!categories.length) return <p className="catalog-status">No categories are available yet.</p>;

  return <CategoryCarousel count={categories.length}>
    {categories.map(category => <Link
      className={styles.categoryCard}
      href={{ pathname: "/collection", query: { category: category.id } }}
      key={category.id}
    >
      <div className={styles.categoryPhoto}>
        {category.image && <Image
          src={category.image}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1520px) 33vw, 480px"
          unoptimized
        />}
      </div>
      <div className={styles.categoryCaption}>
        <h3>{category.title}</h3>
        <span className={styles.categoryAction} aria-hidden="true">Explore <span>↗</span></span>
      </div>
    </Link>)}
  </CategoryCarousel>;
}

export default function Home() {
  return <main id="main-content">
    <section className="hero" aria-label="The Founding Edit campaign">
      <Suspense fallback={null}><HeroBanners /></Suspense>
    </section>
    <section className={`section ${styles.homeCollection}`} id="collection" aria-labelledby="collection-title">
      <div className="section-heading">
        <h2 id="collection-title">Explore the collection</h2>
        <Link className={styles.collectionLink} href="/collection" aria-label="View all pieces">
          View all <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <Suspense fallback={<p className="catalog-status">Loading the collection…</p>}>
        <PieceGrid limit={4} />
      </Suspense>
    </section>
    <section className={`section ${styles.categories}`} aria-labelledby="categories-title">
      <div className="section-heading"><h2 id="categories-title">Shop by category</h2></div>
      <Suspense fallback={<p className="catalog-status">Loading categories…</p>}>
        <CategoryGrid />
      </Suspense>
    </section>
    <section className="brand-story" id="about" aria-labelledby="about-title">
      <div className="section brand-story-inner">
        <div><p className="eyebrow">About CHANVOR</p><h2 id="about-title">A wardrobe built around layers.</h2></div>
        <div className="brand-story-copy">
          <p>The Founding Edit starts with familiar shapes. A hoodie under a coat, a crewneck over a tee, or a single layer with straight-leg trousers.</p>
          <p>Explore each piece’s color and details to see how it fits into your wardrobe.</p>
          <Link className="button" href="/collection">Browse pieces</Link>
        </div>
      </div>
    </section>
    <section className={`section ${styles.contact}`} id="contact" aria-labelledby="contact-title">
      <div className={styles.contactIntro}>
        <h2 id="contact-title">Contact us</h2>
        <p>Questions about a piece, its fit, or your CHANVOR account?</p>
        {supportEmail ? <>
          <a className="button" href={`mailto:${supportEmail}?subject=CHANVOR%20enquiry`}>Email CHANVOR <span aria-hidden="true">↗</span></a>
          <p className={styles.emailAddress}>{supportEmail}</p>
        </> : <p>Our contact email will be listed here when it’s available. In the meantime, see the answers to common questions.</p>}
      </div>
      <div className={styles.questions}>
        <h3>Common questions</h3>
        <details>
          <summary>Where can I find fit information?</summary>
          <p>Open a piece in the <Link href="/collection">collection</Link> to see its fit notes, available colors, and product photos.</p>
        </details>
        <details>
          <summary>What if my signup code doesn’t arrive?</summary>
          <p>Check your spam folder and confirm your email is correct. You can request a new code from the signup screen.</p>
        </details>
        <details>
          <summary>Where can I view my profile?</summary>
          <p>Open <Link href="/profile">Account</Link> and log in to see your profile details.</p>
        </details>
      </div>
    </section>
  </main>;
}

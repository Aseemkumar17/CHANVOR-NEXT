import Link from "next/link";

export default function NotFound() {
  return <main id="main-content" className="section missing-page">
    <h1>Page not found.</h1>
    <p className="lead">This page may have moved. You can find the available pieces in the collection.</p>
    <Link href="/collection" className="button">Explore the collection</Link>
  </main>;
}

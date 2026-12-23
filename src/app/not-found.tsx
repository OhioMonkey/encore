import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1>We can&apos;t find that page</h1>
      <p className="mb-4 mt-2 text-lg text-soft">The link may be old, or the contest was taken down.</p>
      <Link href="/browse" className="btn btn-main">
        Browse everything
      </Link>
    </div>
  );
}

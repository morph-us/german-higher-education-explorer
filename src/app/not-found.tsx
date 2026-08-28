import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="font-serif text-4xl">Page not found</h1>
      <p className="mt-3 text-muted">That route is not part of this explorer.</p>
      <p className="mt-6">
        <Link href="/" className="text-accent hover:underline">
          Return to the national overview
        </Link>
      </p>
    </div>
  );
}

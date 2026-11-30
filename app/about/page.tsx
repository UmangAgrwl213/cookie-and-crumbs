export default function AboutPage() {
  return (
    <div className="container-tight py-16">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-wider text-primary mb-4">Our Story</p>
        <h1 className="font-display text-5xl font-medium leading-tight">
          Small-batch baking, big on detail
        </h1>
        <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
          Every cake and pastry at Cookie & Crumbs is 100% eggless and made the old-fashioned way
          — by hand, in small batches, with real butter, real chocolate, and seasonal fruit. No
          mixes, no shortcuts, no compromise.
        </p>
        <p className="mt-4 text-muted-foreground leading-relaxed">
          From our signature layer cakes to the morning croissants, everything that leaves
          our kitchen is crafted to be the best part of someone&apos;s day. We source locally,
          we bake daily, and we never ship what we wouldn&rsquo;t eat ourselves.
        </p>
      </div>
    </div>
  );
}
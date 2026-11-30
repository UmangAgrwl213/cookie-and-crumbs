-- Enable Row Level Security (RLS) on all public tables.
-- Because this application queries PostgreSQL exclusively via Prisma (postgres role),
-- enabling RLS with no public/anon policies blocks all direct Supabase Data API (PostgREST)
-- access while keeping all Next.js server & API routes working normally.

ALTER TABLE "public"."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Address" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ProductVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Cart" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."CartItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Revoke direct PostgREST access from anon & authenticated roles on sensitive tables
REVOKE ALL ON TABLE "public"."User" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."Address" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."Cart" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."CartItem" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."Order" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."OrderItem" FROM anon, authenticated;
REVOKE ALL ON TABLE "public"."_prisma_migrations" FROM anon, authenticated;

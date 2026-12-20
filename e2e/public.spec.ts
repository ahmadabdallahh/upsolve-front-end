import { expect, test } from "@playwright/test";

test("demo sample report renders without an error boundary", async ({ page }) => {
  const response = await page.goto("/demo?handle=tourist");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "A fictional sample Codeforces report" }),
  ).toBeVisible();
  await expect(page.getByText(/You entered @tourist/)).toBeVisible();
  await expect(
    page.getByText("Sample illustration · fictional handle · not real data"),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "This page hit a snag." })).toHaveCount(0);
});

test("robots.txt, sitemap.xml, and security.txt are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsBody = await robots.text();
  expect(robotsBody).toContain("Sitemap:");
  expect(robotsBody).toContain("Disallow: /unsubscribe");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapXml = await sitemap.text();
  expect(sitemapXml).toContain("/about");
  expect(sitemapXml).not.toContain("/dashboard");

  const security = await request.get("/security.txt");
  expect(security.status()).toBe(200);
  expect(security.headers()["content-type"]).toContain("text/plain");
  const securityBody = await security.text();
  expect(securityBody).toContain("Contact: mailto:support@upsolve.xyz");
  expect(securityBody).toContain("Preferred-Languages: en, ar");
});

test("unknown route renders the branded 404 without an error boundary", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-real-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page went off-script." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This page hit a snag." })).toHaveCount(0);
});

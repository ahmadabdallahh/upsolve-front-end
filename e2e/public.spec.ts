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
  await expect(page.getByTestId("demo-coaching-sections")).toBeVisible();
  await expect(page.getByTestId("demo-coaching-card")).toHaveCount(5);
  await expect(page.getByTestId("demo-missed-section")).toBeVisible();
  await expect(page.getByTestId("demo-missed-item")).toHaveCount(3);
  await expect(page.getByTestId("demo-weekly-plan")).toBeVisible();
  await expect(page.getByTestId("demo-plan-item")).toHaveCount(6);
  await expect(page.getByRole("heading", { name: "This page hit a snag." })).toHaveCount(0);
});

test("demo ignores an invalid handle and labels it clearly", async ({ page }) => {
  const response = await page.goto("/demo?handle=bad%20handle!");
  expect(response?.status()).toBe(200);
  await expect(page.getByTestId("demo-invalid-handle")).toBeVisible();
  await expect(page.getByTestId("demo-visitor-note")).toHaveCount(0);
  await expect(page.getByText("bad handle!")).toHaveCount(0);
});

test("arabic demo isolates numeric/range tokens and avoids horizontal overflow", async ({
  page,
  context,
}) => {
  await context.addCookies([{ name: "language", value: "ar", url: "http://localhost:3001" }]);
  const response = await page.goto("/demo?handle=tourist");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const tokens = page.locator("[data-bidi-token]");
  expect(await tokens.count()).toBeGreaterThan(20);
  const tokenDirs = await tokens.evaluateAll((nodes) =>
    nodes.map((node) => ({
      dir: node.getAttribute("dir"),
      unicodeBidi: getComputedStyle(node).unicodeBidi,
    })),
  );
  expect(tokenDirs.every((token) => token.dir === "ltr")).toBe(true);
  expect(tokenDirs.every((token) => token.unicodeBidi === "isolate")).toBe(true);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(overflow).toBe(false);
});

test("robots.txt, sitemap.xml, and security.txt are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsBody = await robots.text();
  expect(robotsBody).toContain("Sitemap:");
  expect(robotsBody).toContain("Disallow: /unsubscribe");
  expect(robotsBody).toContain("Disallow: /shared/");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapXml = await sitemap.text();
  expect(sitemapXml).toContain("/about");
  expect(sitemapXml).not.toContain("/dashboard");
  expect(sitemapXml).not.toContain("/login");
  expect(sitemapXml).not.toContain("/signup");

  const security = await request.get("/security.txt");
  expect(security.status()).toBe(200);
  expect(security.headers()["content-type"]).toContain("text/plain");
  const securityBody = await security.text();
  expect(securityBody).toContain("Contact: mailto:support@upsolve.xyz");
  expect(securityBody).toContain("Preferred-Languages: en, ar");

  const wellKnownSecurity = await request.get("/.well-known/security.txt");
  expect(wellKnownSecurity.status()).toBe(200);
  expect(wellKnownSecurity.headers()["content-type"]).toContain("text/plain");
  expect(await wellKnownSecurity.text()).toBe(securityBody);
});

test("unknown route renders the branded 404 without an error boundary", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-real-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page went off-script." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This page hit a snag." })).toHaveCount(0);
});

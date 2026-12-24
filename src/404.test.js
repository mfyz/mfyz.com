import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { expect, it } from "vitest";
import NotFound from "./pages/404.astro";

it("identifies a missing page in the title and offers a way home", async () => {
  const container = await AstroContainer.create();
  const response = await container.renderToResponse(NotFound, {
    request: new Request("https://mfyz.com/missing-page/"),
  });
  const { document } = new JSDOM(await response.text()).window;

  expect(response.status).toBe(404);
  expect(document.querySelector('section a[href="/"]')?.textContent.trim()).toBe(
    "Return Home"
  );
  expect(document.title).toBe("404 - Page Not Found - mfyz.com");
});

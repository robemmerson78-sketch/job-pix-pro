/* eslint-disable @typescript-eslint/ban-ts-comment -- follows existing bun:test setup */
// @ts-nocheck -- bun:test types are not installed in this project.
import { describe, expect, test } from "bun:test";
import { SUPPLIERS } from "./settings";
import { supplierSearchUrl } from "./storage";

const route = "https://www.rona.ca/webapp/wcs/stores/servlet/RonaAjaxCatalogSearchView";
const product =
  "https://www.rona.ca/en/product/sico-premium-paint-and-primer-for-exterior-wood-satin-pure-white-opaque-946-ml-50316694";

describe("RONA Check price navigation", () => {
  test("spaces are trimmed and encoded on the verified RONA search route", () => {
    expect(supplierSearchUrl("  exterior paint  ", "rona")).toBe(
      `${route}?catalogId=10051&keywords=exterior%20paint&langId=-1&searchKey=RonaEN&storeId=10151&urlLangId=-1`,
    );
  });

  for (const name of [
    '2" x 4" lumber & screws',
    "Primer + paint / 100% #1?",
    "SICO café — l'extérieur",
    "paint%20primer",
  ]) {
    test(`preserves special characters without query injection or double encoding: ${name}`, () => {
      const href = supplierSearchUrl(name, "rona");
      const url = new URL(href);
      expect(href).toContain(`keywords=${encodeURIComponent(name)}`);
      expect(url.pathname).toBe("/webapp/wcs/stores/servlet/RonaAjaxCatalogSearchView");
      expect(url.searchParams.get("keywords")).toBe(name);
      expect(url.searchParams.get("searchKey")).toBe("RonaEN");
      expect(url.hash).toBe("");
      expect([...url.searchParams.keys()]).toHaveLength(6);
    });
  }

  for (const name of ["", "  \n\t ", undefined, null]) {
    test(`empty/missing name produces no outbound link: ${String(name)}`, () => {
      expect(supplierSearchUrl(name, "rona")).toBeUndefined();
      expect(SUPPLIERS.rona.search(name)).toBeUndefined();
    });
  }

  test("a known RONA product URL takes precedence, including without a name", () => {
    expect(supplierSearchUrl("exterior paint", "rona", product)).toBe(product);
    expect(supplierSearchUrl(undefined, "rona", product)).toBe(product);
  });

  for (const invalid of [
    "https://www.rona.ca/en",
    "https://www.rona.ca/",
    "https://www.rona.ca/en/product/",
    "https://www.rona.ca.evil.example/en/product/paint",
    "https://evil.example/en/product/paint",
    "http://www.rona.ca/en/product/paint",
    "javascript:alert(1)",
    "https://user:password@www.rona.ca/en/product/paint",
    "not a URL",
  ]) {
    test(`rejects homepage/unsafe/non-product destination: ${invalid}`, () => {
      expect(supplierSearchUrl("paint", "rona", invalid)).toBe(supplierSearchUrl("paint", "rona"));
      expect(supplierSearchUrl("", "rona", invalid)).toBeUndefined();
    });
  }

  test("other suppliers retain their exact named-search destinations", () => {
    const name = "wood & screws";
    expect(supplierSearchUrl(name, "homehardware", product)).toBe(
      "https://www.homehardware.ca/en/search/?q=wood%20%26%20screws",
    );
    expect(supplierSearchUrl(name, "homedepot", product)).toBe(
      "https://www.homedepot.ca/search?q=wood%20%26%20screws",
    );
  });
});

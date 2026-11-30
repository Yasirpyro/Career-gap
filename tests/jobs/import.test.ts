import { describe, expect, it } from "vitest";
import { isPublicAddress, validateJobUrl } from "../../src/lib/jobs/fetch";
import { extractPageText } from "../../src/lib/jobs/import";

describe("job import boundaries", () => {
  it("rejects private and transition addresses", () => {
    for (const address of ["127.0.0.1", "10.0.0.1", "169.254.169.254", "172.16.1.1", "192.168.1.1", "100.64.0.1", "::1", "::ffff:127.0.0.1", "fe80::1", "2002:7f00:1::"]) expect(isPublicAddress(address)).toBe(false);
    expect(isPublicAddress("8.8.8.8")).toBe(true);
    expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
  });
  it("rejects credentials, unsupported schemes and LinkedIn", () => {
    for (const url of ["file:///etc/passwd", "http://127.1", "https://user:secret@example.com", "https://www.linkedin.com/jobs/view/123", "http://example.com:3000"]) expect(() => validateJobUrl(url)).toThrow();
    expect(validateJobUrl("https://example.com/job#apply").href).toBe("https://example.com/job");
  });
  it("uses structured job content without page chrome", () => {
    const text = extractPageText(`<nav>Subscribe now</nav><script type="application/ld+json">{"@type":"JobPosting","title":"Developer","description":"<p>Must know TypeScript.</p>"}</script>`);
    expect(text).toContain("Must know TypeScript.");
    expect(text).not.toContain("Subscribe");
  });
  it("rejects multiple structured jobs", () => {
    expect(() => extractPageText('<script type="application/ld+json">[{"@type":"JobPosting"},{"@type":"JobPosting"}]</script>')).toThrow(/multiple jobs/);
  });
  it("removes irrelevant and executable HTML", () => {
    const text = extractPageText("<nav>Menu</nav><main><h1>Developer</h1><p>Python required.</p><script>secret()</script><footer>Terms</footer></main>");
    expect(text).toBe("Developer\nPython required.");
  });
});

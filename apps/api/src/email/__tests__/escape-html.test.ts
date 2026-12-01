import { describe, expect, test } from "vitest";
import { escapeHtml } from "../escape-html";

describe("escapeHtml", () => {
  test("turns all five special characters into entities", () => {
    expect(escapeHtml(`<img src=x onerror=alert(1)> & "TV" 'a'`)).toBe(
      "&lt;img src=x onerror=alert(1)&gt; &amp; &quot;TV&quot; &#39;a&#39;",
    );
  });

  test("leaves plain text with Croatian letters as it is", () => {
    expect(escapeHtml("Televizor Čvrsti 55")).toBe("Televizor Čvrsti 55");
  });
});

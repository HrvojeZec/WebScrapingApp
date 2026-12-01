import * as cheerio from "cheerio";

/**
 * Shrinks a saved store page to what the parsers read, so fixtures stay small enough to review.
 * Scripts are dropped unless `keepScript` keeps them: by their text (JSON-LD) or by their
 * attributes (Harvey Norman's EAN is an attribute of an empty loader script).
 */
export function trimHtml(
  html: string,
  keepScript: (scriptText: string, attributes: Record<string, string>) => boolean = () => false,
) {
  const $ = cheerio.load(html);
  $("style, svg, noscript, link[rel='stylesheet']").remove();
  $("script").each((_, element) => {
    if (!keepScript($(element).text(), element.attribs)) $(element).remove();
  });
  $.root()
    .find("*")
    .addBack()
    .contents()
    .filter((_, node) => node.type === "comment")
    .remove();
  return $.html();
}

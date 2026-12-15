// ------------------------------------------------------------------
// Formeln mit KaTeX: $…$ im Text wird zur Formel, $$…$$ zur abgesetzten Formel
// ------------------------------------------------------------------
import katex from 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.mjs';

export const formel = (tex, block = false) => katex.renderToString(tex, { displayMode: block, throwOnError: false });

/** HTML-Text mit $…$ bzw. $$…$$ in HTML mit gesetzten Formeln umwandeln */
export function mitFormeln(html) {
  return html
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => formel(tex, true))
    .replace(/\$([^$]+?)\$/g, (_, tex) => formel(tex));
}

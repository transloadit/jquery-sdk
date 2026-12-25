// The lines of an error as the upload window shows them. Each line is either `{ text }`, or
// `{ html }` for a translation, because page owners may use markup in their own translations.
//
// They are stored under a symbol, which a server response cannot contain.
const LINES = Symbol('transloadit.errorLines')

const errorLines = {
  get(err) {
    return err[LINES] || [{ text: `${err.message}` }]
  },

  // Also sets `err.message`: the lines joined with `<br />`, with everything that is not a
  // translation escaped, so that page owners can keep inserting it into their page.
  set(err, lines) {
    Object.defineProperty(err, LINES, { value: lines, configurable: true })
    err.message = lines
      .map(({ html, text }) => (html === undefined ? errorLines.escape(text) : html))
      .join('<br />')
    return err
  },

  escape(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  },

  // Returns DOM nodes for the lines, separated by <br> elements.
  toNodes($, lines) {
    return lines.flatMap(({ html, text }, i) => [
      ...(i > 0 ? [document.createElement('br')] : []),
      ...(html === undefined ? [document.createTextNode(text)] : $.parseHTML(html) || []),
    ])
  },
}

module.exports = errorLines

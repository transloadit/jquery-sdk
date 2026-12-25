// The lines of an error as the upload window shows them. Each line is either `{ text }`, or
// `{ html }` for a translation, because page owners may use markup in their own translations.
//
// They are stored under a symbol, which a server response cannot contain.
const LINES = Symbol('transloadit.errorLines')

const errorLines = {
  get(err) {
    return err[LINES] || [{ text: `${err.message}` }]
  },

  // Also sets `err.message` to the lines as plain text, for the `onError` callback.
  set(err, lines) {
    Object.defineProperty(err, LINES, { value: lines, configurable: true })
    err.message = lines
      .map(({ html, text }) => (html === undefined ? text : errorLines.toText(html)))
      .join('\n')
    return err
  },

  toText(html) {
    return new DOMParser().parseFromString(html, 'text/html').body.textContent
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

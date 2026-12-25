// The lines of an error as the upload window shows them. Each line is either `{ text }`, or
// `{ html }` for a translation, because page owners may use markup in their own translations.
//
// They are stored as an instance of this class, which a server response cannot contain.
class Lines {
  constructor(items) {
    this.items = items
  }
}

const errorLines = {
  has(err) {
    return err._lines instanceof Lines
  },

  get(err) {
    return errorLines.has(err) ? err._lines.items : [{ text: `${err.message}` }]
  },

  // Also sets `err.message` to the lines as plain text, for the `onError` callback.
  set(err, items) {
    Object.defineProperty(err, '_lines', { value: new Lines(items), configurable: true })
    err.message = items
      .map(({ html, text }) => (html === undefined ? text : errorLines.toText(html)))
      .join('\n')
    return err
  },

  toText(html) {
    return new DOMParser().parseFromString(html, 'text/html').body.textContent
  },

  // Returns DOM nodes for the lines, separated by <br> elements.
  toNodes($, lines) {
    let nodes = []
    lines.forEach(({ html, text }, i) => {
      if (i > 0) {
        nodes.push(document.createElement('br'))
      }
      nodes = nodes.concat(
        html === undefined ? document.createTextNode(text) : $.parseHTML(html) || [],
      )
    })
    return nodes
  },
}

module.exports = errorLines

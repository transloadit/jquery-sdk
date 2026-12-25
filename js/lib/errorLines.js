// The lines of an error as the upload window shows them. Each line is either `{ text }`, or
// `{ html }` for a translation, because page owners may use markup in their own translations.
//
// They are stored as an instance of this class, which a server response cannot contain.
class Lines {
  constructor(items) {
    this.items = items
  }
}

const BLOCKS =
  /^(ADDRESS|ARTICLE|BLOCKQUOTE|DD|DIV|DL|DT|H[1-6]|HR|LI|OL|P|PRE|SECTION|TABLE|TR|UL)$/

function define(err, key, value, enumerable) {
  const exists = Object.prototype.hasOwnProperty.call(err, key)
  Object.defineProperty(
    err,
    key,
    exists ? { value, enumerable } : { value, enumerable, configurable: true, writable: true },
  )
}

// A plain object with the same fields, for an error that cannot be changed.
function copy(err) {
  const result = {}
  for (const key in err) {
    result[key] = err[key]
  }
  // These are not enumerable in all errors.
  ;['name', 'message', 'stack'].forEach((key) => {
    if (err[key] !== undefined) {
      result[key] = err[key]
    }
  })
  return result
}

const errorLines = {
  has(err) {
    return err._lines instanceof Lines
  },

  get(err) {
    return errorLines.has(err) ? err._lines.items : [{ text: `${err.message}` }]
  },

  // Also sets `err.message` to the lines as plain text, for the `onError` callback.
  // Returns the error, or a copy if the error is read-only.
  set(err, items) {
    const message = items
      .map(({ html, text }) => (html === undefined ? text : errorLines.toText(html)))
      .join('\n')

    const write = (target) => {
      define(target, 'message', message, true)
      define(target, '_lines', new Lines(items), false)
      return target
    }

    try {
      return write(err)
    } catch (_e) {
      return write(copy(err))
    }
  },

  toText(html) {
    let text = ''
    const breakLine = () => {
      if (!/(^|\n)$/.test(text)) {
        text += '\n'
      }
    }

    const walk = (node) => {
      for (let child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) {
          const data = child.data.replace(/[ \t\r\n\f]+/g, ' ')
          text += /(^|\n)$/.test(text) ? data.replace(/^ /, '') : data
        } else if (child.nodeName === 'BR') {
          text += '\n'
        } else if (child.nodeName === 'IMG') {
          text += child.alt
        } else if (/^(SCRIPT|STYLE)$/i.test(child.nodeName)) {
          // Not visible.
        } else if (BLOCKS.test(child.nodeName)) {
          breakLine()
          walk(child)
          breakLine()
        } else {
          walk(child)
        }
      }
    }

    try {
      walk(new DOMParser().parseFromString(html, 'text/html').body)
    } catch (_e) {
      return html // An error must always reach `onError`.
    }
    return text.replace(/ +\n/g, '\n').trim()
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

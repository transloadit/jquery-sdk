// The lines of an error as the upload window shows them. Each line is either `{ text }`, or
// `{ html }` for a translation, because page owners may use markup in their own translations.
//
// They are stored as an instance of this class, which a server response cannot contain.
class Lines {
  constructor(items) {
    this.items = items
  }
}

function define(err, key, value, enumerable) {
  const exists = Object.prototype.hasOwnProperty.call(err, key)
  Object.defineProperty(
    err,
    key,
    exists ? { value } : { value, enumerable, configurable: true, writable: true },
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

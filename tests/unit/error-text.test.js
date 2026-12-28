import { readFileSync } from 'node:fs'
import jQuery from 'jquery'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Assembly from '../../js/lib/Assembly'
import Uploader from '../../js/lib/jquery.transloadit'

const NAME = 'a <b>bold</b> name.jpg'
const LINK = '<a class="help" href="/help">Get help</a>'

describe('Error text in the upload window', () => {
  let onError
  let uploader

  function createUploader(options = {}) {
    jQuery('#transloadit, #transloadit_expose').remove()
    onError = vi.fn()
    uploader = new Uploader({ $: jQuery })
    uploader.init(jQuery('<form></form>'), { params: {}, onError, ...options })
    uploader._modal.show()
  }

  const $error = () => jQuery('#transloadit .error')
  const $details = () => jQuery('#transloadit .error-details')

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(jQuery, 'post')
    vi.spyOn(jQuery, 'getJSON')
    createUploader()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    jQuery('#transloadit, #transloadit_expose').remove()
  })

  it('looks the same for a normal error', () => {
    uploader._errorOut({
      error: 'FILE_FILTER_DECLINED_FILE',
      message: 'One of your files was declined',
      reason: "it's holiday.jpg",
      stderr: 'x'.repeat(200),
    })

    const expected = `One of your files was declined<br>it's holiday.jpg<br>${'x'.repeat(100)} ...`
    expect($error().html()).toBe(expected)
    expect(onError.mock.calls[0][0].message).toBe(expected.replaceAll('<br>', '\n'))
  })

  it.each(['message', 'reason', 'stderr'])('shows %s as text', (field) => {
    uploader._errorOut({ error: 'SOME_ERROR', message: 'Failed', [field]: NAME })

    expect($error().find('b')).toHaveLength(0)
    expect($error().text()).toContain(NAME)
  })

  it('shows tus errors as text', () => {
    uploader._assembly = {
      getTusUrl: () => 'https://tus.test/files/',
      getHttpsUrl: () => 'https://api2.test/assemblies/1',
      getId: () => '1',
      getInstance: () => 'api2.test',
    }
    const upload = uploader._addResumableUpload('file', new File(['x'], 'x.jpg'))
    upload.options.onError(new Error(`tus: response text: ${NAME}`))

    expect($error().find('b')).toHaveLength(0)
    expect($error().text()).toBe(`tus: response text: ${NAME}`)
  })

  it('shows an unknown error code as text', () => {
    uploader._errorOut({ error: NAME })

    expect($error().find('b')).toHaveLength(0)
    expect($error().text()).toBe(`errors.${NAME}`)
  })

  it('shows the details as text', () => {
    uploader._errorOut({
      error: 'ASSEMBLY_NOT_FOUND',
      message: NAME,
      reason: NAME,
      url: `https://api2.test/${NAME}`,
    })

    expect($details().find('b')).toHaveLength(0)
    expect($details().text()).toContain(`endpoint: https://api2.test/${NAME}`)
    expect($details().text()).toMatch(new RegExp(`error: ${NAME}${NAME}$`))
    expect($details().html()).toMatch(/information:<br><br>endpoint: .*<br>instance: /)
  })

  it('shows details without making network requests', () => {
    uploader._errorOut({ error: 'ASSEMBLY_NOT_FOUND', url: 'https://api2.test/' })

    expect(jQuery.getJSON).not.toHaveBeenCalled()
    expect(jQuery.post).not.toHaveBeenCalled()
    expect($details().text()).toContain('endpoint: https://api2.test/')
    expect($details().text()).not.toContain('ip: ')
  })

  it('gives onError the message as plain text', () => {
    uploader._errorOut({ error: 'SOME_ERROR', message: NAME, reason: NAME, stderr: 'a & b' })

    const err = onError.mock.calls[0][0]
    expect(err.message).toBe(`${NAME}\n${NAME}\na & b ...`)
    expect(err.reason).toBe(NAME)
    expect(err.stderr).toBe('a & b')
  })

  it('keeps markup in translations, but not in what is added to them', () => {
    createUploader({
      translations: {
        'errors.ASSEMBLY_NOT_FOUND': `Not found. ${LINK}`,
        'errors.troubleshootDetails': `Mail us. ${LINK}`,
      },
    })
    uploader._errorOut({ error: 'ASSEMBLY_NOT_FOUND', reason: NAME })

    for (const $el of [$error(), $details()]) {
      expect($el.find('a.help').length).toBeGreaterThan(0)
      expect($el.find('b')).toHaveLength(0)
      expect($el.text()).toContain(NAME)
    }
    expect(onError.mock.calls[0][0].message).toBe(`Not found. Get help\n${NAME}`)
  })

  it('keeps markup in the translated file limit, connection and fallback errors', () => {
    createUploader({
      maxNumberOfUploadedFiles: 1,
      translations: {
        'errors.MAX_FILES_EXCEEDED': `At most %s. ${LINK}`,
        'errors.SERVER_CONNECTION_ERROR': `Offline. ${LINK}`,
        'errors.INTERNET_CONNECTION_ERROR_UPLOAD_NOT_IN_PROGRESS': `No network. ${LINK}`,
        'errors.unknown': `Unknown. ${LINK}`,
      },
    })

    uploader._fileCount = 2
    uploader._checkFileCountExceeded()
    expect($error().html()).toBe(`At most 1. ${LINK}`)

    const assembly = new Assembly({ status: {}, i18n: uploader._i18n, $: jQuery })
    uploader._errorOut(assembly._connectionError(false))
    expect($error().html()).toBe(`Offline. ${LINK}`)

    uploader._internetConnectionChecker._onDisconnect()
    expect($error().html()).toBe(`No network. ${LINK}`)

    uploader._modal.renderError({})
    expect($error().html()).toBe(`Unknown. ${LINK} Please reload your browser page and try again.`)
  })

  it('does not take lines from a server response', () => {
    const lines = [{ html: NAME }]
    uploader._errorOut({ error: 'SOME_ERROR', message: 'Failed', lines, _lines: { items: lines } })

    expect($error().find('b')).toHaveLength(0)
    expect($error().text()).toBe('Failed')
  })

  it('works in browsers without Symbol and flatMap', () => {
    const source = readFileSync('js/lib/errorLines.js', 'utf8')
    const module = {}
    new Function('module', 'Symbol', source)(module, undefined)
    const flatMap = vi.spyOn(Array.prototype, 'flatMap')

    const errorLines = module.exports
    const err = errorLines.set({}, [{ text: 'a' }, { html: 'b' }])
    expect(errorLines.toNodes(jQuery, errorLines.get(err))).toHaveLength(3)
    expect(flatMap).not.toHaveBeenCalled()
  })

  it.each([
    [
      'a DOMException',
      () => Object.assign(new DOMException('Not', 'NotAllowedError'), { reason: 'allowed' }),
    ],
    ['a frozen object', () => Object.freeze({ message: 'Not', reason: 'allowed' })],
    ['a text', () => 'Not\nallowed'],
  ])('handles %s', (_name, createError) => {
    vi.spyOn(uploader, '_abortUpload')
    uploader._assembly = { getId: () => '1', getInstance: () => 'api2.test' }
    uploader._errorOut(createError())

    expect($error().text()).toMatch(/^Not\n?allowed$/)
    expect(onError.mock.calls[0][0].message).toBe('Not\nallowed')
    expect(uploader._abortUpload).toHaveBeenCalled()
  })

  it('keeps the fields of an error that it has to copy', () => {
    uploader._errorOut(Object.freeze({ error: 'SOME_ERROR', message: 'Failed', reason: 'Too big' }))
    uploader._errorOut(Object.freeze(new DOMException('Not allowed', 'NotAllowedError')))

    expect(onError.mock.calls[0][0]).toMatchObject({
      error: 'SOME_ERROR',
      message: 'Failed\nToo big',
      reason: 'Too big',
    })
    expect(onError.mock.calls[1][0]).toMatchObject({ name: 'NotAllowedError' })
  })

  it('calls onError and stops the upload when the window cannot show the error', () => {
    vi.spyOn(uploader, '_abortUpload')
    vi.spyOn(uploader._modal, 'renderError').mockImplementation(() => {
      throw new Error('No window')
    })
    uploader._errorOut({ error: 'SOME_ERROR', message: 'Failed' })

    expect(onError).toHaveBeenCalledTimes(1)
    expect(uploader._abortUpload).toHaveBeenCalled()
  })

  it('stops the upload when onError throws', () => {
    vi.spyOn(uploader, '_abortUpload')
    onError.mockImplementation(() => {
      throw new Error('From the page')
    })

    expect(() => uploader._errorOut({ error: 'SOME_ERROR', message: 'Failed' })).toThrow(
      'From the page',
    )
    expect(uploader._abortUpload).toHaveBeenCalled()
  })

  it.each([
    ['One.<br>Two.<br/><br />Three.', 'One.\nTwo.\n\nThree.'],
    ['<p>One.</p><p>Two <b>words</b>.</p>', 'One.\nTwo words.'],
    ['One.<ul>\n  <li>Two.</li>\n  <li>Three.</li>\n</ul>Four.', 'One.\nTwo.\nThree.\nFour.'],
  ])('gives onError line breaks for %s', (translation, expected) => {
    createUploader({ translations: { 'errors.SOME_ERROR': translation } })
    uploader._errorOut({ error: 'SOME_ERROR', reason: NAME })

    expect(onError.mock.calls[0][0].message).toBe(`${expected}\n${NAME}`)
  })

  it.each([
    ['<img src="data:," alt="Failed">', 'Failed'],
    ['<img src="data:,">', ''],
  ])('shows a translation with only %s', (image, message) => {
    createUploader({ translations: { 'errors.SOME_ERROR': image } })
    uploader._errorOut({ error: 'SOME_ERROR' })

    expect($error().html()).toBe(image)
    expect(onError.mock.calls[0][0].message).toBe(message)
  })

  it('shows a connection error that contains only an image', () => {
    const image = '<img src="data:,">'
    createUploader({ translations: { 'errors.SERVER_CONNECTION_ERROR': image } })
    const assembly = new Assembly({ status: {}, i18n: uploader._i18n, $: jQuery })
    uploader._errorOut(assembly._connectionError(false))

    expect($error().html()).toBe(image)
  })

  it('still reports an error when a translation cannot be parsed', () => {
    vi.stubGlobal(
      'DOMParser',
      class {
        parseFromString() {
          throw new Error('Not supported')
        }
      },
    )
    createUploader({ modal: false, translations: { 'errors.SOME_ERROR': 'Failed' } })
    const abort = vi.spyOn(uploader, '_abortUpload')
    uploader._errorOut({ error: 'SOME_ERROR' })
    vi.unstubAllGlobals()

    expect(onError.mock.calls[0][0].message).toBe('Failed')
    expect(abort).toHaveBeenCalled()
  })

  it('leaves scripts and styles out of the plain text', () => {
    const translations = { 'errors.SOME_ERROR': 'Failed<style>a {}</style><script>1</script>.' }
    createUploader({ translations })
    uploader._errorOut({ error: 'SOME_ERROR' })

    expect(onError.mock.calls[0][0].message).toBe('Failed.')
  })

  it('shows the general message for a read-only error without a message', () => {
    uploader._modal.renderError(Object.freeze({}))

    expect($error().text()).not.toContain('undefined')
  })

  it('does not expose its own data to onError', () => {
    uploader._errorOut({ error: 'SOME_ERROR', message: 'Failed', _lines: [] })

    expect(Object.keys(onError.mock.calls[0][0])).not.toContain('_lines')
  })
})

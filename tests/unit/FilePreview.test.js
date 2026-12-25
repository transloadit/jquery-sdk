import jQuery from 'jquery'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FilePreview from '../../js/lib/FilePreview'

describe('FilePreview', () => {
  let filePreview
  let mockOpts
  let $mockElement

  beforeEach(() => {
    $mockElement = {
      appendTo: vi.fn().mockReturnThis(),
      on: vi.fn().mockReturnThis(),
      data: vi.fn().mockReturnThis(),
      find: vi.fn().mockReturnThis(),
      each: vi.fn().mockReturnThis(),
      remove: vi.fn().mockReturnThis(),
    }

    mockOpts = {
      $: vi.fn(() => $mockElement),
      $el: {
        on: vi.fn(),
      },
      onFileRemove: vi.fn(),
    }

    filePreview = new FilePreview(mockOpts)
    filePreview._$ul = $mockElement // Manually set _$ul for testing
  })

  it('should initialize with correct properties', () => {
    expect(filePreview.$).toBe(mockOpts.$)
    expect(filePreview._$el).toBe(mockOpts.$el)
    expect(filePreview.onFileRemove).toBe(mockOpts.onFileRemove)
  })

  it.each([
    'test.jpg',
    'a <b>bold</b> name.jpg',
    'a &lt;b&gt; &amp; c.jpg',
  ])('should show the file name %s as it is and allow to remove it', (name) => {
    const $el = jQuery('<div></div>')
    const onFileRemove = vi.fn()
    const preview = new FilePreview({ $: jQuery, $el, onFileRemove })
    const file = { name, size: 2048, lastModified: 123456789 }

    preview.addFile(file)
    expect($el.find('li').text()).toBe(`${name} - 2.0KB - Remove`)
    expect($el.find('b')).toHaveLength(0)

    $el.find('.remove_file').trigger('click')
    expect(onFileRemove).toHaveBeenCalledWith(file)

    preview.removeFile(file)
    expect($el.find('li')).toHaveLength(0)
  })

  it('should remove a file from the preview', () => {
    const mockFile = { name: 'test.jpg', size: 1024, lastModified: 123456789 }
    filePreview.removeFile(mockFile)
    expect(filePreview._$ul.find).toHaveBeenCalledWith('li')
  })

  it('should remove all files from the preview', () => {
    filePreview.removeAllFiles()
    expect(filePreview._$ul.find).toHaveBeenCalledWith('li')
    expect(filePreview._$ul.find().remove).toHaveBeenCalled()
  })

  // Add more tests for other methods...
})

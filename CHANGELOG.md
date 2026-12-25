# Changelog

## Unreleased

- Show error details as text: the upload window and the `message` passed to `onError` no longer treat error details, such as file names, as markup. Your own translations can still contain markup.
- Show file names in the file preview list exactly as they are, and make it possible to remove files with `<` or `>` in their name.
- The upload window no longer looks up the visitor's IP address.
- The upload window no longer sends a report about connection errors to the Transloadit status site.

# Changelog

## 3.3.9

- The HTTP requests of the live connection that follows an Assembly no longer send cookies to the API. It never needed them.
- New Assemblies are created with a `Transloadit-Client` header that holds the name and version of this SDK.

## 3.3.8

- Show error details as text: the upload window no longer treats error details, such as file names, as markup. Your own translations can still contain markup.
- Show file names in the file preview list exactly as they are, and make it possible to remove files with `<` or `>` in their name.
- The upload window no longer looks up the visitor's IP address.
- The upload window no longer sends a report about connection errors to the Transloadit status site.
- The `message` that `onError` receives has changed: it is now plain text, with line breaks instead of `<br />`. Show it as text, not as HTML.

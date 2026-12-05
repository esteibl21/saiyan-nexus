# Friends service

The Worker serves the Android app's authenticated progress-sharing API. The public health route returns the service name and version. Requests to profile and friendship routes require an installation credential.

Deploy `worker.mjs` as the Worker entry point with an R2 binding called `BUCKET`. Set `FRIENDS_AUTHORITY_SPKI` to the base64 DER SubjectPublicKeyInfo of the invitation authority's public key. The Android app must point its Friends endpoint, WebView allowlist and content security policy at the same HTTPS origin.

Enrollment verifies the device public key, its owner or recipient approval, and the device signature binding a newly generated bearer credential to that installation. The service persists only its hash. The three approved editions share a small private roster object. Conditional ETag writes keep concurrent invite redemption, acceptance and removal consistent. The server filters each response by relationship and returns progress only after acceptance.

Run `node tests/friends.mjs` from the repository root for the relationship and authorization checks with disposable keys. The Android Keystore instrumentation and mobile browser tests cover the installation proof and the in-app experience.

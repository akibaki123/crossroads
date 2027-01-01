#!/bin/sh
# Starts the house's server. A new version (next.js, put here by the server itself) gets one try: one that doesn't stand for half a minute is put away as bad.js and the one before it goes on.
cd /opt/igraonica || exit 1
if [ -f next.js ]; then
  if [ -f tried ]; then mv -f next.js bad.js; rm -f tried
  else touch tried; exec node next.js; fi
fi
exec node server.js

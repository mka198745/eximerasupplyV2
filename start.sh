#!/bin/bash
cd "$(dirname "$0")"
exec /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/node --import tsx scripts/start-standalone.mjs

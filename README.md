# Firefox new tab dashboard

A Firefox extension that replaces the new tab page with my calendar, unread mail, and upcoming coursework.

![The new tab page with sample data](preview.png)

## What it shows

- Google Calendar, as a week or day grid. It reads your calendar's secret iCal address, which you paste in once. Repeating events are clay, one-time events are blue, and holidays are green, because the feed leaves out Google's event colors.
- Unread mail from Gmail's Primary tab, read from Gmail's Atom feed. Clicking a message opens it in Gmail.
- Canvas items from the past two weeks and the next four, with their status and points.
- A pixel campsite that follows the sun and the seasons in Washington, DC. You can click the fox.

Gmail and Canvas use the sign-ins already in Firefox. The extension only reads data. It has no server and sends nothing anywhere else. The calendar address is saved in Firefox's extension storage, so it isn't in this repository.

## Install

You need Firefox 140 or later.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click Load Temporary Add-on and choose `extension/manifest.json`.
3. Open a new tab. In Google Calendar's settings, copy "Secret address in iCal format" and paste it into the Calendar pane.

Firefox removes temporary add-ons when it closes. To keep the extension, submit it to [addons.mozilla.org](https://addons.mozilla.org/developers/) for signing, using the "On your own" option.

## Using it at another school

Canvas is set to the University of Maryland. Change `https://umd.instructure.com` in `manifest.json`, `canvas.js`, and `newtab.html`. The campsite's coordinates are at the top of `scene.js`.

## Third-party code

`extension/ical.js` is [ical.js](https://github.com/kewisch/ical.js) 2.2.1, under the Mozilla Public License 2.0.

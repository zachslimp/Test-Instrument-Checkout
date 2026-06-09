# LCHS Band Checkout — Setup Guide

## What's in this repo
| File | Purpose |
|---|---|
| `index.html` | Student checkout form |
| `return.html` | Student return form |
| `dashboard.html` | Director inventory dashboard |
| `Code.gs` | Google Apps Script backend (handles emails + sheet updates) |

---

## Step 1 — Publish your Google Sheet as a CSV

1. Open your **LCHS_Instrument_Inventory_NFC.xlsx** in Google Sheets
2. Go to **File → Share → Publish to web**
3. Choose **Sheet: Instrument Inventory**, format: **CSV**
4. Click **Publish** and copy the URL
5. Paste that URL as `SHEET_CSV_URL` in `index.html` and `dashboard.html`

---

## Step 2 — Set up the Apps Script backend

1. Go to [script.google.com](https://script.google.com) and click **New project**
2. Delete the default code and paste the entire contents of `Code.gs`
3. Update the top 5 config values:
   - `SHEET_ID` — found in your Google Sheet URL: `docs.google.com/spreadsheets/d/THIS_PART/edit`
   - `DIRECTOR_EMAIL` — your school email
   - `SCHOOL_NAME`, `DIRECTOR_NAME`, `RENTAL_FEE` — your details
4. Click **Deploy → New deployment**
   - Type: **Web App**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** → copy the Web App URL
6. Paste that URL as `APPS_SCRIPT_URL` in `index.html` and `return.html`

---

## Step 3 — Deploy to GitHub Pages

1. Create a new repo on GitHub called `lchs-band-checkout`
2. Upload `index.html`, `return.html`, and `dashboard.html`
3. Go to **Settings → Pages**
4. Source: **Deploy from a branch → main → / (root)**
5. Save — your site will be live at:
   `https://[your-github-username].github.io/lchs-band-checkout`

---

## Step 4 — Change the director password

1. Open `dashboard.html`
2. Find line: `const DIRECTOR_PASSWORD = "band2024";`
3. Change `band2024` to a password of your choice
4. Re-upload the file to GitHub

---

## Step 5 — Program your NFC tags

1. Buy **NTAG213 NFC stickers** (~$0.25 each on Amazon, search "NFC stickers 50 pack")
2. Install the free **NFC Tools** app on your phone (iOS or Android)
3. In NFC Tools: **Write → Add a record → URL/URI**
4. For each instrument, enter its URL from the `NFC URL` column of your Google Sheet
   - Example: `https://[username].github.io/lchs-band-checkout?tag=trumpet-05`
5. Tap the sticker to write it
6. Stick it inside the case lid

> **Note:** The NFC URL feature is ready for future use. Right now students can just open the site directly and pick their instrument — the tag just makes it one tap faster.

---

## Changing the dashboard password later

Edit `dashboard.html`, find `const DIRECTOR_PASSWORD = "..."` near the bottom and update it.

---

## Need help?

The site works in demo mode without the Google Sheet connected — great for testing before setup is complete. All data will work normally once you add the two URLs (Sheet CSV and Apps Script).

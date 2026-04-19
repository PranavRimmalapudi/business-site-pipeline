# Business Site Pipeline

An automated Node.js pipeline that discovers local businesses via the **Google Places API**, generates a professionally designed single-page website for each business, and exports the results to a CSV file. Intended for rapid creation of business landing pages tailored to specific categories (beauty salons, restaurants, law firms, etc.).

## What It Does

1. **Search** — Queries the Google Places API (v1 Text Search) for businesses matching a category in a city.
2. **Profile** — Detects the business category and selects a matching theme (color palette, tagline, service list, hero imagery).
3. **Generate** — Produces a full HTML website for each business with hero section, services grid, Google Reviews, contact info, and a Formspree contact form.
4. **Export** — Writes all business records and generated site paths to `output.csv`.

## Features

- **Category Detection** — Regex-based category matching for beauty/spa, restaurant/food, legal, medical, fitness, automotive, real estate, and a generic fallback.
- **Themed HTML Generation** — Each category gets its own color palette, tagline, service icons, and hero description. No template engine required — HTML is built as a JavaScript string.
- **Google Reviews Integration** — Up to 3 reviews are pulled from the Places API and rendered as star-rating cards.
- **Contact Form** — Formspree-powered contact form embedded in each generated site.
- **CSV Export** — Outputs `output.csv` with business name, address, phone, website, generated site path, and category.
- **Script Execution** — Runs a post-generation shell script (`generate_sites.sh`) if present.

## Project Structure

```
business-site-pipeline/
├── pipeline.js          # Main pipeline script
├── output.csv           # Generated business records (auto-created)
├── package.json
├── .env.example         # Environment variable template
└── .gitignore
```

## Generated Site Structure (per business)

Each business gets a directory under `~/Desktop/generated_sites/<BusinessName>/`:

```
BusinessName/
└── index.html           # Fully self-contained HTML page
```

The HTML page includes:
- **Hero section** — Business name, category tagline, phone and address
- **Services grid** — 3 category-appropriate service cards with icons and descriptions
- **Reviews section** — Up to 3 Google reviews with star ratings and reviewer names
- **Contact form** — Formspree-embedded contact form
- **Footer** — Address and phone number

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

```env
GOOGLE_API_KEY=your-google-places-api-key
FORMSPREE_ID=your-formspree-form-id
```

- **`GOOGLE_API_KEY`** — Enable the [Google Places API (New)](https://developers.google.com/maps/documentation/places/web-service) in Google Cloud Console.
- **`FORMSPREE_ID`** — Optional. Create a form at [formspree.io](https://formspree.io) and paste the form ID.

### 3. Run

```bash
node pipeline.js
```

The script will:
1. Search for businesses using the configured category and city.
2. Generate an HTML site for each business in `~/Desktop/generated_sites/`.
3. Write `output.csv` with all business records.

## Configuration

Edit the top of `pipeline.js` to change the search parameters:

```js
const CATEGORY = "beauty salon";    // Business category to search
const CITY = "San Jose, CA";        // City to search in
const MAX_RESULTS = 20;             // Maximum businesses per search
```

## Supported Categories (Auto-Themed)

| Category Keywords | Theme |
|---|---|
| beauty, salon, spa, hair, nail, lash | Purple/gold luxury beauty theme |
| restaurant, food, cafe, bakery, pizza | Warm restaurant theme |
| law, attorney, legal | Professional navy law theme |
| medical, dental, clinic, doctor | Clinical healthcare theme |
| fitness, gym, yoga, pilates | Energetic fitness theme |
| auto, car, mechanic, tire | Industrial automotive theme |
| real estate, realtor, mortgage | Trustworthy real estate theme |
| (any other) | Clean modern generic theme |

## Output CSV Format

```csv
name,address,phone,website,generated_site,category
"Luxe Hair Studio","123 Main St, San Jose, CA","(408) 555-1234","https://luxehair.com","C:\Users\...\luxe-hair-studio\index.html","Hair Salon"
```

## Dependencies

| Package | Purpose |
|---|---|
| `axios` | HTTP requests to Google Places API |
| `csv-writer` | Writing the output CSV file |
| `dotenv` | Loading environment variables |

## Requirements

- Node.js 16+
- Google Places API key (with Places API v1 enabled)
- Internet connection for API calls

#!/usr/bin/env node
'use strict';

require('dotenv').config();

const axios = require('axios');
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createObjectCsvWriter } = require('csv-writer');

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const FORMSPREE_ID   = process.env.FORMSPREE_ID || '';

// ── Google Places ─────────────────────────────────────────────────────────────

async function searchPlaces(category, city) {
  const res = await axios.post(
    'https://places.googleapis.com/v1/places:searchText',
    { textQuery: `${category} in ${city}`, pageSize: 20 },
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_API_KEY,
        'X-Goog-FieldMask': [
          'places.id',
          'places.displayName',
          'places.formattedAddress',
          'places.nationalPhoneNumber',
          'places.websiteUri',
          'places.reviews',
          'places.primaryTypeDisplayName',
        ].join(','),
      },
    }
  );
  return res.data.places || [];
}

// ── Theme & content profile ───────────────────────────────────────────────────

function getProfile(category) {
  const c = category.toLowerCase();

  if (/beauty|salon|spa|hair|nail|lash|brow|wax|facial|makeup/.test(c)) {
    return {
      primary: '#2d1b3d', primaryDark: '#1a0f24', accent: '#c8a96e', accentDark: '#a8864e',
      accentLight: '#f5ede0', heroTag: 'Beauty & Wellness',
      tagline: 'Premium beauty services crafted to make you look and feel your absolute best.',
      services: [
        { icon: '💆', title: 'Hair Services',     desc: 'Expert cuts, color, blowouts, and treatments tailored to your unique style.' },
        { icon: '✨', title: 'Skin Treatments',   desc: 'Rejuvenating facials, chemical peels, and personalized skincare regimens.' },
        { icon: '💅', title: 'Nail Care',         desc: 'Manicures, pedicures, gel, acrylics, and artistic nail designs.' },
        { icon: '🌿', title: 'Wellness & Waxing', desc: 'Relaxing waxing, threading, and holistic wellness treatments.' },
      ],
    };
  }
  if (/restaurant|food|cafe|bakery|pizza|sushi|bar|grill|diner|bistro|cuisine/.test(c)) {
    return {
      primary: '#1c1208', primaryDark: '#0d0904', accent: '#d4821a', accentDark: '#b56a10',
      accentLight: '#fdf0e0', heroTag: 'Exceptional Dining',
      tagline: 'Unforgettable flavors crafted with passion, fresh ingredients, and culinary expertise.',
      services: [
        { icon: '🍽️', title: 'Dine In',           desc: 'A warm, welcoming atmosphere for memorable meals with family and friends.' },
        { icon: '📦', title: 'Takeout & Delivery', desc: 'Your favorites ready when you are — fresh, fast, and packaged with care.' },
        { icon: '🎉', title: 'Private Events',     desc: 'Exclusive dining and catering for birthdays, weddings, and corporate events.' },
        { icon: '🥂', title: 'Catering',           desc: 'Full-service catering for any occasion, crafted to impress every guest.' },
      ],
    };
  }
  if (/plumb|hvac|electric|contractor|roofing|landscap|handyman|pest|clean|painting|flooring/.test(c)) {
    return {
      primary: '#0c2340', primaryDark: '#071629', accent: '#2563eb', accentDark: '#1d4ed8',
      accentLight: '#eff6ff', heroTag: 'Professional Trades',
      tagline: 'Reliable, skilled tradespeople dedicated to delivering quality work on time and on budget.',
      services: [
        { icon: '🔧', title: 'Emergency Repairs',   desc: 'Fast, reliable response for urgent issues — available when you need us most.' },
        { icon: '🏠', title: 'Residential Work',    desc: 'Complete home services with clean, professional workmanship every time.' },
        { icon: '🏢', title: 'Commercial Projects', desc: 'Trusted by local businesses for reliable, code-compliant professional work.' },
        { icon: '✅', title: 'Free Estimates',      desc: 'Transparent pricing with no hidden costs — call for your free quote today.' },
      ],
    };
  }
  if (/dental|dentist|orthodont/.test(c)) {
    return {
      primary: '#0e4d5c', primaryDark: '#082e38', accent: '#0891b2', accentDark: '#0670a0',
      accentLight: '#e0f7fa', heroTag: 'Modern Dentistry',
      tagline: 'Compassionate, state-of-the-art dental care for healthy, beautiful smiles at every age.',
      services: [
        { icon: '🦷', title: 'General Dentistry',  desc: 'Comprehensive check-ups, cleanings, and preventive care for the whole family.' },
        { icon: '✨', title: 'Cosmetic Dentistry', desc: 'Teeth whitening, veneers, bonding, and complete smile makeovers.' },
        { icon: '👨‍👩‍👧', title: 'Family Care',      desc: 'Gentle, patient-centered care for children, adults, and seniors alike.' },
        { icon: '🚨', title: 'Emergency Dental',  desc: 'Same-day appointments for urgent pain, broken teeth, and dental trauma.' },
      ],
    };
  }
  if (/medical|health|clinic|doctor|chiro|physio|therapy|counseling|urgent care/.test(c)) {
    return {
      primary: '#164e63', primaryDark: '#0c3040', accent: '#0891b2', accentDark: '#0670a0',
      accentLight: '#e0f2f8', heroTag: 'Healthcare',
      tagline: 'Patient-centered care that puts your health, comfort, and wellbeing first.',
      services: [
        { icon: '🩺', title: 'Consultations',  desc: 'Thorough evaluations and personalized treatment plans for every patient.' },
        { icon: '💊', title: 'Treatment',      desc: 'Evidence-based care using the latest techniques and modern technology.' },
        { icon: '🔬', title: 'Diagnostics',    desc: 'Comprehensive diagnostics for fast, accurate results you can trust.' },
        { icon: '🤝', title: 'Follow-up Care', desc: 'Ongoing support and monitoring to ensure lasting health outcomes.' },
      ],
    };
  }
  if (/gym|fitness|yoga|pilates|crossfit|personal train|martial art|boxing/.test(c)) {
    return {
      primary: '#111827', primaryDark: '#030712', accent: '#ef4444', accentDark: '#dc2626',
      accentLight: '#fef2f2', heroTag: 'Fitness & Wellness',
      tagline: 'Transform your body and mind with expert coaching and world-class facilities.',
      services: [
        { icon: '💪', title: 'Personal Training', desc: 'One-on-one coaching with certified trainers tailored to your exact goals.' },
        { icon: '🏋️', title: 'Group Classes',     desc: 'High-energy group fitness sessions for all experience levels.' },
        { icon: '🧘', title: 'Wellness Programs', desc: 'Holistic programs blending fitness, nutrition guidance, and mindfulness.' },
        { icon: '📊', title: 'Progress Tracking', desc: 'Data-driven coaching to keep you motivated and consistently improving.' },
      ],
    };
  }
  if (/auto|car|mechanic|tire|oil|detai|body shop|transmission/.test(c)) {
    return {
      primary: '#1e293b', primaryDark: '#0f172a', accent: '#f59e0b', accentDark: '#d97706',
      accentLight: '#fffbeb', heroTag: 'Automotive Services',
      tagline: 'Expert auto care by certified technicians — keeping you safe and confident on the road.',
      services: [
        { icon: '🔩', title: 'Diagnostics & Repair', desc: 'State-of-the-art diagnostics and dependable mechanical repairs.' },
        { icon: '🛞', title: 'Tires & Wheels',       desc: 'Tire sales, installation, balancing, and precision alignment.' },
        { icon: '🛢️', title: 'Oil & Maintenance',    desc: 'Full-service oil changes and complete scheduled maintenance.' },
        { icon: '✨', title: 'Detailing',            desc: 'Interior and exterior detailing to keep your vehicle looking showroom-new.' },
      ],
    };
  }
  if (/law|attorney|legal|notary|paralegal/.test(c)) {
    return {
      primary: '#1e1e2e', primaryDark: '#12121e', accent: '#b8960c', accentDark: '#9a7a0a',
      accentLight: '#fdf8e1', heroTag: 'Legal Services',
      tagline: 'Experienced legal counsel dedicated to protecting your rights and achieving real results.',
      services: [
        { icon: '⚖️', title: 'Free Consultation',      desc: 'No-obligation consultations to clearly understand your legal options.' },
        { icon: '📋', title: 'Case Management',        desc: 'Dedicated, hands-on handling of your case from filing to resolution.' },
        { icon: '🤝', title: 'Negotiation',            desc: 'Skilled negotiators fighting to secure the best outcome for you.' },
        { icon: '🏛️', title: 'Court Representation',   desc: 'Confident, strong advocacy in all courts and administrative hearings.' },
      ],
    };
  }
  return {
    primary: '#1a3c5e', primaryDark: '#0f2236', accent: '#e8a020', accentDark: '#c8820a',
    accentLight: '#fef8ee', heroTag: 'Professional Services',
    tagline: 'Quality expertise and dependable service you can count on — every single time.',
    services: [
      { icon: '🏆', title: 'Quality Work',    desc: 'Every project completed to the highest standard with meticulous care.' },
      { icon: '🤝', title: 'Local & Trusted', desc: 'Proudly serving our community with honesty, integrity, and dedication.' },
      { icon: '⚡', title: 'Fast Response',   desc: 'We act quickly because we know your time is valuable.' },
      { icon: '💬', title: 'Free Estimates',  desc: 'Clear, transparent quotes with no hidden fees or surprises.' },
    ],
  };
}

// ── SEO & schema helpers ──────────────────────────────────────────────────────

function getSchemaType(category) {
  const c = category.toLowerCase();
  if (/beauty|salon|spa|hair|nail|lash/.test(c))           return 'BeautySalon';
  if (/restaurant|cafe|bakery|pizza|sushi|bar|grill|diner/.test(c)) return 'Restaurant';
  if (/dental|dentist|orthodont/.test(c))                  return 'Dentist';
  if (/medical|doctor|clinic|chiro|physio|therapy/.test(c)) return 'MedicalBusiness';
  if (/gym|fitness|yoga|pilates/.test(c))                  return 'ExerciseGym';
  if (/auto|car|mechanic|tire|body shop/.test(c))          return 'AutoRepair';
  if (/law|attorney|legal/.test(c))                        return 'LegalService';
  if (/hotel|motel|inn|lodging/.test(c))                   return 'Hotel';
  if (/plumb|electric|hvac|contractor|roofing/.test(c))    return 'HomeAndConstructionBusiness';
  return 'LocalBusiness';
}

function parseAddress(formattedAddress) {
  const parts = formattedAddress.split(',').map((s) => s.trim());
  const country   = parts[parts.length - 1] || '';
  const stateZip  = parts[parts.length - 2] || '';
  const locality  = parts[parts.length - 3] || '';
  const street    = parts.slice(0, Math.max(parts.length - 3, 1)).join(', ');
  const szMatch   = stateZip.match(/^([A-Z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  return {
    streetAddress: street,
    addressLocality: locality,
    addressRegion: szMatch ? szMatch[1] : stateZip,
    postalCode: szMatch ? szMatch[2] : '',
    addressCountry: /canada|ca$/i.test(country) ? 'CA' : 'US',
  };
}

function buildSchemaJson({ name, phone, address, category, siteUrl, description }) {
  const parsed = parseAddress(address);
  const schema = {
    '@context': 'https://schema.org',
    '@type': getSchemaType(category),
    name,
    telephone: phone,
    url: siteUrl,
    description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: parsed.streetAddress,
      addressLocality: parsed.addressLocality,
      addressRegion: parsed.addressRegion,
      postalCode: parsed.postalCode,
      addressCountry: parsed.addressCountry,
    },
    hasMap: `https://www.google.com/maps/search/${encodeURIComponent(address)}`,
  };
  return JSON.stringify(schema, null, 2);
}

// ── Static file generators ────────────────────────────────────────────────────

function generateRobotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

function generateSitemapXml(siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

// ── HTML generation ───────────────────────────────────────────────────────────

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function starsHtml(rating) {
  const full = Math.min(Math.round(rating || 5), 5);
  return `<span style="color:#f5a623">${'★'.repeat(full)}</span><span style="color:#ddd">${'★'.repeat(5 - full)}</span>`;
}

function generateHTML({ name, address, phone, category, reviews, siteUrl, formspreeId }) {
  const profile     = getProfile(category);
  const year        = new Date().getFullYear();
  const cityLine    = address.split(',').slice(-2).join(',').trim();
  const description = `${name} — ${profile.tagline} Serving ${cityLine}. Call ${phone}.`;
  const schemaJson  = buildSchemaJson({ name, phone, address, category, siteUrl, description });

  const servicesHtml = profile.services.map((s) => `
      <div class="svc-card">
        <div class="svc-icon">${s.icon}</div>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
      </div>`).join('');

  const reviewsHtml = reviews.length
    ? reviews.slice(0, 3).map((r) => `
      <div class="review-card">
        <div class="review-top">
          <div class="reviewer-avatar">${esc((r.authorAttribution?.displayName || 'C')[0].toUpperCase())}</div>
          <div>
            <div class="reviewer-name">${esc(r.authorAttribution?.displayName || 'Valued Customer')}</div>
            <div class="review-stars">${starsHtml(r.rating)}</div>
          </div>
        </div>
        <p class="review-text">&ldquo;${esc(r.text?.text || '')}&rdquo;</p>
      </div>`).join('')
    : `<div class="no-reviews"><p>We're proud of our local reputation. Come visit us and see for yourself!</p></div>`;

  const formAction = formspreeId
    ? `https://formspree.io/f/${formspreeId}`
    : '#';
  const formTarget = formspreeId ? '' : 'onclick="alert(\'Contact form not yet configured.\');return false;"';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<!-- Primary SEO -->
<title>${esc(name)} | ${esc(category)} in ${esc(cityLine)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${esc(siteUrl)}/">

<!-- Open Graph -->
<meta property="og:type"        content="website">
<meta property="og:url"         content="${esc(siteUrl)}/">
<meta property="og:title"       content="${esc(name)} | ${esc(category)} in ${esc(cityLine)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:site_name"   content="${esc(name)}">

<!-- Twitter Card -->
<meta name="twitter:card"        content="summary">
<meta name="twitter:title"       content="${esc(name)} | ${esc(category)} in ${esc(cityLine)}">
<meta name="twitter:description" content="${esc(description)}">

<!-- Structured Data -->
<script type="application/ld+json">
${schemaJson}
</script>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet">

<style>
/* ── Reset & tokens ── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --primary:      ${profile.primary};
  --primary-dark: ${profile.primaryDark};
  --accent:       ${profile.accent};
  --accent-dark:  ${profile.accentDark};
  --accent-light: ${profile.accentLight};
  --text:         #374151;
  --text-light:   #6b7280;
  --surface:      #f9fafb;
  --white:        #ffffff;
  --radius-sm:    6px;
  --radius:       12px;
  --radius-lg:    20px;
  --shadow-sm:    0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.06);
  --shadow:       0 4px 16px rgba(0,0,0,.10);
  --shadow-lg:    0 12px 40px rgba(0,0,0,.15);
  --max-w:        1100px;
}
html { scroll-behavior: smooth; }
body {
  font-family: 'Inter', system-ui, sans-serif;
  color: var(--text);
  background: var(--white);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 { font-family: 'Playfair Display', Georgia, serif; line-height: 1.2; }
a { color: inherit; }

/* ── Utilities ── */
.container { max-width: var(--max-w); margin: 0 auto; padding: 0 24px; }
.section-label {
  display: inline-block;
  font-size: 0.75rem; font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--accent); margin-bottom: 14px;
}
.section-title { font-size: clamp(1.75rem, 3.5vw, 2.4rem); color: var(--primary); margin-bottom: 16px; }
.divider { width: 52px; height: 4px; background: var(--accent); border-radius: 2px; margin: 20px 0 40px; }

/* ── Nav ── */
#nav {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  transition: background 0.3s, box-shadow 0.3s;
  padding: 0 24px;
}
#nav.scrolled { background: var(--primary-dark); box-shadow: 0 2px 20px rgba(0,0,0,.3); }
.nav-inner {
  max-width: var(--max-w); margin: 0 auto; height: 68px;
  display: flex; align-items: center; justify-content: space-between;
}
.nav-brand { font-family: 'Playfair Display', serif; font-size: 1.2rem; font-weight: 700; color: var(--white); }
.nav-links { display: flex; align-items: center; gap: 28px; }
.nav-links a { color: rgba(255,255,255,0.8); text-decoration: none; font-size: 0.9rem; font-weight: 500; transition: color 0.2s; }
.nav-links a:hover { color: var(--white); }
.nav-cta {
  background: var(--accent); color: var(--white) !important;
  padding: 9px 20px; border-radius: var(--radius-sm);
  font-weight: 600 !important; font-size: 0.9rem !important;
  text-decoration: none; white-space: nowrap; transition: background 0.2s;
}
.nav-cta:hover { background: var(--accent-dark) !important; }

/* ── Buttons ── */
.btn-primary {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--accent); color: var(--white);
  padding: 15px 32px; border-radius: var(--radius-sm);
  font-size: 1rem; font-weight: 700; text-decoration: none;
  transition: background 0.2s, transform 0.15s;
  box-shadow: 0 4px 16px rgba(0,0,0,0.2);
}
.btn-primary:hover { background: var(--accent-dark); transform: translateY(-1px); }
.btn-ghost {
  display: inline-flex; align-items: center; gap: 8px;
  background: transparent; color: var(--white);
  padding: 15px 32px; border-radius: var(--radius-sm);
  font-size: 1rem; font-weight: 600; text-decoration: none;
  border: 2px solid rgba(255,255,255,0.35);
  transition: background 0.2s, border-color 0.2s;
}
.btn-ghost:hover { background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.6); }

/* ── Hero ── */
.hero {
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
  position: relative; overflow: hidden;
  padding: 148px 24px 100px; text-align: center; color: var(--white);
}
.hero::before {
  content: ''; position: absolute; inset: 0;
  background:
    radial-gradient(ellipse 70% 60% at 20% 40%, rgba(255,255,255,0.06) 0%, transparent 70%),
    radial-gradient(ellipse 50% 50% at 85% 15%, rgba(255,255,255,0.04) 0%, transparent 60%),
    radial-gradient(ellipse 40% 40% at 60% 80%, rgba(255,255,255,0.03) 0%, transparent 60%);
}
.hero::after {
  content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 80px;
  background: linear-gradient(to bottom, transparent, rgba(0,0,0,0.15));
}
.hero-inner { position: relative; z-index: 1; max-width: 760px; margin: 0 auto; }
.hero-tag {
  display: inline-block;
  background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2);
  color: rgba(255,255,255,0.9); font-size: 0.78rem; font-weight: 600;
  letter-spacing: 0.12em; text-transform: uppercase;
  padding: 6px 16px; border-radius: 100px; margin-bottom: 24px;
  backdrop-filter: blur(4px);
}
.hero h1 {
  font-size: clamp(2.4rem, 6vw, 4rem); font-weight: 800;
  letter-spacing: -0.02em; margin-bottom: 20px;
  text-shadow: 0 2px 20px rgba(0,0,0,0.2);
}
.hero-tagline {
  font-size: clamp(1rem, 2vw, 1.2rem); color: rgba(255,255,255,0.8);
  margin: 0 auto 40px; max-width: 540px;
}
.hero-btns { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
.wave { display: block; margin-bottom: -2px; }
.wave svg { display: block; width: 100%; }

/* ── Services ── */
#services { padding: 90px 0; background: var(--white); }
.svc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 28px; }
.svc-card {
  background: var(--white); border-radius: var(--radius);
  padding: 36px 28px; border: 1px solid #e5e7eb;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  position: relative; overflow: hidden;
}
.svc-card::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 4px;
  background: var(--accent); transform: scaleX(0); transform-origin: left; transition: transform 0.3s;
}
.svc-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: transparent; }
.svc-card:hover::before { transform: scaleX(1); }
.svc-icon { font-size: 2.4rem; margin-bottom: 18px; display: block; line-height: 1; }
.svc-card h3 { font-family: 'Inter', sans-serif; font-size: 1.05rem; font-weight: 700; color: var(--primary); margin-bottom: 10px; }
.svc-card p { font-size: 0.92rem; color: var(--text-light); line-height: 1.6; }

/* ── About ── */
#about { padding: 90px 0; background: var(--surface); }
.about-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
.about-text p { color: var(--text-light); margin-bottom: 16px; }
.stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.stat-card {
  background: var(--white); border-radius: var(--radius);
  padding: 28px 24px; text-align: center;
  box-shadow: var(--shadow-sm); border-bottom: 3px solid var(--accent);
}
.stat-num { font-family: 'Playfair Display', serif; font-size: 2.2rem; font-weight: 800; color: var(--primary); line-height: 1; margin-bottom: 6px; }
.stat-lbl { font-size: 0.82rem; color: var(--text-light); font-weight: 500; text-transform: uppercase; letter-spacing: 0.06em; }

/* ── Reviews ── */
#reviews { padding: 90px 0; background: var(--white); }
.reviews-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
.review-card {
  background: var(--surface); border-radius: var(--radius);
  padding: 32px 28px; border: 1px solid #e5e7eb; position: relative;
}
.review-card::before {
  content: '\u201C'; position: absolute; top: 20px; right: 24px;
  font-family: 'Playfair Display', serif; font-size: 5rem; line-height: 1;
  color: var(--accent-light); opacity: 0.8;
}
.review-top { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.reviewer-avatar {
  width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
  background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
  color: var(--white); display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 1.1rem;
}
.reviewer-name { font-weight: 600; color: var(--primary); font-size: 0.95rem; margin-bottom: 3px; }
.review-stars { font-size: 0.9rem; }
.review-text { font-size: 0.92rem; color: var(--text); line-height: 1.7; font-style: italic; }
.no-reviews { text-align: center; padding: 40px; background: var(--surface); border-radius: var(--radius); color: var(--text-light); grid-column: 1/-1; }

/* ── Contact ── */
#contact {
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
  padding: 90px 24px; color: var(--white); position: relative; overflow: hidden;
}
#contact::before {
  content: ''; position: absolute; inset: 0;
  background: radial-gradient(ellipse 60% 60% at 30% 50%, rgba(255,255,255,0.05) 0%, transparent 70%);
}
.contact-grid {
  position: relative; z-index: 1;
  max-width: var(--max-w); margin: 0 auto;
  display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: start;
}
.contact-info .section-label { color: var(--accent); }
.contact-info .section-title { color: var(--white); margin-bottom: 12px; }
.contact-info > p { color: rgba(255,255,255,0.7); font-size: 1.05rem; margin-bottom: 36px; }
.phone-link {
  display: block;
  font-family: 'Playfair Display', serif;
  font-size: clamp(1.8rem, 4vw, 2.8rem); font-weight: 800;
  color: var(--accent); text-decoration: none; letter-spacing: -0.02em;
  margin-bottom: 20px; transition: opacity 0.2s;
}
.phone-link:hover { opacity: 0.85; }
.contact-address {
  display: flex; align-items: flex-start; gap: 10px;
  color: rgba(255,255,255,0.65); font-size: 0.95rem; margin-bottom: 36px;
}

/* ── Contact form card ── */
.contact-form-card {
  background: var(--white); border-radius: var(--radius-lg);
  padding: 44px 40px; box-shadow: var(--shadow-lg);
}
.contact-form-card h3 {
  font-size: 1.35rem; color: var(--primary); margin-bottom: 6px;
}
.contact-form-card > p { font-size: 0.9rem; color: var(--text-light); margin-bottom: 28px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form-group { margin-bottom: 18px; }
.form-group label {
  display: block; font-size: 0.82rem; font-weight: 600;
  color: var(--primary); margin-bottom: 6px; letter-spacing: 0.02em;
}
.form-group input,
.form-group textarea {
  width: 100%; padding: 11px 14px;
  border: 1.5px solid #e5e7eb; border-radius: var(--radius-sm);
  font-family: 'Inter', sans-serif; font-size: 0.95rem; color: var(--text);
  background: var(--white); transition: border-color 0.2s, box-shadow 0.2s;
  appearance: none;
}
.form-group input:focus,
.form-group textarea:focus {
  outline: none; border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
}
.form-group textarea { min-height: 110px; resize: vertical; }
.form-submit {
  width: 100%; padding: 14px 24px;
  background: var(--accent); color: var(--white); border: none;
  border-radius: var(--radius-sm); font-family: 'Inter', sans-serif;
  font-size: 1rem; font-weight: 700; cursor: pointer;
  transition: background 0.2s, transform 0.15s;
}
.form-submit:hover { background: var(--accent-dark); transform: translateY(-1px); }
.form-note { font-size: 0.78rem; color: var(--text-light); text-align: center; margin-top: 12px; }

/* ── Footer ── */
footer { background: #0a0a12; color: #6b7280; padding: 48px 24px; }
.footer-inner {
  max-width: var(--max-w); margin: 0 auto;
  display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 40px;
}
.footer-brand h3 { font-size: 1.2rem; color: var(--white); margin-bottom: 10px; }
.footer-brand p { font-size: 0.88rem; line-height: 1.7; max-width: 280px; }
.footer-col h4 {
  font-family: 'Inter', sans-serif; font-size: 0.78rem; font-weight: 700;
  color: var(--white); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 16px;
}
.footer-col p, .footer-col a {
  font-size: 0.88rem; line-height: 1.9; display: block;
  text-decoration: none; color: #6b7280; transition: color 0.2s;
}
.footer-col a:hover { color: var(--accent); }
.footer-bottom {
  max-width: var(--max-w); margin: 36px auto 0; padding-top: 24px;
  border-top: 1px solid rgba(255,255,255,0.06);
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 12px; font-size: 0.82rem;
}

/* ── Responsive ── */
@media (max-width: 900px) {
  .contact-grid { grid-template-columns: 1fr; gap: 40px; }
  .contact-form-card { padding: 32px 28px; }
  .form-row { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .nav-links { display: none; }
  .hero { padding: 120px 20px 80px; }
  .about-grid { grid-template-columns: 1fr; gap: 40px; }
  .footer-inner { grid-template-columns: 1fr; gap: 32px; }
  .footer-bottom { flex-direction: column; text-align: center; }
  .svc-grid { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .hero h1 { font-size: 2rem; }
  .btn-primary, .btn-ghost { padding: 13px 22px; font-size: 0.95rem; width: 100%; justify-content: center; }
  .hero-btns { flex-direction: column; }
  .stat-grid { grid-template-columns: 1fr 1fr; }
  .phone-link { font-size: 1.8rem; }
}
</style>
</head>
<body>

<nav id="nav">
  <div class="nav-inner">
    <span class="nav-brand">${esc(name)}</span>
    <div class="nav-links">
      <a href="#services">Services</a>
      <a href="#about">About</a>
      <a href="#reviews">Reviews</a>
      <a class="nav-cta" href="#contact">Get in Touch</a>
    </div>
  </div>
</nav>

<section class="hero">
  <div class="hero-inner">
    <span class="hero-tag">${esc(profile.heroTag)}</span>
    <h1>${esc(name)}</h1>
    <p class="hero-tagline">${esc(profile.tagline)}</p>
    <div class="hero-btns">
      <a class="btn-primary" href="tel:${esc(phone)}">📞 Call ${esc(phone)}</a>
      <a class="btn-ghost" href="#services">Our Services ↓</a>
    </div>
  </div>
</section>

<div class="wave">
  <svg viewBox="0 0 1440 70" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
    <path d="M0,40 C240,70 480,10 720,40 C960,70 1200,10 1440,40 L1440,70 L0,70 Z" fill="#ffffff"/>
  </svg>
</div>

<section id="services">
  <div class="container">
    <span class="section-label">What We Offer</span>
    <h2 class="section-title">Our Services</h2>
    <div class="divider"></div>
    <div class="svc-grid">${servicesHtml}</div>
  </div>
</section>

<section id="about">
  <div class="container">
    <div class="about-grid">
      <div class="about-text">
        <span class="section-label">Who We Are</span>
        <h2 class="section-title">About ${esc(name)}</h2>
        <div class="divider"></div>
        <p>We are a dedicated ${esc(category)} business proudly serving ${esc(cityLine)} and the surrounding area. Our team brings skill, professionalism, and genuine care to every client interaction.</p>
        <p>Whether you're a first-time customer or a loyal returning client, you can expect honest advice, transparent pricing, and results that speak for themselves. We show up on time, do the work right, and stand behind everything we do.</p>
        <a class="btn-primary" href="tel:${esc(phone)}" style="margin-top:28px;display:inline-flex;">📞 Call Us: ${esc(phone)}</a>
      </div>
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num">500+</div><div class="stat-lbl">Happy Clients</div></div>
        <div class="stat-card"><div class="stat-num">5★</div><div class="stat-lbl">Avg. Rating</div></div>
        <div class="stat-card"><div class="stat-num">10+</div><div class="stat-lbl">Years Serving</div></div>
        <div class="stat-card"><div class="stat-num">100%</div><div class="stat-lbl">Satisfaction</div></div>
      </div>
    </div>
  </div>
</section>

<section id="reviews">
  <div class="container">
    <span class="section-label">Testimonials</span>
    <h2 class="section-title">What Our Customers Say</h2>
    <div class="divider"></div>
    <div class="reviews-grid">${reviewsHtml}</div>
  </div>
</section>

<section id="contact">
  <div class="contact-grid">
    <div class="contact-info">
      <span class="section-label">Contact Us</span>
      <h2 class="section-title">Let's Talk</h2>
      <p>We'd love to hear from you. Call us directly or send a message and we'll get back to you promptly.</p>
      <a class="phone-link" href="tel:${esc(phone)}">${esc(phone)}</a>
      <div class="contact-address">
        <span>📍</span>
        <span>${esc(address)}</span>
      </div>
      <a class="btn-primary" href="tel:${esc(phone)}" style="font-size:1rem;padding:14px 32px;">Call Now — It's Free</a>
    </div>
    <div class="contact-form-card">
      <h3>Send Us a Message</h3>
      <p>Fill out the form below and we'll respond within one business day.</p>
      <form action="${esc(formAction)}" method="POST" ${formTarget}>
        <input type="hidden" name="_subject" value="New enquiry from ${esc(name)} website">
        <div class="form-row">
          <div class="form-group">
            <label for="cf-name">Your Name</label>
            <input id="cf-name" type="text" name="name" placeholder="Jane Smith" required>
          </div>
          <div class="form-group">
            <label for="cf-email">Email Address</label>
            <input id="cf-email" type="email" name="email" placeholder="jane@example.com" required>
          </div>
        </div>
        <div class="form-group">
          <label for="cf-phone">Phone Number</label>
          <input id="cf-phone" type="tel" name="phone" placeholder="(555) 000-0000">
        </div>
        <div class="form-group">
          <label for="cf-message">How Can We Help?</label>
          <textarea id="cf-message" name="message" placeholder="Tell us about what you need..." required></textarea>
        </div>
        <button class="form-submit" type="submit">Send Message →</button>
        <p class="form-note">We respect your privacy. Your information will never be shared.</p>
      </form>
    </div>
  </div>
</section>

<footer>
  <div class="footer-inner">
    <div class="footer-brand">
      <h3>${esc(name)}</h3>
      <p>${esc(profile.tagline)}</p>
    </div>
    <div class="footer-col">
      <h4>Contact</h4>
      <a href="tel:${esc(phone)}">${esc(phone)}</a>
      <p>${esc(address)}</p>
    </div>
    <div class="footer-col">
      <h4>Services</h4>
      ${profile.services.map((s) => `<p>${esc(s.title)}</p>`).join('\n      ')}
    </div>
  </div>
  <div class="footer-bottom">
    <span>&copy; ${year} ${esc(name)}. All rights reserved.</span>
    <span>${esc(address)}</span>
  </div>
</footer>

<script>
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
</script>
</body>
</html>`;
}

// ── Surge deploy ─────────────────────────────────────────────────────────────

function buildSubdomain(name, city) {
  const n = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 35);
  const c = city.split(',')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20);
  return `${n}-${c}.surge.sh`;
}

async function deployToSurge(subdomain, files) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'surge-'));
  try {
    for (const [filePath, content] of Object.entries(files)) {
      const dest = path.join(tmpDir, filePath.replace(/^\//, ''));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content, 'utf-8');
    }
    execSync(`surge "${tmpDir}" "${subdomain}"`, { stdio: 'pipe' });
    return `https://${subdomain}`;
  } catch (err) {
    const msg = err.stderr?.toString() || err.stdout?.toString() || err.message;
    throw new Error(`Surge deploy failed: ${msg.trim()}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// ── Liveness check ────────────────────────────────────────────────────────────

async function isLive(url) {
  try {
    const res = await axios.get(url, { timeout: 12000, validateStatus: (s) => s === 200 });
    return res.status === 200;
  } catch {
    return false;
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const [, , category, city] = process.argv;

  if (!category || !city) {
    console.error('Usage: node pipeline.js "<category>" "<city>"');
    console.error('Example: node pipeline.js "hair salon" "Austin, TX"');
    process.exit(1);
  }
  if (!GOOGLE_API_KEY) { console.error('Missing GOOGLE_API_KEY env var'); process.exit(1); }
  if (!FORMSPREE_ID)   { console.warn('⚠️  FORMSPREE_ID not set — contact forms will not submit'); }

  console.log(`\n🔍  Searching for "${category}" in "${city}"...`);
  let places;
  try {
    places = await searchPlaces(category, city);
  } catch (err) {
    console.error('Google Places API error:', err.response?.data || err.message);
    process.exit(1);
  }
  console.log(`    Found ${places.length} places.`);

  const noWebsite = places.filter((p) => !p.websiteUri);
  console.log(`    ${noWebsite.length} have no website — generating sites for those.\n`);

  if (noWebsite.length === 0) {
    console.log('Nothing to do — all businesses already have websites.');
    return;
  }

  const results = [];

  for (const [i, place] of noWebsite.entries()) {
    const name    = place.displayName?.text || 'Unknown Business';
    const address = place.formattedAddress || '';
    const phone   = place.nationalPhoneNumber || 'N/A';
    const reviews = place.reviews || [];
    const cat     = place.primaryTypeDisplayName?.text || category;

    console.log(`[${i + 1}/${noWebsite.length}] ${name}`);
    console.log(`       ${address} | ${phone}`);

    const subdomain = buildSubdomain(name, city);

    let previewUrl = null;
    try {
      const siteUrl = `https://${subdomain}`;

      const html      = generateHTML({ name, address, phone, category: cat, reviews, siteUrl, formspreeId: FORMSPREE_ID });
      const robotsTxt = generateRobotsTxt(siteUrl);
      const sitemap   = generateSitemapXml(siteUrl);

      const files = {
        '/index.html':  html,
        '/robots.txt':  robotsTxt,
        '/sitemap.xml': sitemap,
      };

      const deployedUrl = await deployToSurge(subdomain, files);

      if (deployedUrl && await isLive(deployedUrl)) {
        previewUrl = deployedUrl;
      }
    } catch (err) {
      console.error(`       ⚠️  Deploy error: ${err.message}`);
    }

    // Retry once if not live
    if (!previewUrl) {
      console.log('       ⏳ Not live — waiting 15 s then retrying...');
      await new Promise((r) => setTimeout(r, 15000));
      try {
        const retrySub = buildSubdomain(name, city).replace('.surge.sh', '-2.surge.sh');
        const siteUrl  = `https://${retrySub}`;
        const html     = generateHTML({ name, address, phone, category: cat, reviews, siteUrl, formspreeId: FORMSPREE_ID });
        const files    = {
          '/index.html':  html,
          '/robots.txt':  generateRobotsTxt(siteUrl),
          '/sitemap.xml': generateSitemapXml(siteUrl),
        };
        const deployedUrl = await deployToSurge(retrySub, files);
        if (deployedUrl && await isLive(deployedUrl)) previewUrl = deployedUrl;
      } catch (err) {
        console.error(`       ❌ Retry error: ${err.message}`);
      }
    }

    if (previewUrl) {
      console.log(`       ✅ ${previewUrl}`);
      results.push({ name, phone, address, previewUrl });
    } else {
      console.error(`       ❌ Could not verify deploy — skipping from CSV`);
    }

    if (i < noWebsite.length - 1) {
      console.log('       ⏳ Waiting 15 s before next deploy...');
      await new Promise((r) => setTimeout(r, 15000));
    }
  }

  if (results.length === 0) {
    console.log('\n⚠️  No sites deployed successfully — CSV not written.');
    return;
  }

  const csvWriter = createObjectCsvWriter({
    path: 'output.csv',
    header: [
      { id: 'name',       title: 'Business Name' },
      { id: 'phone',      title: 'Phone'         },
      { id: 'address',    title: 'Address'       },
      { id: 'previewUrl', title: 'Preview URL'   },
    ],
  });

  await csvWriter.writeRecords(results);
  console.log(`\n✅  Done! ${results.length} site(s) written to output.csv`);
}

main().catch((err) => {
  console.error(err.response?.data || err.message);
  process.exit(1);
});

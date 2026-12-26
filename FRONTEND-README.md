# Veloce Car Rental — Pug Frontend

## What's included
- Responsive Pug pages: home, car catalogue, car details, login, signup, bookings, payment success/cancel.
- Premium dark-navy / warm-gold visual theme.
- Added a custom Veloce SVG wordmark and a local hero car image.
- Car photo fallbacks are selected by category (economy, sedan, SUV, luxury); uploaded car photos remain supported.
- Existing API endpoints remain available.
- Server-rendered login/signup and booking flows use the existing JWT cookie.
- Secure Stripe Checkout is started through the existing booking checkout-session endpoint.

## Run
1. Keep your existing `config.env` in the project root (it is not included in this archive).
2. Install dependencies: `npm install`
3. Start: `npm run dev`
4. Open the port printed by the server (default `3000`).

## Car images
Uploaded car images are saved in `public/img/cars` and displayed from `/img/cars/<filename>`.
The car API expects the multipart field name `images` (up to 5 images).

## Notes
- Payment verification uses the existing `/api/v1/bookings/verify-payment` endpoint.
- Stripe Checkout still requires valid Stripe environment variables and a working HTTPS/public callback URL in production.
- The database must contain car records with a valid `pricePerDay`, `category`, and other required fields to populate the catalogue.

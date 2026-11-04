# Deci

### Life is too short to spend it deciding.

Deci is a mobile app prototype that helps people choose what to do next. Give it a little context about your day, and it recommends a place or a short itinerary using local place data, location, and weather.

**Status: working prototype, not publicly released.** This repository showcases the implementation, interface, and product decisions behind the project.

## See the experience

| Home | Preferences | Itinerary |
| --- | --- | --- |
| <img src="deci.Home%20screen.png" alt="Deci home screen with local weather and Decide for me button" width="240"> | <img src="deci.Preference%20flow.png" alt="Deci preference screen with company, time, budget, and mood options" width="240"> | <img src="deci.Itinerary%20result.png" alt="Deci four-stop food itinerary with places and estimated durations" width="240"> |
| Start with one clear action. | Provide context for the recommendation. | Review a plan and choose where to start. |

Screenshots from the prototype. Places, availability, and opening hours shown are examples from the captured session.

## Why I built it

Choosing something to do can become its own task: browsing places, comparing options, checking opening hours, and working out what fits the day. I built Deci to explore a simpler experience: a few inputs followed by a concrete suggestion.

The project brings together product thinking and AI-assisted development, from defining the experience to implementing a working mobile prototype.

## How it works

1. Open a home screen with local weather and imagery that responds to time of day and conditions.
2. Choose company, available time, budget, search radius, and mood.
3. Request a recommendation based on nearby place data.
4. Review a suggested place or multi-stop itinerary, then open its destination links.

## What is implemented

- **Preference flow:** Solo, Couple, Friends, or Family; short outings through full-day plans; budget, radius, and mood controls.
- **Place discovery:** Google Places searches, normalized place records, photos, and opening-hours information.
- **Recommendation logic:** Rules and scoring that consider price, distance, ratings, opening status, and weather.
- **Itinerary presentation:** Single-place recommendations and multi-stop plans with estimated durations.
- **Local context:** Foreground location permissions, current-position retrieval, and Open-Meteo weather.
- **Adaptive imagery:** Optional Pexels imagery with local image fallbacks.

## Product decisions and tradeoffs

**Reduce decision effort.** The interface leads toward a recommendation instead of asking the user to work through a long results feed. Whether this improves decision speed still needs user testing.

**Make constraints explicit.** Budget and radius guide the search, while closing times help filter candidates against estimated visit durations.

**Handle food prices more strictly.** Paid food searches use exact price buckets. Non-food activities allow more missing price information to improve coverage, with the tradeoff that affordability is less certain.

**Keep recommendation logic inspectable.** The engine uses filtering and scoring, with randomization among food candidates. This makes its behavior easier to inspect and refine as the prototype evolves.

## AI-assisted development

I developed Deci with AI assistance to turn a product idea into a working prototype. AI supported implementation and iteration; this repository presents the resulting code alongside the experience and product tradeoffs.

The distinction matters: **AI assisted the development process; the app's recommendation engine is rule-based.** It does not call a language model at runtime.

## Technology

React Native · Expo · Expo Router · TypeScript · Google Places · Open-Meteo · Pexels · SVG assets

Dependency versions are recorded in [package.json](package.json) and [package-lock.json](package-lock.json).

## Code guide

| Area | File |
| --- | --- |
| Home and environment-driven presentation | [index.tsx](src/app/index.tsx) |
| Preference selection and request flow | [decide.tsx](src/app/decide.tsx) |
| Recommendation presentation | [recommendation.tsx](src/app/recommendation.tsx) |
| Filtering, scoring, and plan construction | [recommendation.ts](src/services/recommendation.ts) |
| Google Places integration | [places.ts](src/services/places.ts) |
| Location and weather | [location.ts](src/services/location.ts), [weather.ts](src/services/weather.ts) |
| Image selection | [heroImage.ts](src/services/heroImage.ts), [heroes.ts](src/constants/heroes.ts) |

## Run locally

This repository contains developer source, not a packaged consumer app.

1. Install a Node.js version compatible with the Expo version in package.json.
2. Install the locked dependencies with `npm ci`.
3. Create a local `.env` file and set `EXPO_PUBLIC_GOOGLE_PLACES_API_KEY` to your own Google Places API key. Optionally set `EXPO_PUBLIC_PEXELS_API_KEY` for Pexels imagery. Do not upload your `.env` file or credentials to GitHub.
4. Start Expo with `npm start`. Platform scripts are `npm run ios`, `npm run android`, and `npm run web`; each requires the corresponding development environment.
5. Allow foreground location access when testing the location-dependent flow.
6. Run `npx tsc --noEmit` to check TypeScript.

Google Places requires an appropriately configured Google project and may incur charges. Public Expo environment variables are included in the client bundle; a production release needs a deliberate API access and credential design.

## Validation and next steps

TypeScript compilation passed during repository preparation using the existing development dependencies. A fresh dependency installation, live API requests, and full device compatibility were not revalidated in that check. The screenshots document the prototype interface, not comprehensive platform testing.

Priorities for the next iteration:

- Test recommendation quality with users and evaluate whether Deci reduces decision effort.
- Validate how each preference affects results, including company selection, which is collected but has not been established as a ranking factor.
- Improve duration estimates and handling of missing prices or opening hours. Unknown prices do not guarantee a free activity; free-food matches need availability and eligibility verification.
- Add automated behavioral tests, accessibility review, and broader device testing.
- Prepare production API access and confirm image licensing before a public release.

Deci has no public release or measured adoption results yet. Recommendation quality depends on external data coverage and freshness.

## Further reading

[Product case study](docs/CASE_STUDY.md) · [Architecture](docs/ARCHITECTURE.md) · [Validation record](docs/VALIDATION.md)

## License and assets

The original Expo MIT notice is preserved in [LICENSE](LICENSE). Third-party images and service content have separate rights and attribution requirements; the code license does not establish redistribution rights for those assets.

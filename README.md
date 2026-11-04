# Deci
### Life is too short to spend it deciding.

Deci is a mobile app prototype that helps people choose what to do next. Instead of starting with a long list of places, a user specifies their situation and receives a recommendation or a short itinerary.

**Status: working prototype, not publicly released.** This repository presents the source and product thinking; it is not an app-store release. The owner reports that the prototype works. This portfolio preparation verified TypeScript compilation, but did not complete a live API or device test.

## The experience
1. Open a home screen with imagery that responds to time of day and weather.
2. Choose company, available time, budget, search radius, and mood.
3. Request a recommendation based on local place data.
4. Review the proposed place or plan and open its external destination links.

## Implemented in the source
- Preference controls: Solo, Couple, Friends, Family; 1–2 hours, Half day, Full day; Free through $$$; 5, 15, or 30 miles; Food, Explore, Relax, Active, or Surprise me.
- Google Places searches, normalized place records, photos, and opening-hours information.
- Rule-based candidate filtering and scoring using price, distance, ratings, opening status, and weather.
- Exact price buckets for paid food searches, with more permissive handling of missing prices for non-food activities.
- Single-place and multi-stop plan structures, including estimated durations.
- Location permission requests and current-position retrieval.
- Open-Meteo weather context and optional Pexels hero imagery with local image fallbacks.

A displayed preference does not necessarily mean it changes ranking. For example, the company selection is collected, but its effect on recommendation quality needs further validation.

## Product decisions worth inspecting
**Reduce the number of choices.** The interface leads toward one recommendation rather than an endless results feed.

**Make constraints explicit.** Budget and radius are inputs to the search, and closing times help filter candidates against estimated duration.

**Treat food differently.** Food prices use strict buckets; unknown non-food prices are handled more permissively because activity pricing is less consistent. This improves coverage but introduces uncertainty.

**Keep the logic inspectable.** The engine uses rules and scoring, with randomization among food candidates. It does not call a language model.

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

## Technology
React Native, Expo, Expo Router, TypeScript, Google Places, Open-Meteo, Pexels, and SVG assets. Exact dependency versions are recorded in package.json and package-lock.json.

## Development setup
This is source for developers, not a packaged consumer download.

1. Install the Node.js version supported by the Expo version in package.json.
2. Install the locked dependencies with `npm ci`.
3. Copy `.env.example` to `.env` and configure your own service keys.
4. Start the project with `npm start`; use `npm run ios`, `npm run android`, or `npm run web` for the target platform.
5. Allow foreground location access when testing the location-dependent workflow.
6. Run `npx tsc --noEmit` to check TypeScript.

Fresh dependency installation and current device compatibility have not been verified in this portfolio preparation. Live Places requests require an appropriately configured Google project and may incur service charges.

## AI-assisted development
This project was developed with AI assistance. The portfolio distinguishes the product decisions and iterative review from generated implementation assistance. The current runtime recommendation engine is rule-based; no LLM integration is claimed. A detailed prompt history and authorship breakdown are not included because they were not available for verification.

## Current limitations
- No public release or measured user-adoption results.
- Duration estimates are heuristics, not measured travel or visit times.
- Missing prices or opening hours can produce uncertain matches; a missing price does not establish that an activity is free.
- Free-food search matches require verification of availability and eligibility.
- Quality depends on external data freshness and coverage.
- Client-side public environment variables are exposed in app bundles. Production API access needs a deliberate credential and backend design.
- Automated behavioral tests, accessibility review, and full platform testing remain future work.

## Screenshots
Screenshots of the running app are pending. No generated mockups are presented as application screenshots. See [capture requirements](docs/SCREENSHOTS.md).

## Further reading
[Product case study](docs/CASE_STUDY.md) · [Architecture](docs/ARCHITECTURE.md) · [Validation record](docs/VALIDATION.md)

## License and assets
The original Expo MIT notice is preserved in LICENSE. Third-party images and service content have separate rights and attribution requirements. Asset provenance should be confirmed before public publication; this portfolio preparation does not establish redistribution rights for every bundled image.

# Architecture

The Expo Router screens coordinate the experience. The home screen requests location, fetches weather, derives environmental context, and selects local or remote imagery. The preference screen builds a recommendation context. The recommendation service queries Places, normalizes candidates, applies constraints, scores candidates, and constructs a plan. The result screen displays the plan and external links.

| Layer | Responsibility |
| --- | --- |
| Screens | Navigation, preferences, loading state, result presentation |
| Recommendation service | Candidate filtering, scores, food randomization, plan assembly |
| Places service | Search requests, typed response normalization, photo handling |
| Location/weather services | Coordinates and environmental context |
| Theme/image services | Context-sensitive visuals and fallbacks |

No separate backend, model training pipeline, or LLM service is claimed. Public environment variables are client-visible configuration. Before production distribution, revisit API credential handling, request limits, and privacy behavior.

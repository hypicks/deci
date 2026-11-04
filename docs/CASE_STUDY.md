# Deci: from browsing to a decision

## Problem and hypothesis
Finding somewhere to eat or something to do often involves comparing many options. Deci explores whether a short preference flow followed by a focused recommendation can reduce that effort. This is a product hypothesis, not a measured outcome.

## Scope
The prototype connects a mobile interface to location, weather, imagery, and local place services. Its core flow is home → preferences → recommendation. The source supports both single-place recommendations and itinerary structures.

## Decisions reflected in the implementation
| Decision | Benefit | Tradeoff |
| --- | --- | --- |
| One primary recommendation | Less comparison in the final experience | Recommendation quality matters more |
| Exact paid-food price buckets | Avoids drifting into a higher budget category | Excludes places with unknown prices |
| Permissive non-food price handling | Maintains candidate coverage | Cannot guarantee cost |
| Weather penalties for outdoor places | Adds situational relevance | Broad type-based rules can misclassify suitability |
| Estimated durations and closing checks | Avoids some impractical plans | Does not establish real travel or visit duration |
| Randomization among food candidates | Adds variety | Results are not purely sorted by score |

## AI proficiency demonstrated
The project is an example of AI-assisted software development. Credible discussion should focus on how requirements became working code, how outputs were reviewed, and which decisions were revised. A runtime LLM or measured AI quality gain is not claimed.

## Evidence and outcome
The owner reports a working prototype. Source inspection confirms the implemented flows and service integration code. TypeScript compilation passed during portfolio preparation on November 4, 2026. Live service and device behavior were not independently verified in that session.

## Proposed next evaluation
Observe whether people can complete the preference flow, whether they accept the first recommendation, and how often suggestions violate budget, opening-hours, or distance expectations. Compare time to decision with their existing process. These are proposed measures, not collected results.

## Next improvements
Prioritize reproducible sample scenarios, behavioral tests for constraints, clearer handling of missing data, and a production credential design. Then validate recommendation usefulness with users before widening the feature set.

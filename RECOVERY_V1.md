# KONTU — FULL SOURCE RECOVERY V1.0
Status: PARTIAL / SOURCE HOLD. Target: https://kontu.io/. Repository: amediateam/web_design_07. 
## Observed
Public rendered text on 2026-12-15: home marketing page, budget example, five product feature sections (planning, sharing, project budgets, breakdown, multiple currencies), FAQ, free/premium and billing period selector, footer. Observed hrefs: https://app.kontu.io/signin, https://app.kontu.io/signup, https://app.kontu.io/signup?plan=monthly, https://kontu.io/privacy, https://kontu.io/terms. The destination pages were not retrieved. Public homepage monthly display $2.69. No authenticated behavior observed.
## Acquisition
Local curl failed DNS resolution for kontu.io. Rendered web text does not expose raw HTML or bundle bytes. No valid map, bundle, framework, original module names or lazy route proven yet. The audit script checks HTML script/link references, HTTP SourceMap/X-SourceMap, inline and external sourceMappingURL, conventional .map suffix, literal module imports and stylesheet imports. It limits collection to same-origin public GETs and logs metadata, not source bytes. HTML fallback is not a valid map. Literal import extraction is incomplete (not an AST or runtime capture).
## Mapping
See evidence/module-map.csv. All names are proposed, not recovered. No original API, auth, router or data contract reconstructed. Marketing navigation anchors are inferred; external links are observed. Pricing other than monthly, consent and animations remain HOLD. Local demo uses synthetic data only. No false success gates.
## Gates
- HTTP acquisition, source map validation, original framework, module graph, runtime parity, visual parity: HOLD until actual evidence.
- Scaffold: independent approximation; CI build/test result must be checked on Actions.
- No deployment. Public repository: do not publish third-party source/maps/assets or credentials without rights review.

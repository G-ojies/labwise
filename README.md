# Labwise

Take a photo of a lab result and get it explained in plain English or Nigerian Pidgin.

Most people in Nigeria collect their own lab results, often from a lab with no doctor on site, and read them alone. A Widal titre of 1:160 gets read as "I have typhoid". A potassium of 6.6 sits on the paper with nothing to show that it is dangerous. Labwise reads the result, checks every value, and explains what it means and when to get help.

## How it works

```
photo ──► AI reads the table ──► YOU confirm every value ──► rule engine decides ──► AI explains ──► safety check ──► you
          (vision model)          (editable table)          low / high / urgent      (plain words)   (drops unsafe text)
```

**Rules decide, AI explains.** Whether a value is low, high or urgent is decided by `lib/engine.js`, plain code with tests:

- 53 tests in `lib/catalog.js`: full blood count, malaria parasite, Widal, blood sugar and HbA1c, kidney function, electrolytes, liver function, lipids, urinalysis, genotype, blood group, thyroid, PSA, plus HIV, hepatitis B and C and syphilis screens.
- Unit handling covers the spellings found on real reports (`x10^9/L`, `/mm3`, `cells/uL`, `mg/dL` against `mmol/L`, `L/L` against `%`). When a unit is missing, it is worked out from what a human result can be: a WBC of 6,500 is cells/uL.
- **The lab's own printed range is used when it can be read** and looks sane, and the card says which range was used.
- Panic values (for example potassium above 6.2, haemoglobin below 7, glucose below 2.8) turn the whole page into a "go to a hospital today" alert. The alert comes from the engine, not the AI.
- A value that no human could have is shown as "check this was read correctly", not flagged.

**The AI only does two jobs.** It reads the photo into a table, which the user checks and can edit before anything else happens, and it turns the engine's verdicts into plain words.

**Every AI sentence passes a safety check** (`lib/check.js`) before it is shown. The check drops any sentence that:

- contradicts the engine's verdict, for example calling a low result "normal" or "e dey normal";
- names a medicine or a dose ("Coartem", "200 mg twice a day");
- diagnoses ("you have typhoid").

If nothing safe is left, reviewed fixed text is shown instead. The page says how many sentences were removed.

**Some results never go to the AI.** HIV, hepatitis and syphilis screens get fixed, reviewed wording that stresses confirmatory testing and counselling. Genotype, blood group and pregnancy tests are fully covered by fixed text.

**Nigerian context is built in.** For example:

- Widal titres below 1:160 are common in healthy people. A raised titre "cannot diagnose typhoid on its own".
- Benign ethnic neutropenia is mentioned for low white cells.
- Sickle cell genotypes make HbA1c unreliable.
- Malaria with low platelets is a common pairing.

**Privacy.** The photo is shrunk in the browser and read once, and it is never stored. The extraction prompt forbids returning names, phone numbers or lab numbers.

**Works without AI.** If the model is down or rate-limited, the engine still runs in the browser and shows every verdict with fixed explanations.

## Run it

Needs Node 20+ and an API key for any OpenAI-compatible host. Groq's free tier is the default.

```bash
LLM_API_KEY=... node server.js      # http://localhost:8090
npm test                            # 32 tests: engine + safety check
node scripts/make-samples.mjs       # rebuild the sample report images (Chrome + ImageMagick)
```

Optional settings:

| Variable | Default |
|---|---|
| `LLM_BASE_URL` | `https://api.groq.com/openai/v1` |
| `LLM_VISION_MODELS` | `qwen/qwen3.8-27b` |
| `LLM_TEXT_MODELS` | `openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b` (tried in order) |
| `RATE_LIMIT` | requests per IP per 10 minutes, default 30 |

To deploy on Vercel, deploy the folder as is: static files, plus `api/` as functions. Set `LLM_API_KEY` in the project's environment variables.

## Files

| Path | What |
|---|---|
| `lib/catalog.js` | tests, aliases, units, reference ranges, panic values, plain-language causes |
| `lib/engine.js` | matching, unit conversion, range parsing, verdicts, overall urgency |
| `lib/check.js` | safety check on AI text, fixed fallback text |
| `lib/llm.js` | OpenAI-compatible client with a model fallback chain and a short 429 retry |
| `api/extract.js` | photo or pasted text to rows |
| `api/explain.js` | rows to verdicts plus a checked explanation |
| `index.html`, `assets/app.js`, `style.css` | the web app (no build step) |
| `samples/` | three made-up reports, clearly marked as samples |

## Limits

Ranges are typical adult values. Children's and pregnancy ranges differ, and the page says so when an age under 18 or a pregnancy is entered. Labwise is a learning tool, not a doctor, and it says so on every result.

## Licence

MIT

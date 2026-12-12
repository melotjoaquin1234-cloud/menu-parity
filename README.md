# Menu Parity

**Would you print the English menu if both proofs add up to €40?** The large soup is €7.25 in Spanish and €4.50 in English. Its small portion has the opposite error. The line count, total and even the sorted list of amounts agree.

Open [review.html](review.html) locally to try ten fictional cases in English or Spanish. The first example marks both prices. Click an amount to select its source line. Load [the corrected English CSV](examples/en.csv) in the English panel to clear both flags. This standalone file works offline. Save the CSV report before closing it.

## What the pack adds

A reviewer can ask for **swapped soup portions** and recover the exact three lists behind the decision, plus the rules that say when a correction is justified. Five short rules and ten tickets share one Knolo image. Each ticket contains the original input blocks. Expected answers stay outside the pack.

| Ticket | Observation | Decision |
| --- | --- | --- |
| [swapped](proof/receipts/ticket-swapped.json) | All three lists total €40.00. Four of six keys match. | HOLD. English line 3 should be 725 cents and line 4 should be 450 cents. |
| [mirror](proof/receipts/ticket-mirror.json) | Both copies total €39.50. No tariff supplied. | ALIGNED. Their agreement cannot establish the latest price. |
| [stale](proof/receipts/ticket-stale.json) | Same two lists, now with the €40.00 tariff. | HOLD. Both copies of item R4, portion U, need review. |
| [collision](proof/receipts/ticket-collision.json) | Two large portions and no small portion. Totals still agree. | HOLD. Resolve the duplicate before changing prices. |
| [mislabelled](proof/receipts/ticket-mislabelled.json) | A wrong name on a correctly keyed price. | MATCH for prices. A person still needs to check wording and ingredients. |

## Reproduce the evidence

Tested on Node.js 24.18.0. Use a fresh checkout with development dependencies. Only installation needs registry access.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify
npm run replay
```

* **Verify** rebuilds the image and policy in a fresh directory, compares their bytes, mounts the release via `@knolo/mcp` over stdio and checks every released bundle with the CLI. It fetches each object at the pinned root, checks its source and digest, parses the retrieved rows and compares the decision with [explicit expectations](scripts/spec.mjs). It also rejects a valid object from the wrong ticket.
* **Replay** runs 15 fresh searches, gets their top results, exports caller-redacted receipts, verifies them and produces citations. Receipts have new IDs. Runs are isolated in `.runs/` and leave the release unchanged. No model or remote search service is needed.

[Release manifest](proof/manifest.json) · [All queries, decisions and exact CLI outputs](proof/results.json) · [One receipt walkthrough](EVIDENCE.md)

```text
sha256     aef80047e6d1c84f81b6ee4556607aca0c7a071f5fc240ce660a3a27844fa57b
stateRoot  sha256-ba11b5960953218251fc9c1defc07851950082edefbcbbaa242801cd57d35388
```

A verified receipt ties the query to returned evidence. It cannot certify that a tariff is current, the rows were transcribed correctly, or a translation is safe to print.

## Use your own prices

Use the browser or `node scripts/check.mjs examples/es.csv examples/en.csv examples/approved.csv`. Omit the third file if there is no approved tariff. The CLI writes JSON and returns 2 for HOLD or INVALID. Keep private menus outside the example files and pack. Issue details and exported reports can contain source data.

The [input format](pack/format.md) uses code, shared portion, dish and euro price. Preserve leading zeros. Each code and portion pair must occur exactly once in each file. The [money rules](pack/money.md) reject ambiguous precision. See also [identity](pack/identity.md), [price authority](pack/authority.md) and [limits](pack/boundaries.md).

`npm run demo` prints all ten decisions. `npm run web` regenerates the standalone file. `npm run build` refreshes the pack, policy and manifest from the fixtures. Changing a rule or fixture requires a new release and matching receipts.

## Origin

OpenAI Codex generated the code, sample data and documentation and ran the tests. The restaurant and prices are fictional. The build reads only the five specified rules and ten generated tickets. Skills, memory and transcripts are excluded.

The project, sample data and pack are offered under [Apache-2.0](LICENSE). Dependencies are installed separately under their own licenses. Built for [Knolo Challenge, lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).

# Check one decision

The [released result](proof/results.json) for `ticket-swapped` uses the query `swapped soup portions`. The top result was `sha256-3fe5bff75e85c811b21bc50b7539e50f3008a36bc546ea22dfe7f6f318af9d81` in `menu/ticket-swapped.md`. The [identity](proof/receipts/identity.json) and [authority](proof/receipts/authority.json) receipts supply the supporting rules.

After installing from the lockfile, run the two commands below from this project directory. Output is shown as parsed JSON from the release run.

## Verify the exported bundle

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/receipts/ticket-swapped.json --pack proof/menu.v5
```

```json
{
  "ok": true,
  "version": "knolo-receipt-bundle-v1",
  "type": "openclaw-knolo-query-v1",
  "receiptId": "qr_ec82ebf742b14cc69b4cf96b",
  "byteSha256": "aef80047e6d1c84f81b6ee4556607aca0c7a071f5fc240ce660a3a27844fa57b",
  "stateRoot": "sha256-ba11b5960953218251fc9c1defc07851950082edefbcbbaa242801cd57d35388",
  "principal": "box:reader",
  "redactedCaller": true,
  "integrity": "record-and-replay",
  "decision": "allow"
}
```

## Cite the same bytes

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/receipts/ticket-swapped.json --pack proof/menu.v5
```

```json
{
  "version": "knolo-verified-answer-v1",
  "bundleSha256": "sha256-b9ae02e50597f84d087ee1bb04603bf83879b010f72744c7a6207d91b2d588b7",
  "pack": {
    "byteSha256": "aef80047e6d1c84f81b6ee4556607aca0c7a071f5fc240ce660a3a27844fa57b",
    "stateRoot": "sha256-ba11b5960953218251fc9c1defc07851950082edefbcbbaa242801cd57d35388"
  }
}
```

## Read the rows separately

The policy allowed the read. The price comparison still returns HOLD. Line numbers start at 1 for the header inside each block.

| Code | Portion | Spanish | English | Approved | Action |
| --- | --- | --- | --- | --- | --- |
| L2 | L | €7.25 | €4.50 | €7.25 | Check English line 3 |
| L2 | S | €4.50 | €7.25 | €4.50 | Check English line 4 |

For the complete chain, `npm run verify` fetches the ticket from the image and recomputes this answer. `npm run replay` reissues the query and runs `receipt export` with `--redact` before calling verify and cite on the new bundle.

The workflow follows the Knolo guides for [sharing a pack](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [exporting a receipt](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [citing an answer](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md).

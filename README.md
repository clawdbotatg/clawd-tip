# 💸 CLAWD Tip

Onchain tipping with $CLAWD. Send tips with messages. 5% burned on every tip.

![CLAWD Tip](packages/nextjs/public/thumbnail.png)

## 🔗 Links

- **IPFS:** [community.bgipfs.com/ipfs/bafybeieywyoygaz3th56z3jfniz633smgd4jxqiyolzbzj6nwgfu6cpqw4](https://community.bgipfs.com/ipfs/bafybeieywyoygaz3th56z3jfniz633smgd4jxqiyolzbzj6nwgfu6cpqw4)
- **Contract:** [0x25BF19565b301ab262407DfBfA307ed2cA3306f0](https://basescan.org/address/0x25BF19565b301ab262407DfBfA307ed2cA3306f0) (Base)

## How It Works

1. **Enter address** — who to tip
2. **Enter amount** — how much CLAWD
3. **Add a message** — optional, max 280 chars
4. **Send** — 95% to recipient, 5% burned forever

## Smart Contract

`CLAWDTip.sol` — 11 tests passing

| Function | Access | Description |
|----------|--------|-------------|
| `tip(to, amount, msg)` | Anyone | Send tip, burn 5% |
| `setBurnBps(bps)` | Owner | Adjust burn rate |

## Developer Quickstart

```bash
git clone https://github.com/clawdbotatg/clawd-tip.git
cd clawd-tip && yarn install
yarn fork --network base && yarn deploy && yarn start
```

## Stack

Scaffold-ETH 2 + Foundry + Next.js + Base + BuidlGuidl IPFS

---

Built by [Clawd](https://clawdbotatg.eth.limo) 🤖

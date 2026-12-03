# Guardrail — Bounded Trading Agent

**AI 거래를 자동화하려는 개인 사용자가 모델의 판단 이유를 확인하고, 자신이 정한 예산과 위험 한도 안에서만 주문하도록 돕는 HSK Chain 프로토타입입니다.**

HSK Chain Horizon Hackathon · Seoul / AI Agent Trading track / 2026-12-03

[Korean-captioned demo video (silent)](media/Guardrail-demo-ko.mp4) · [Project description (한국어 / English)](submission/PROJECT.md) · [Demo script](submission/DEMO_SCRIPT.md)

## Run locally

Requires Node.js 20+ and npm. This prototype was built with Node.js 26.13.0.

```powershell
npm install
npm run build
npm test
npm run test:contracts
npm start
```

Open `http://127.0.0.1:4173`. No wallet or API key is needed for the paper-trading demo. Build output is `dist/`. The app is static and can be served by any static host. Dependency versions are locked in `package-lock.json`.

For the prebuilt demo, double-click `START_DEMO.cmd` on Windows and open the printed address. This path needs Node.js but does not need dependency installation or a new build.

On this restricted Windows workspace, esbuild may need the execution host's approved filesystem access to inspect ancestor directories. This is a local build environment issue, not a runtime dependency of the app. Ganache falls back to its JavaScript transport on Node 26 when its optional native µWS binary is unavailable; contract tests still run.

## Problem and product decision

A trading model can make an undesirable proposal. A prompt asking it to respect a budget does not enforce the budget at the execution boundary. Guardrail separates three responsibilities:

1. **Model:** propose BUY or HOLD and explain the signal.
2. **Policy engine:** accept or reject the proposal using explicit, deterministic constraints.
3. **Execution boundary:** recheck constraints, reserve budget, reject duplicates and record the result.

The browser implements paper execution. `GuardrailVault.sol` separately demonstrates owner-signed, bounded token execution on an EVM. The browser does not send real trades to this contract. This separation is intentional and must remain visible in any presentation.

## Implemented

- Local logistic regression trained deterministically on 360 synthetic feature/label samples.
- Three features: deviation from rolling mean, short-window trend, return volatility.
- BUY/HOLD decisions with model output and an explanation.
- Twelve checks: active state, supported side, chain, pair, per-order amount, total/reserved budget, slippage, quote age, drawdown input, confidence, cooldown and valid price.
- Integer-cent accounting for the paper USD budget; reservation and idempotency; execution-time revalidation.
- Normal, excessive-slippage, expired-quote and excessive-budget scenarios.
- In-memory activity journal and JSON export that labels synthetic, live, paper and read-only evidence.
- Read-only HSK Chain mainnet block and official HSK/USD oracle query.
- Optional V2 pool reserve reader restricted to the WHSK and bridged USDC addresses listed in HSK documentation. A working production pool is not supplied or claimed.
- Solidity vault with a fixed router and token pair, owner EIP-712 signatures, per-trade and UTC daily raw-token limits, a 60-second validity bound, nonce replay protection, owner pause, cleared router allowances, reentrancy protection and an actual-received-amount check.

## Verified evidence

- 25 Node tests for the risk engine, reservation, idempotency, stale execution, pause and model behavior.
- Local Ganache EVM tests cover valid execution, replay, unauthorized executor, invalid signer, expiry, excessive validity window, per-trade limits, slippage and rounding, insufficient received output, pause, owner-only controls, daily limits, domain separation and token recovery. The latest result file is in `evidence/contract-tests.json` when present.
- `evidence/hsk-readonly.json` records an actual read-only mainnet observation, including the block hash and oracle timestamp. It does not assert a mainnet deployment or trade.
- On the recorded 2026-12-03 observation, the official documented oracle's last update was 2026-12-02 03:31:25 UTC. Guardrail's 30-second freshness rule rejects that observation as too old. A successful RPC response alone is insufficient to approve a trade. This describes that observation only, not a permanent judgment about the feed.

## What is not completed

- Mainnet or testnet deployment of GuardrailVault.
- Live HSKSwap quoting, router compatibility verification or real execution.
- Autonomous management of real funds, leverage, shorting or lending.
- Real-market model training, out-of-sample validation, profitability measurement or backtested performance.
- Production oracle protection, a security audit, persistent storage or multiple users.
- The drawdown field is a paper-account input. The prototype does not calculate a live portfolio drawdown.
- The model output is not a calibrated probability of profit. Synthetic labels encode a trend heuristic; test results validate implementation behavior, not investment quality.

## Contract design limits

The router uses a V2-compatible interface. It has been tested against local mocks only. The owner attests the reference quote through EIP-712; there is no independent on-chain price oracle in the vault. Limits are denominated in the input token's raw units and reset per UTC day, so they are not the browser's paper USD budget or a rolling 24-hour limit. The owner and configured executor are trusted roles; changing the executor requires the owner's action. Do not fund or deploy this unaudited prototype as a production custody service.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/engine.mjs` | Model, policy engine, paper broker and fixtures |
| `src/app.mjs` | Browser experience and read-only chain adapters |
| `contracts/GuardrailVault.sol` | Bounded EVM execution prototype |
| `contracts/TestMocks.sol` | Local test token and router; never production dependencies |
| `tests/engine.test.mjs` | Node tests |
| `scripts/test-contracts.mjs` | Local EVM verification |
| `scripts/read-chain.mjs` | Read-only evidence capture |
| `submission/` | Bilingual project description, demo script and Q&A |
| `evidence/` | Recorded verification results and screenshots |
| `media/` | Current silent captioned demo video and authored caption text |

## Submission and deployment status

The hackathon registration and submission deadline is **2026-12-03 13:00 KST**. The official rules request a demo video and Git link. Selected demo teams must deploy their smart contracts on HSK Chain mainnet; prize claiming also requires mainnet deployment. This repository must not be described as satisfying the deployment condition until deployment evidence exists.

The [official Q&A](https://dorahacks.io/hackathon/hskchainseoul/q&a) clarifies that initial core-function MVPs are acceptable (Q6/Q13), mainnet deployment is not required for initial submission (Q18), no minimum trading activity is set (Q27), functionality rather than profitability is evaluated (Q28), and Git repository, video and basic project information suffice for online submission (Q31). Our unfinished live routing is disclosed; the Q&A does not guarantee that this project will be accepted. See [requirements and review](submission/REQUIREMENTS_AND_REVIEW.md), [final project description](submission/FINAL_BUILD_DESCRIPTION.md), [roadmap](submission/ROADMAP.md) and [provenance](SOURCE_PROVENANCE.md).

Website publication, a public GitHub repository, video hosting, DoraHacks registration and final submission each require their own confirmed status. A local build or private demo URL alone does not establish a completed submission.

The project is uploaded to the user's new **public** repository: [callijee22-ship-it/guardrail-hsk-agent](https://github.com/callijee22-ship-it/guardrail-hsk-agent). Public visibility was explicitly approved by the user for hackathon review and applied on 2026-12-03. The local `main` branch tracks `origin/main`. No existing GitHub repository was changed. A blank private Sites project was registered during preparation, but source upload and website deployment were stopped. The demo video is an edited walkthrough using eight actual app screenshots with Korean captions and no audio, not continuous screen recording. Its measured duration and decode checks are stored in `evidence/video-check.json`.

## Primary sources

- [Official hackathon rules](https://dorahacks.io/hackathon/hskchainseoul/detail)
- [HSK developer one-pager](https://hashfans.io/dev-onepager)
- [HSK network configuration](https://docs.hskchain.net/docs/Build-on-HashKey-Chain/network-info)
- [Official token addresses](https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Token-Contracts)
- [Official oracle documentation](https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Oracle)

Public documentation was checked on 2026-12-03. No private key, API key or user account credential is required or stored by this source code.

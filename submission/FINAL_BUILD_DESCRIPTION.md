## Problem

People who want to automate trading need to inspect both the agent's reasoning and the authority they have delegated. A budget written only in a model prompt is not an execution control.

## Initial MVP

Guardrail is a risk-control MVP for trading agents targeting HSK Chain. It separates model proposals, deterministic policy checks, paper execution and evidence. This submission demonstrates the control boundary; it does not demonstrate live DEX autonomous trading.

A small local logistic-regression model proposes BUY or HOLD from trend and volatility features. It is trained on 360 synthetic feature/label samples. Its score is not a calibrated probability of profit.

The policy engine checks the chain, pair, order amount, total and reserved budget, slippage, quote freshness, drawdown input, confidence and cooldown. Budget is reserved before execution, and conditions are checked again immediately before a paper fill. The interface offers normal, excessive-slippage, expired-quote and excessive-budget scenarios and records rejection reasons.

## HSK Chain evidence

The app reads actual HSK Chain mainnet blocks and the HSK/USD feed listed in official documentation. The recorded feed response exceeded our freshness threshold, so it was reported as stale. These actual read-only observations are separate from synthetic paper fills.

The Solidity execution prototype implements owner-signed EIP-712 orders, fixed router and token addresses, per-trade and UTC daily raw-token limits, a 60-second validity bound, replay protection, pause, cleared router allowance, reentrancy protection and an actual-received-output check. It has been tested on a local Ganache EVM with mock tokens and a mock V2 router. A local chain ID of 177 is not evidence of a mainnet deployment.

## Reproducible verification

- 25 policy-engine tests pass, covering invalid inputs, budget reservation, duplicate execution, execution-time expiry, pause and model behavior.
- 15 local EVM tests pass, covering valid execution and rejection of invalid signers, unauthorized executors, replay, expired orders, cap breaches, unsafe slippage and insufficient received output.
- The repository includes test results, actual app screenshots, read-only chain observations and build instructions.

## Demo and materials

- Repository: https://github.com/callijee22-ship-it/guardrail-hsk-agent
- Demo video: https://github.com/callijee22-ship-it/guardrail-hsk-agent/blob/main/media/Guardrail-demo-ko.mp4
- The current submission video is **2 minutes 12 seconds**, with authored Korean captions and actual app captures. It has **no audio**, music or synthesized voice and is an edited walkthrough, not continuous recording.
- Run locally: `npm install`, `npm run build`, `npm start`. Open `http://127.0.0.1:4173` on the same machine. No public website deployment is currently available.
- Technology: JavaScript, local logistic regression, Solidity, EIP-712, ethers, solc and Ganache.

## Scope and next steps

The browser implements paper trading only. HSKSwap router compatibility, live trading, testnet/mainnet deployment, an independent on-chain price oracle, security audit and real-market model evaluation are unfinished. Slippage in the current scenarios is an input assumption; drawdown is a paper-account input, not a live portfolio calculation. No validated profitability is claimed.

The next stages are verified DEX routing and price protection, testnet integration with transaction evidence, real-market model evaluation, and later mainnet deployment if selected and after separate owner review. These are planned work, not completed results. See `submission/ROADMAP.md`.

## Provenance and rights

Code, documentation and captions were authored in this workspace with Codex assistance during the hackathon period. The model uses generated synthetic samples rather than a proprietary market dataset. The current video uses direct captures of our prototype and authored text; no stock media, music or third-party voice is included. Bundled runtime packages are identified with their original MIT notices in `THIRD_PARTY_NOTICES.txt` and `dist/THIRD_PARTY_NOTICES.txt`. See `SOURCE_PROVENANCE.md` for scope and historical-version caveats.

This is an independent hackathon prototype. It is not an official HashKey product or a live investment, custody or fundraising service.

## Submission basis

The official Q&A allows initial core-function MVPs (Q6/Q13), states that mainnet deployment is not required at initial submission (Q18), sets no minimum trading activity (Q27), prioritizes functionality rather than profitability (Q28), and specifies repository, demo video and basic information for online submission (Q31). These statements do not guarantee acceptance or waive other rules. We disclose the unfinished integration rather than claiming every track capability is complete.

Official Q&A: https://dorahacks.io/hackathon/hskchainseoul/q&a

# DoraHacks 제출용 원고

핵심 메시지: AI 거래를 자동화하려는 개인 사용자가 모델의 판단 이유를 확인하고, 자신이 정한 예산과 위험 한도 안에서만 주문하도록 돕는다.

2026-12-03 11:18 KST에 공식 상세 공고와 Submit Build 진입을 확인했다. 마감은 13:00 KST이며, 실제 제출 양식은 로그인 후 확인해야 한다. 아래는 입력용 원고이며 양식의 필드명·길이 제한은 아직 확인하지 않았다.

## Project name

Guardrail

## Track

AI Agent Trading

## One-line description

A bounded trading-agent prototype for HSK Chain that separates model decisions from budget, freshness and execution controls.

## Project description

### Problem

People who automate trading need to understand why an agent proposes a trade and whether it stays within the authority they delegated. A budget written in a model prompt is insufficient as an execution control.

### Our approach

Guardrail separates observation, model inference, deterministic policy checks, execution and evidence. A small local logistic model proposes BUY or HOLD from trend and volatility features. The policy engine checks chain, pair, order size, available and reserved budget, slippage, quote freshness, drawdown input, confidence and cooldown. It reserves budget before paper execution, checks conditions again immediately before execution, and journals approvals and rejections.

The browser demo includes reproducible normal, excessive-slippage, expired-quote and excessive-budget scenarios. It clearly labels synthetic prices and paper fills. Users can inspect reasons and export a JSON record.

### HSK Chain integration and evidence

The application reads actual HSK Chain mainnet blocks and the HSK/USD feed listed in official documentation. In our recorded observation, the feed responded but its update timestamp exceeded our freshness rule. The application reported the stale observation instead of treating RPC availability as trade readiness. This real read-only result is separate from the synthetic paper fills.

The Solidity execution prototype uses owner-signed EIP-712 orders, fixed router and token addresses, per-trade and UTC daily raw-token limits, a 60-second validity bound, replay protection, pause, reentrancy protection and an actual-received-amount check. The browser paper broker and the contract are separate verification surfaces; no live routing integration is claimed.

### Verification

25 policy-engine tests and 15 local EVM tests pass. Tests cover invalid inputs, reservations, duplicate execution, execution-time expiry, invalid signer, unauthorized executor, slippage rounding, insufficient actual output, pause, daily limits and signature domain separation. Read-only mainnet observations and actual browser scenario evidence are included in the repository.

### Current scope and limitations

This is a prototype. The model is trained on 360 synthetic feature/label samples and has no validated real-market predictive performance. Paper fills are not on-chain trades. The vault uses a V2-compatible interface tested against local mocks; HSKSwap compatibility, live execution, mainnet deployment, independent on-chain price protection and audit remain unfinished. The drawdown check uses a paper-account input rather than a live portfolio calculation.

Our contribution is an inspectable boundary between model judgment and delegated financial authority. We do not claim validated profitability. The next step is verified DEX routing and independent price protection, followed by real-market model evaluation and deployment verification.

## Repository

https://github.com/callijee22-ship-it/guardrail-hsk-agent

공개 상태와 심사위원 접근 가능 여부는 제출 직전에 확인한다.

## Demo video

https://github.com/callijee22-ship-it/guardrail-hsk-agent/blob/main/media/Guardrail-demo-ko.mp4

2 minutes 41.76 seconds, Korean narration and captions, edited actual-app screenshots. This is not continuous screen recording. GitHub download access must be verified; if the form requires a particular video host, use an allowed host after inspecting the actual requirement.

## Website

No public website deployment is currently available. Do not submit a localhost URL as a judge-accessible website.

## Deployment address

Not deployed. Do not provide a local mock address as a mainnet deployment. Official rules state that demo-selected teams must deploy smart contracts on HSK Chain mainnet, and winning teams must deploy to claim a prize. We have not met that later-stage condition.

## Facts requiring user input or form inspection

- Individual or team entry, team member details and actual roles.
- Required applicant contact fields and any information-sharing consent.
- Any mandatory live deployment or video-host fields in the actual form.
- Any terms, eligibility declarations or wallet attestations. Do not assert completion without user confirmation and evidence.

## Final verification before submission

1. Correct user account and competition.
2. AI Agent Trading selected.
3. Description distinguishes implemented, locally verified, read-only and unfinished items.
4. Code and video links open with judge-accessible permissions.
5. Applicant/team details are user-confirmed.
6. Any required declarations reviewed by the user.
7. Submission success shown by DoraHacks; a saved draft alone is not completion.

Official source: https://dorahacks.io/hackathon/hskchainseoul/detail

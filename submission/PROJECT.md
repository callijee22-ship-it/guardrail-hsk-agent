# Guardrail

## Short description / 한 줄 소개

**A bounded trading-agent prototype that separates model decisions from enforceable execution limits on HSK Chain.**

**모델의 거래 판단과 실행 권한을 분리해, 사용자가 정한 한도 안에서만 주문하도록 돕는 HSK Chain 거래 에이전트 프로토타입.**

Track: AI Agent Trading

## English project description

People who want to automate trading need to understand both why an agent proposes a trade and whether it stays within the authority they delegated. A model can make a bad proposal, and a budget written only in its prompt cannot enforce an execution limit.

Guardrail separates observation, model inference, deterministic policy checks, execution and evidence. A small local logistic model proposes BUY or HOLD from trend and volatility features. A separate policy engine checks the chain, asset pair, amount, available budget, slippage, freshness, drawdown input, confidence and cooldown. Budget is reserved before paper execution and checked again at execution time. The journal records both approvals and rejections with their reasons.

The demo uses clearly labeled synthetic market scenarios and paper fills. It also reads actual HSK Chain mainnet blocks and the HSK/USD oracle listed in official documentation. In our recorded observation, the feed responded but its update timestamp exceeded our freshness threshold. Guardrail reports the stale observation rather than treating RPC availability as permission to trade.

The Solidity execution prototype adds owner-signed EIP-712 orders, a fixed router and token pair, per-trade and UTC daily token caps, short quote validity, replay protection, pause and an actual-output check. It is tested on a local EVM with mock tokens and a mock V2 router. The browser's paper engine and this contract are separate verification surfaces; no live routing integration is claimed.

Our contribution is an inspectable boundary between model judgment and delegated financial authority. We prioritize reproducible rejection behavior over an unverified profitability claim. The model is trained on synthetic labels and has no validated predictive performance. Mainnet deployment, HSKSwap execution, independent on-chain price protection, audit and live-fund operation remain unfinished.

## 한국어 설명

거래를 자동화하려는 개인 사용자는 ‘왜 매수하는가’와 함께 ‘내가 맡긴 범위 안에서 행동하는가’를 확인해야 합니다. 모델이 잘못 제안해도 예산과 위험 한도는 실행 단계에서 지켜져야 합니다.

Guardrail은 시장 관측, 모델 판단, 위험 검사, 실행, 근거 기록을 나눴습니다. 작은 로컬 모델이 추세·변동성으로 BUY/HOLD를 제안하고, 별도 정책 엔진이 체인·자산·금액·예산·슬리피지·시세 시각·낙폭 입력·신뢰도·대기시간을 검사합니다. 주문 전에 예산을 예약하고 실행 직전에 다시 검증합니다.

현재 데모는 합성 시세와 모의 체결을 명확히 표시합니다. 실제 HSK Chain 블록과 공식 문서의 HSK/USD 오라클도 읽습니다. 기록한 관측에서는 피드가 응답해도 갱신 시각이 유효시간을 넘어 거래 가능한 최신 가격으로 취급하지 않았습니다.

Solidity 컨트랙트는 소유자 주문 서명, 고정 자산·라우터, 거래당·UTC 일일 토큰 한도, 60초 유효시간, 주문 재사용 방지, 일시정지와 실제 수령량 검사를 구현했습니다. 로컬 모의 토큰·라우터로 검증했으며 브라우저와의 실거래 통합은 아직 없습니다.

팀의 주장은 ‘더 많이 벌어 주는 AI’가 아니라, 모델의 제안을 사용자가 맡긴 권한 안에서만 실행하도록 만드는 구조입니다. 합성 데이터 모델의 수익성을 검증하지 않았으며, 메인넷 배포·HSKSwap 실거래·독립 온체인 가격 검증·감사는 남아 있습니다.

## Technology and its role

| Component | Role and selection reason | Verification and limit |
| --- | --- | --- |
| Local logistic regression | Small, reproducible model with transparent features; no key or hosted inference dependency | Deterministic training and rising/falling fixture tests; synthetic training only |
| JavaScript policy engine | Enforces explicit constraints independently from model output | Node tests cover invalid inputs, race-sensitive reservations and revalidation |
| Solidity / EIP-712 | Binds authorized orders to owner, chain and vault while enforcing token caps | Local EVM tests; no production deployment or audit |
| ethers | Standard EVM contract and RPC reads | Actual HSK mainnet block and oracle response captured |
| Static browser app | Easy reproduction without credentials or a backend | Browser checks for normal and rejection flows; journal is in memory |

## Materials to attach

- Git repository URL: https://github.com/callijee22-ship-it/guardrail-hsk-agent — uploaded to the user's new public repository. Public visibility was explicitly approved for submission and applied on 2026-12-03.
- Demo video URL: upload the generated video to a service the judges can open; verify access before entering.
- Website URL: verify the audience. A private Sites URL is for owner review and is not automatically accessible to judges.
- Deployment address: currently unavailable. Do not enter a local mock address as a mainnet deployment.
- Team and member details: user-confirmed details required. No team roles or participation claims have been invented.

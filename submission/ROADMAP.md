# Development roadmap

This roadmap distinguishes verified work from future work. No team commitments, deployment dates, funding or user demand have been invented.

| Stage | Deliverable | Acceptance evidence | State |
| --- | --- | --- | --- |
| Initial control MVP | Local model, deterministic policy, paper broker, journal and bounded Solidity prototype | 25 policy tests, 15 local EVM tests, actual UI captures | Implemented and locally verified |
| HSK read-only integration | Latest block and documented price-feed read | Block hashes, actual feed timestamp and stale-data rejection | Observed on mainnet; no trade or deployment |
| Submission integrity | Provenance, dependency notices, accurate scope, silent captioned video | Notices for actual bundled packages, current-video decode, public repository | Prepared; final participant agreement and competition receipt pending |
| Testnet execution integration | Verified official DEX interface and addresses, independent price protection, signed order flow | HSK testnet deployment address, verified configuration, successful and rejected transaction receipts | Planned; not implemented or deployed |
| Market evaluation | Non-synthetic data, held-out evaluation, position and drawdown calculations, fee/slippage handling | Documented data rights, reproducible evaluation with clear failure cases | Planned; no performance claim |
| Mainnet demo | Audited or reviewed configuration and owner-authorized deployment if selected | Verified contract address and transaction evidence; owner review of funds and permissions | Planned; not authorized or executed in this task |

The current UI is not connected to the vault for live trading. A local mock router, a local chain ID of 177 or a passing unit test is not substituted for any testnet/mainnet evidence.

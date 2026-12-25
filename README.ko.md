<div align="center">
  <a href="https://traderope.com/ko">
    <img src="./assets/traderope-logo.svg" alt="TradeRope" width="52" height="52" />
  </a>
  <h1>crypto-perps-math (한국어)</h1>
  <p><strong>암호화폐 무기한 선물 청산가·펀딩비·매매일지 복기 수학 라이브러리</strong></p>
  <p><a href="./README.md">English</a> · <strong>한국어</strong> · <a href="./README.es.md">Español</a> · <a href="./README.pt.md">Português</a> · <a href="./README.zh-CN.md">简体中文</a></p>
</div>

**바이낸스(Binance), 바이비트(Bybit), OKX, 하이퍼리퀴드(Hyperliquid)** 무기한 선물 트레이더와 퀀트 개발자를 위한 제로 의존성 JavaScript/TypeScript 수학 라이브러리입니다 — [TradeRope](https://traderope.com/ko) 관리.

## 무료 무로그인 웹 계산기 (즉시 사용)

| 도구 | 주요 기능 | 바로가기 |
| :--- | :--- | :--- |
| **하이퍼리퀴드 청산가 계산기 & 지갑 진단** | 공개 `0x` 주소 입력만으로 실시간 포지션 청산 거리, `-5% / -10% / -20%` 급락 스트레스 테스트, 수수료·1시간 펀딩비 손실 자동 계산 | [하이퍼리퀴드 진단 열기](https://traderope.com/ko/tools/hyperliquid-wallet-audit) |
| **암호화폐 선물 매매일지 엑셀 양식 (.xlsx)** | 선물 수수료와 펀딩비가 자동 반영되는 15컬럼 무료 Excel/CSV 매매일지 | [무료 엑셀 양식 다운로드](https://traderope.com/ko/tools/trading-journal-template) |
| **선물 청산가 계산기** | 격리·교차 마진 1x~100x 레버리지 및 유지증거금(MMR) 기준 청산가 계산 | [청산가 계산기 열기](https://traderope.com/ko/tools/liquidation-calculator) |
| **포지션 사이징 계산기** | 손절폭과 왕복 수수료를 반영한 1회 리스크 기준 적정 계약 수량 계산 | [포지션 계산기 열기](https://traderope.com/ko/tools/position-size) |
| **선물 손익(PnL) & 목표 ROI 계산기** | 지정가/시장가 수수료 차감 순손익 및 목표 수익률 청산가 역산 | [손익 계산기 열기](https://traderope.com/ko/tools/pnl-calculator) |
| **바이낸스·바이비트 펀딩비 계산기** | 8시간/4시간 펀딩비 누적 보유 비용 및 연환산 수익률 계산 | [펀딩비 계산기 열기](https://traderope.com/ko/tools/funding-rate) |
| **손익비 & 손익분기 승률 계산기** | 수수료 반영 순 R배수 및 최소 손익분기 승률 계산 | [손익비 계산기 열기](https://traderope.com/ko/tools/risk-reward) |
| **물타기·분할매수 평단가 계산기** | 다회 분할 진입 가중 평균 단가 및 수수료 포함 본절가 계산 | [평단가 계산기 열기](https://traderope.com/ko/tools/average-entry) |
| **파산 확률(Risk of Ruin) 시뮬레이터** | 승률·손익비·1회 리스크 기반 계좌 파산 확률 계산 | [파산 확률 계산기 열기](https://traderope.com/ko/tools/risk-of-ruin) |

## 심층 비교 가이드 (2026)

- [코인 선물 매매일지 6종 비교 (2026 실전 기준)](https://traderope.com/ko/guides/crypto-futures-trading-journal-comparison)
- [코인 블라인드 리플레이: TradeRope vs FXReplay](https://traderope.com/ko/guides/traderope-vs-fxreplay)
- [트레이딩뷰 바 리플레이 대안: 스포일러 차단 블라인드 연습](https://traderope.com/ko/guides/tradingview-bar-replay-alternative)
- [코인 선물 매매일지 비교: TradeRope vs TradeZella](https://traderope.com/ko/guides/traderope-vs-tradezella)
- [코인 선물 매매일지 비교: TradeRope vs TraderSync](https://traderope.com/ko/guides/traderope-vs-tradersync)

## 주요 포함 모듈

- **계층형 MMR & 교차 마진(Cross Margin) 다중 포지션 청산 엔진** (`src/liquidation.mjs`)
- **매매일지 습관 누수 진단** (`src/review.mjs`: 수수료·펀딩비 잠식률, 손절 후 15분 내 뇌동 재진입 감지, 손실 보유시간 vs 수익 보유시간 비대칭 분석)
- **퀀트 성과 지표** (`src/analytics.mjs`: 샤프 비율, 소르티노 비율, 최대 낙폭 MDD, 수익 팩터, 켈리 공식)
- **하이퍼리퀴드 읽기 전용 CLI 진단** (`node bin/hl-audit.mjs 0x...`)

## 라이선스

MIT — [TradeRope](https://traderope.com/ko) (100% 읽기 전용 · 비수탁 암호화폐 선물 자동 매매일지 · 블라인드 리플레이 · 노코드 백테스트).

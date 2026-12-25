// 테스트 표준 시간대 (iter-03 ADR-024). TZ=UTC 인 환경에서도 날짜 테스트가 같은 결과를 낸다.
module.exports = async () => {
  process.env.TZ = "Asia/Seoul";
};

// v2: 교정의 한국어 뜻 (iter-02 30-design §5.2). 001은 고치지 않는다 — 마이그레이션은 추가만 한다.
export const MIGRATION_002 = `
ALTER TABLE correction ADD COLUMN meaning_ko TEXT;
`;

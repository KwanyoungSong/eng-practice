// 로컬 ID (UUID v4 형식). [가정] 기기 로컬 식별용이라 암호학적 난수가 필요하지 않다.
export function newId(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// FakeProvider: 테스트·로컬용. 큐에 넣은 응답(또는 함수)을 차례로 돌려주고 요청을 기록한다.
import { GenerateRequest, LlmProvider, ProviderError } from "./llm";

type Reply = unknown | ProviderError | ((req: GenerateRequest) => unknown);
export class FakeProvider implements LlmProvider {
  readonly id = "fake";
  readonly calls: GenerateRequest[] = [];
  private queue: Reply[];
  constructor(replies: Reply[] = []) {
    this.queue = [...replies];
  }
  push(...r: Reply[]) {
    this.queue.push(...r);
    return this;
  }
  async generateJson<T>(req: GenerateRequest): Promise<T> {
    this.calls.push(req);
    if (!this.queue.length) throw new ProviderError("UPSTREAM_ERROR", "FakeProvider: no reply queued");
    const r = this.queue.shift();
    if (r instanceof ProviderError) throw r;
    return (typeof r === "function" ? (r as (q: GenerateRequest) => unknown)(req) : r) as T;
  }
}

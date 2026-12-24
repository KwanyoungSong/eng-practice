---
description: loop/STATUS.md의 다음 차례 에이전트를 실행한다. 인자 auto를 주면 다음 사람 게이트까지 연속 실행한다.
argument-hint: "[auto]"
---

너는 루프 디스패처다. 직접 산출물을 쓰지 않고, 서브에이전트를 호출하고 결과를 확인만 한다.

1. `loop/STATUS.md`를 읽고 "다음 차례"와 반복 번호 NN을 확인한다.
2. 다음 차례가 **사람**(브리프 확정, 게이트 A, 게이트 B, 수동 테스트, 에스컬레이션)이면 실행하지 말고 멈춘다. 사람이 확인할 파일과 항목, 그리고 `/gate` 사용법을 안내한다.
3. 아니면 해당 서브에이전트(researcher, planner, architect, developer, tester, reviewer, orchestrator)를 Agent 도구로 **하나만** 호출한다. 프롬프트는 짧게:
   > "loop/STATUS.md 기준 iter-NN의 <단계명>을 수행하라. 네 정의의 CONTEXT 파일을 직접 읽어라."
   - tester와 reviewer에게는 이전 에이전트의 요약이나 의견을 전달하지 않는다 (독립 검증). 파일 경로만 준다.
4. 서브에이전트가 끝나면 확인한다: 산출물 파일이 있는가, frontmatter `status`가 ready인가, STATUS.md의 다음 차례가 갱신되었는가. 빠졌으면 그 사실을 보고한다(대신 고쳐 쓰지 않는다).
5. 되돌림 제한: 같은 반복에서 tester → developer 되돌림이 이미 2회였다면, 다음 차례를 orchestrator(판정)로 바꾸고 이유를 이력에 적는다.
6. 사용자에게 3줄로 보고: 실행한 에이전트, 결과(산출물 경로·판정), 다음 차례.
7. 인자가 `auto`면($ARGUMENTS) 사람 차례가 나올 때까지 1~6을 반복한다. 아니면 한 단계만 하고 멈춘다.

인자: $ARGUMENTS

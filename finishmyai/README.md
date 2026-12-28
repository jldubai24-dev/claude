# FinishMyAI
AI로 하다 막힌 사람이 "이번에 끝낼 한 가지"를 올리면 여러 나라 전문가가 제안하는 시범 서비스. (이전 이름: Unknot, StuckToDone) 주소: https://finishmyai.com
- 첫 화면은 의뢰하는 초보자용, 위쪽 전문가 버튼으로 들어가는 `/pro`는 전문가 전용 공간
- `index.html` `app.js` `style.css` `i18n.js`: 화면 (한국어, 영어, 일본어, 독일어, 프랑스어, 힌디어, 우르두어)
- `worker.js`: Cloudflare Worker 서버. 연결: DB(D1), AI(Workers AI), SRC(이 폴더 주소), ORIGIN, VAPID_PUB, 비밀값 ADMIN, SALT, VAPID
- `migrate-2.sql`, `migrate-3.sql`, `migrate-4.sql`, `migrate-5.sql`, `migrate-6.sql`, `migrate-7.sql`, `migrate-8.sql`, `migrate-9.sql`: 저장소 구조 변경 기록
- `/together`: 회원 의견 받기, 공감, 돕겠다고 연락하기. 의견은 운영자가 확인한 뒤 공개
- 돈은 원화로 저장하고, 의뢰마다 돈 단위(cur)와 올릴 때의 환율(fx)을 함께 저장해 금액이 바뀌지 않습니다
- 내 AI로 채우기: 질문을 복사해 AI에 주고 답을 붙여넣으면 칸이 채워짐. `/mcp`는 AI 직접 연결(2026-07-28 규격과 예전 규격 모두), 초안 링크만 만들고 게시는 사람이 함
- AI 도우미: 화면 챗봇(`/api/bot`)과 help@finishmyai.com 자동 답장(worker의 `email`). 사람이 필요한 일은 운영자 화면 문의함에 남음
- 선택 로그인: conf 표의 `gid`(Google 클라이언트 ID)가 있을 때만 버튼이 보임. Google 확인서를 서버에서 검사하고 계정 번호의 암호값만 저장

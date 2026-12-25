# Unknot
만들다 막힌 문제를 자기 언어로 올리고, 여러 나라 전문가가 제안하는 시범 서비스.
- `index.html` `app.js` `style.css` `i18n.js`: 화면 (손님용, 전문가용, 운영자용 / 한국어, 영어, 힌디어, 우르두어)
- `worker.js`: Cloudflare Worker 서버. 연결: DB(D1), AI(Workers AI), SRC(이 폴더 주소), ORIGIN, VAPID_PUB, 비밀값 ADMIN, SALT, VAPID
- `migrate-2.sql`: 1판에서 2판으로 바꾼 저장소 구조

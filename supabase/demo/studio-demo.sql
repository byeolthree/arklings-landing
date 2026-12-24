-- 창작자 「내 작품」 화면을 채워 보는 예시 자료(2026-12-25 사용자 지시: 더미 콘텐츠를 넣어 실제 들어간 모습을 보게 한다).
-- 주인은 운영자 계정이다. 모든 번호가 de300000으로, 방문자 값은 demo-visitor-로 시작해 studio-demo-clear.sql로 한 번에 지울 수 있다.
-- 다시 실행하면 앞의 예시를 지우고 새로 넣는다. 마이그레이션이 아니다. 실제 작품·회차는 건드리지 않는다.
begin;
set local statement_timeout = '120s';

-- 예시 자료(studio-demo.sql)를 모두 지운다. 번호가 de300000으로, 방문자 값이 demo-visitor-로 시작하는 것만 지운다.

delete from public.usage_events where anon_id like 'demo-visitor-%';
delete from public.story_events where work_id::text like 'de300000-%';
delete from public.mkt_posts where id::text like 'de300000-%' or work_id::text like 'de300000-%' or demand_id::text like 'de300000-%';
delete from public.mkt_demands where id::text like 'de300000-%';
delete from public.story_works where id::text like 'de300000-%';


alter table public.story_works disable trigger story_works_before_trg;
alter table public.story_episodes disable trigger story_episodes_before_trg;
insert into public.story_works (id, author_id, title, tagline, synopsis, genres, status, serial_day, is_published, first_published_at, open_approved_at, review_requested_at, review_note, sort_order, created_at)
values ('de300000-0000-4000-8001-000000000001', (select user_id from public.admins order by created_at, user_id limit 1), '벽화 속의 사냥꾼', '무덤 벽에 그려진 사냥꾼이 어느 밤 활을 내렸다', '고구려의 화공 도하는 왕의 무덤 안쪽 벽에 사냥 그림을 그린다. 그림을 마친 밤, 말을 탄 사냥꾼이 활을 내리고 도하를 돌아본다. 벽화가 움직인 까닭을 찾아 도하는 횃불을 들고 무덤으로 다시 들어간다.

(화면을 보여 드리려고 넣은 예시 작품입니다. 실제 연재작이 아닙니다.)', array['판타지','미스터리','액션']::text[], 'serializing', 'fri', true, now() - interval '56 days', now() - interval '56 days', null, '', 0, now() - interval '59 days');
insert into public.story_works (id, author_id, title, tagline, synopsis, genres, status, serial_day, is_published, first_published_at, open_approved_at, review_requested_at, review_note, sort_order, created_at)
values ('de300000-0000-4000-8001-000000000002', (select user_id from public.admins order by created_at, user_id limit 1), '불 꺼진 성의 춤', '성이 무너진 날, 한 사람만 춤을 멈추지 않았다', '성이 함락된 밤, 궁중 무희 연화는 빈 마당에서 마지막 춤을 춘다. 그 춤을 본 적장이 물었다. 누구를 위한 춤이냐고.

(화면을 보여 드리려고 넣은 예시 작품입니다. 실제 연재작이 아닙니다.)', array['드라마','전쟁']::text[], 'serializing', null, false, null, null, now() - interval '0.4 days', '', 0, now() - interval '3 days');
insert into public.story_works (id, author_id, title, tagline, synopsis, genres, status, serial_day, is_published, first_published_at, open_approved_at, review_requested_at, review_note, sort_order, created_at)
values ('de300000-0000-4000-8001-000000000003', (select user_id from public.admins order by created_at, user_id limit 1), '금허리띠의 주인', '허리띠에 달린 장식 하나가 비어 있었다', '왕릉에서 나온 금허리띠에는 장식 하나가 모자란다. 박물관의 보존 처리사 서린은 빈 고리에서 사람의 이름을 찾아낸다.

(화면을 보여 드리려고 넣은 예시 작품입니다. 실제 연재작이 아닙니다.)', array['미스터리','로맨스']::text[], 'serializing', null, false, null, null, null, '1화가 짧아 이야기가 시작되기 전에 끝나요. 서린이 이름을 찾은 다음 장면까지 이어서 다시 올려 주세요.', 0, now() - interval '6 days');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000101', 'de300000-0000-4000-8001-000000000001', 1, '횃불이 꺼진 뒤', '', 'free', true, now() - interval '56 days', now() - interval '56 days', null, '', now() - interval '57 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000101', 1, '무덤 안에는 바람이 없었다. 그런데도 횃불이 한쪽으로 누웠다.'),
  ('de300000-0000-4000-8002-000000000101', 2, '도하는 붓을 멈추고 귀를 기울였다. 돌벽 너머에서 말이 숨을 몰아쉬는 소리가 났다.'),
  ('de300000-0000-4000-8002-000000000101', 3, '「거기 누구요.」'),
  ('de300000-0000-4000-8002-000000000101', 4, '대답은 없었다. 도하는 물감 그릇을 내려놓고 벽을 올려다보았다. 낮에 그린 사냥꾼이 그 자리에 있었다. 검은 말, 붉은 깃, 끝까지 당긴 활.'),
  ('de300000-0000-4000-8002-000000000101', 5, '아니, 활이 내려와 있었다.'),
  ('de300000-0000-4000-8002-000000000101', 6, '도하는 눈을 비볐다. 분명히 시위를 귀까지 당겨 그렸다. 스승이 세 번이나 고쳐 그리게 한 팔이었다.'),
  ('de300000-0000-4000-8002-000000000101', 7, '「잠이 모자란 게지.」'),
  ('de300000-0000-4000-8002-000000000101', 8, '혼잣말이 돌벽에 부딪혀 돌아왔다. 돌아온 목소리는 도하의 것보다 조금 낮았다.'),
  ('de300000-0000-4000-8002-000000000101', 9, '횃불이 꺼졌다. 어둠 속에서 활시위가 천천히 당겨지는 소리가 들렸다.'),
  ('de300000-0000-4000-8002-000000000101', 10, '「움직이지 마시오. 그대 뒤에 호랑이가 있소.」');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000102', 'de300000-0000-4000-8001-000000000001', 2, '호랑이가 비운 자리', '', 'free', true, now() - interval '49 days', now() - interval '49 days', null, '', now() - interval '50 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000102', 1, '날이 밝자 도하는 벽 앞에 다시 섰다. 사냥꾼은 처음 그린 모습 그대로였다. 비어 있는 것은 호랑이의 자리였다.'),
  ('de300000-0000-4000-8002-000000000102', 2, '금빛 줄무늬가 있던 곳에 마른 흙벽만 남아 있었다. 긁어낸 자국도, 덧칠한 자국도 없었다.'),
  ('de300000-0000-4000-8002-000000000102', 3, '「그리다 만 것이냐.」 감독관이 물었다.'),
  ('de300000-0000-4000-8002-000000000102', 4, '「아닙니다. 어제는 있었습니다.」'),
  ('de300000-0000-4000-8002-000000000102', 5, '감독관은 웃지 않았다. 그는 문 쪽을 돌아보고 목소리를 낮추었다. 「지난밤 아랫마을에서 소 두 마리가 없어졌다.」'),
  ('de300000-0000-4000-8002-000000000102', 6, '도하는 손끝에 묻은 금가루를 내려다보았다. 새벽에 씻어 낸 물감이 다시 묻어 있었다.'),
  ('de300000-0000-4000-8002-000000000102', 7, '「장례까지 이레 남았다. 그 전에 호랑이를 제자리에 돌려놓아라.」'),
  ('de300000-0000-4000-8002-000000000102', 8, '「그림을 다시 그리라는 말씀입니까.」'),
  ('de300000-0000-4000-8002-000000000102', 9, '「아니.」 감독관이 말했다. 「잡아 오라는 말이다.」');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000103', 'de300000-0000-4000-8001-000000000001', 3, '세 번째 화살', '', 'pass', true, now() - interval '35 days', now() - interval '35 days', null, '', now() - interval '36 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000103', 1, '사냥꾼의 화살통에는 화살이 다섯 대 있었다. 도하가 그렇게 그렸다. 지금은 네 대였다.'),
  ('de300000-0000-4000-8002-000000000103', 2, '산길 초입의 소나무에 화살 한 대가 박혀 있었다. 깃은 붉었고, 만지자 손가락에 물감이 묻어났다.'),
  ('de300000-0000-4000-8002-000000000103', 3, '「먼저 다녀갔군.」'),
  ('de300000-0000-4000-8002-000000000103', 4, '도하는 화살을 뽑아 허리에 찼다. 무게가 없었다. 그러나 허리띠는 아래로 처졌다.'),
  ('de300000-0000-4000-8002-000000000103', 5, '두 번째 화살은 개울가 바위에 있었다. 바위가 두 쪽으로 갈라져 있었다.'),
  ('de300000-0000-4000-8002-000000000103', 6, '세 번째 화살은 사람의 문 앞에 꽂혀 있었다. 스승의 집이었다.'),
  ('de300000-0000-4000-8002-000000000103', 7, '문은 안에서 잠겨 있었다. 도하가 두드리자 스승의 목소리가 들렸다. 「네가 그린 것이 아니다.」'),
  ('de300000-0000-4000-8002-000000000103', 8, '「무슨 말씀입니까.」'),
  ('de300000-0000-4000-8002-000000000103', 9, '「나는 네 붓을 바꾸어 놓았을 뿐이다. 그 사냥꾼을 처음 그린 사람은 따로 있다.」');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000104', 'de300000-0000-4000-8001-000000000001', 4, '처음 그린 사람', '', 'pass', true, now() - interval '21 days', now() - interval '21 days', null, '', now() - interval '22 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000104', 1, '스승은 궤짝 밑에서 낡은 비단을 꺼냈다. 비단에는 똑같은 사냥꾼이 그려져 있었다. 얼굴만 비어 있었다.'),
  ('de300000-0000-4000-8002-000000000104', 2, '「예순 해 전 그림이다. 그때도 호랑이가 먼저 나갔다.」'),
  ('de300000-0000-4000-8002-000000000104', 3, '도하는 빈 얼굴을 오래 들여다보았다. 자신이 벽에 그린 얼굴은 누구를 보고 그린 것도 아니었다. 손이 저절로 움직였다.'),
  ('de300000-0000-4000-8002-000000000104', 4, '「그 사람은 어떻게 되었습니까.」'),
  ('de300000-0000-4000-8002-000000000104', 5, '「호랑이를 따라갔다. 그리고 돌아오지 않았다.」'),
  ('de300000-0000-4000-8002-000000000104', 6, '밖에서 말발굽 소리가 멈추었다. 문틈으로 흙냄새와 물감 냄새가 함께 들어왔다.'),
  ('de300000-0000-4000-8002-000000000104', 7, '「도하야.」 스승이 비단을 접었다. 「얼굴을 그려 준 것은 너다. 그러니 저 사람은 네 말만 듣는다.」'),
  ('de300000-0000-4000-8002-000000000104', 8, '도하는 빗장을 풀었다. 말 위의 사냥꾼이 활을 내리고 고개를 숙였다.'),
  ('de300000-0000-4000-8002-000000000104', 9, '「이름을 주시오. 그래야 돌아갈 수 있소.」');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000105', 'de300000-0000-4000-8001-000000000001', 5, '이름을 부르면', '', 'pass', false, null, null, now() - interval '0.2 days', '', now() - interval '1 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000105', 1, '이름은 쉽게 떠오르지 않았다. 도하는 말고삐를 잡고 한참을 걸었다.'),
  ('de300000-0000-4000-8002-000000000105', 2, '「예순 해 전에는 무어라 불렸소.」'),
  ('de300000-0000-4000-8002-000000000105', 3, '「그 사람도 끝내 지어 주지 못했소. 그래서 나는 반만 돌아갔지.」'),
  ('de300000-0000-4000-8002-000000000105', 4, '고개 너머에서 낮은 울음소리가 났다. 말이 귀를 세웠다.'),
  ('de300000-0000-4000-8002-000000000105', 5, '「무휼.」 도하가 말했다. 「무휼이라 하겠소.」'),
  ('de300000-0000-4000-8002-000000000105', 6, '사냥꾼의 옷자락에 색이 번졌다. 갈라졌던 물감이 한 올씩 아물었다.'),
  ('de300000-0000-4000-8002-000000000105', 7, '숲이 조용해졌다. 두 사람은 금빛 줄무늬가 나무 사이로 지나가는 것을 보았다.');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000106', 'de300000-0000-4000-8001-000000000001', 6, '장례 전날', '', 'pass', false, null, null, null, '', now() - interval '1 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000106', 1, '장례 전날, 무덤 앞에 등불이 마흔 개 켜졌다.'),
  ('de300000-0000-4000-8002-000000000106', 2, '도하는 빈 벽을 등지고 섰다. 호랑이는 아직 돌아오지 않았다.');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000201', 'de300000-0000-4000-8001-000000000002', 1, '마지막 북소리', '', 'free', false, null, null, now() - interval '0.4 days', '', now() - interval '3 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000201', 1, '북이 멈춘 뒤에도 연화는 돌았다. 치맛자락이 젖은 흙을 쓸었다.'),
  ('de300000-0000-4000-8002-000000000201', 2, '성벽 위의 불빛이 하나씩 꺼지고 있었다. 남은 불빛은 모두 적의 것이었다.'),
  ('de300000-0000-4000-8002-000000000201', 3, '「그만두어라. 들을 사람이 없다.」 늙은 악사가 말했다.'),
  ('de300000-0000-4000-8002-000000000201', 4, '「보는 사람은 있어요.」'),
  ('de300000-0000-4000-8002-000000000201', 5, '연화가 턱으로 가리킨 곳에 말을 탄 사람이 서 있었다. 칼은 칼집에 들어 있었다.'),
  ('de300000-0000-4000-8002-000000000201', 6, '「누구를 위한 춤이냐.」 그가 물었다.'),
  ('de300000-0000-4000-8002-000000000201', 7, '연화는 대답 대신 한 바퀴를 더 돌았다. 발끝이 멈춘 자리에 왕의 인장이 묻혀 있었다.');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000202', 'de300000-0000-4000-8001-000000000002', 2, '인장이 묻힌 자리', '', 'free', false, null, null, null, '', now() - interval '3 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000202', 1, '새벽까지 비가 내렸다. 마당의 발자국은 모두 지워졌다.'),
  ('de300000-0000-4000-8002-000000000202', 2, '연화는 자신이 멈춘 자리를 눈으로 세었다. 우물에서 열두 걸음, 회화나무에서 아홉 걸음.'),
  ('de300000-0000-4000-8002-000000000202', 3, '「열흘 뒤에 다시 추어라.」 적장이 말했다. 「그때는 북을 쳐 주마.」');
insert into public.story_episodes (id, work_id, episode_no, title, intro, access, is_published, published_at, approved_at, review_requested_at, review_note, created_at) values ('de300000-0000-4000-8002-000000000301', 'de300000-0000-4000-8001-000000000003', 1, '비어 있는 고리', '', 'free', false, null, null, null, '', now() - interval '3 days');
insert into public.story_paragraphs (episode_id, paragraph_no, body) values ('de300000-0000-4000-8002-000000000301', 1, '고리는 열세 개였고 장식은 열두 개였다.'),
  ('de300000-0000-4000-8002-000000000301', 2, '서린은 확대경을 당겼다. 빈 고리 안쪽에 바늘로 긁은 듯한 글자가 있었다.'),
  ('de300000-0000-4000-8002-000000000301', 3, '「이름이네.」'),
  ('de300000-0000-4000-8002-000000000301', 4, '천오백 년 동안 아무도 읽지 않은 이름이었다.');
alter table public.story_works enable trigger story_works_before_trg;
alter table public.story_episodes enable trigger story_episodes_before_trg;
insert into public.story_episode_edits (episode_id, title, access, paragraphs, requested_at, note) values ('de300000-0000-4000-8002-000000000103', '세 번째 화살', 'pass', array['사냥꾼의 화살통에는 화살이 다섯 대 있었다. 도하가 그렇게 그렸다. 지금은 네 대였다.','산길 초입의 소나무에 화살 한 대가 박혀 있었다. 깃은 붉었고, 만지자 손가락에 물감이 묻어났다.','「먼저 다녀갔군.」','도하는 화살을 뽑아 허리에 찼다. 무게가 없었다. 그런데도 허리띠가 아래로 처졌다.','두 번째 화살은 개울가 바위에 있었다. 바위가 두 쪽으로 갈라져 있었다.','세 번째 화살은 사람의 문 앞에 꽂혀 있었다. 스승의 집이었다.','문은 안에서 잠겨 있었다. 도하가 두드리자 스승의 목소리가 들렸다. 「네가 그린 것이 아니다.」','「무슨 말씀입니까.」','「나는 네 붓을 바꾸어 놓았을 뿐이다. 그 사냥꾼을 처음 그린 사람은 따로 있다.」']::text[], now() - interval '0.1 days', '');
insert into public.mkt_demands (id, owner_id, title, preview, question, starts_on, goal, days, status, opened_at, work_id, start_mail_at, created_at) values ('de300000-0000-4000-8003-000000000001', (select user_id from public.admins order by created_at, user_id limit 1), '책장 너머의 나라', '책장을 넘기자 모래가 쏟아졌다. 모래 위에 작은 발자국이 찍혀 있었다.

「늦었구나.」 책 속의 노인이 말했다. 「네 할아버지는 약속한 날에 왔는데.」

지유는 책을 덮으려 했다. 책은 이미 문이 되어 있었다.', '어떤 인물의 이야기가 가장 궁금한가요?', (now() + interval '30 days')::date, 100, 14, 'open', now() - interval '10 days', null, null, now() - interval '11 days');
insert into public.mkt_angles (id, demand_id, name, intro, audience, is_current, created_at) values ('de300000-0000-4000-8004-000000000011', 'de300000-0000-4000-8003-000000000001', '잃어버린 할아버지', '할아버지가 남긴 낡은 책 안에 나라 하나가 있다. 지유는 할아버지를 찾으러 책장 속으로 들어간다.', '가족 이야기를 좋아하는 독자', false, now() - interval '10 days');
insert into public.mkt_angles (id, demand_id, name, intro, audience, is_current, created_at) values ('de300000-0000-4000-8004-000000000012', 'de300000-0000-4000-8003-000000000001', '책 속의 나라', '책장을 넘기면 다른 나라의 문이 열린다. 돌아오는 길은 마지막 장에 있다. 그런데 마지막 장이 찢겨 있다.', '판타지를 좋아하는 독자', true, now() - interval '5 days');
insert into public.mkt_demands (id, owner_id, title, preview, question, starts_on, goal, days, status, opened_at, work_id, start_mail_at, created_at) values ('de300000-0000-4000-8003-000000000002', (select user_id from public.admins order by created_at, user_id limit 1), '벽화 속의 사냥꾼', '', '', (now() - interval '56 days')::date, 60, 14, 'open', now() - interval '78 days', 'de300000-0000-4000-8001-000000000001', now() - interval '56 days', now() - interval '79 days');
update public.mkt_demands set status = 'closed' where id = 'de300000-0000-4000-8003-000000000002';
insert into public.mkt_angles (id, demand_id, name, intro, audience, is_current, created_at) values ('de300000-0000-4000-8004-000000000021', 'de300000-0000-4000-8003-000000000002', '움직이는 벽화', '무덤 벽에 그려진 사냥꾼이 어느 밤 활을 내렸다. 그림을 그린 화공이 그 까닭을 찾아 나선다.', '미스터리를 좋아하는 독자', true, now() - interval '78 days');
insert into public.mkt_decisions (id, demand_id, angle_id, decision, reason, expect, visitors, signups, created_at) values
 ('de300000-0000-4000-8007-000000000001', 'de300000-0000-4000-8003-000000000001', 'de300000-0000-4000-8004-000000000011', 'again', '방문은 많은데 신청이 적어서 소개를 바꿔 봐요', '신청하는 사람이 두 배로 늘 것 같아요', 212, 17, now() - interval '5 days'),
 ('de300000-0000-4000-8007-000000000002', 'de300000-0000-4000-8003-000000000002', 'de300000-0000-4000-8004-000000000021', 'start', '신청이 목표를 넘었어요', '끝까지 읽는 분이 절반은 될 것 같아요', 398, 71, now() - interval '60 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000001', 'demo001', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000101', null, null, 'instagram', '벽화 속의 사냥꾼 1화 · 횃불이 꺼진 뒤', array['무덤 안에는 바람이 없었다. 그런데도 횃불이 한쪽으로 누웠다.

도하는 붓을 멈추고 귀를 기울였다. 돌벽 너머에서 말이 숨을 몰아쉬는 소리가 났다.

「거기 누구요.」','대답은 없었다. 도하는 물감 그릇을 내려놓고 벽을 올려다보았다. 낮에 그린 사냥꾼이 그 자리에 있었다. 검은 말, 붉은 깃, 끝까지 당긴 활.

아니, 활이 내려와 있었다.

도하는 눈을 비볐다. 분명히 시위를 귀까지 당겨 그렸다. 스승이 세 번이나 고쳐 그리게 한 팔이었다.

「잠이 모자란 게지.」','혼잣말이 돌벽에 부딪혀 돌아왔다. 돌아온 목소리는 도하의 것보다 조금 낮았다.']::text[], '벽화 속의 사냥꾼 1화 · 횃불이 꺼진 뒤
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '55.9 days', now() - interval '55.949999999999996 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000002', 'demo002', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000101', null, null, 'threads', '벽화 속의 사냥꾼 1화 · 횃불이 꺼진 뒤', array['무덤 안에는 바람이 없었다. 그런데도 횃불이 한쪽으로 누웠다.

도하는 붓을 멈추고 귀를 기울였다. 돌벽 너머에서 말이 숨을 몰아쉬는 소리가 났다.

「거기 누구요.」

대답은 없었다. 도하는 물감 그릇을 내려놓고 벽을 올려다보았다. 낮에 그린 사냥꾼이 그 자리에 있었다. 검은 말, 붉은 깃, 끝까지 당긴 활.

아니, 활이 내려와 있었다.

도하는 눈을 비볐다. 분명히 시위를 귀까지 당겨 그렸다. 스승이 세 번이나 고쳐 그리게 한 팔이었다.

「잠이 모자란 게지.」

혼잣말이 돌벽에 부딪혀 돌아왔다. 돌아온 목소리는 도하의 것보다 조금 낮았다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '55.699999999999996 days', now() - interval '55.74999999999999 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000003', 'demo003', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000101', null, null, 'x', '벽화 속의 사냥꾼 1화 · 횃불이 꺼진 뒤', array['무덤 안에는 바람이 없었다. 그런데도 횃불이 한쪽으로 누웠다.

도하는 붓을 멈추고 귀를 기울였다. 돌벽 너머에서 말이 숨을 몰아쉬는 소리가 났다.

「거기 누구요.」','대답은 없었다. 도하는 물감 그릇을 내려놓고 벽을 올려다보았다. 낮에 그린 사냥꾼이 그 자리에 있었다. 검은 말, 붉은 깃, 끝까지 당긴 활.

아니, 활이 내려와 있었다.

도하는 눈을 비볐다. 분명히 시위를 귀까지 당겨 그렸다. 스승이 세 번이나 고쳐 그리게 한 팔이었다.

「잠이 모자란 게지.」','혼잣말이 돌벽에 부딪혀 돌아왔다. 돌아온 목소리는 도하의 것보다 조금 낮았다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '55.5 days', now() - interval '55.55 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000004', 'demo004', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000101', null, null, 'youtube', '벽화 속의 사냥꾼 1화 · 횃불이 꺼진 뒤', '{}'::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '55.3 days', now() - interval '55.349999999999994 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000005', 'demo005', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000102', null, null, 'instagram', '벽화 속의 사냥꾼 2화 · 호랑이가 비운 자리', array['날이 밝자 도하는 벽 앞에 다시 섰다. 사냥꾼은 처음 그린 모습 그대로였다. 비어 있는 것은 호랑이의 자리였다.

금빛 줄무늬가 있던 곳에 마른 흙벽만 남아 있었다. 긁어낸 자국도, 덧칠한 자국도 없었다.

「그리다 만 것이냐.」 감독관이 물었다.

「아닙니다. 어제는 있었습니다.」','감독관은 웃지 않았다. 그는 문 쪽을 돌아보고 목소리를 낮추었다. 「지난밤 아랫마을에서 소 두 마리가 없어졌다.」

도하는 손끝에 묻은 금가루를 내려다보았다. 새벽에 씻어 낸 물감이 다시 묻어 있었다.

「장례까지 이레 남았다. 그 전에 호랑이를 제자리에 돌려놓아라.」','「그림을 다시 그리라는 말씀입니까.」']::text[], '벽화 속의 사냥꾼 2화 · 호랑이가 비운 자리
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '48.9 days', now() - interval '48.949999999999996 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000006', 'demo006', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000102', null, null, 'threads', '벽화 속의 사냥꾼 2화 · 호랑이가 비운 자리', array['날이 밝자 도하는 벽 앞에 다시 섰다. 사냥꾼은 처음 그린 모습 그대로였다. 비어 있는 것은 호랑이의 자리였다.

금빛 줄무늬가 있던 곳에 마른 흙벽만 남아 있었다. 긁어낸 자국도, 덧칠한 자국도 없었다.

「그리다 만 것이냐.」 감독관이 물었다.

「아닙니다. 어제는 있었습니다.」

감독관은 웃지 않았다. 그는 문 쪽을 돌아보고 목소리를 낮추었다. 「지난밤 아랫마을에서 소 두 마리가 없어졌다.」

도하는 손끝에 묻은 금가루를 내려다보았다. 새벽에 씻어 낸 물감이 다시 묻어 있었다.

「장례까지 이레 남았다. 그 전에 호랑이를 제자리에 돌려놓아라.」

「그림을 다시 그리라는 말씀입니까.」']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '48.699999999999996 days', now() - interval '48.74999999999999 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000007', 'demo007', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000102', null, null, 'x', '벽화 속의 사냥꾼 2화 · 호랑이가 비운 자리', array['날이 밝자 도하는 벽 앞에 다시 섰다. 사냥꾼은 처음 그린 모습 그대로였다. 비어 있는 것은 호랑이의 자리였다.

금빛 줄무늬가 있던 곳에 마른 흙벽만 남아 있었다. 긁어낸 자국도, 덧칠한 자국도 없었다.

「그리다 만 것이냐.」 감독관이 물었다.

「아닙니다. 어제는 있었습니다.」','감독관은 웃지 않았다. 그는 문 쪽을 돌아보고 목소리를 낮추었다. 「지난밤 아랫마을에서 소 두 마리가 없어졌다.」

도하는 손끝에 묻은 금가루를 내려다보았다. 새벽에 씻어 낸 물감이 다시 묻어 있었다.

「장례까지 이레 남았다. 그 전에 호랑이를 제자리에 돌려놓아라.」','「그림을 다시 그리라는 말씀입니까.」']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '48.5 days', now() - interval '48.55 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000008', 'demo008', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000103', null, null, 'instagram', '벽화 속의 사냥꾼 3화 · 세 번째 화살', array['사냥꾼의 화살통에는 화살이 다섯 대 있었다. 도하가 그렇게 그렸다. 지금은 네 대였다.

산길 초입의 소나무에 화살 한 대가 박혀 있었다. 깃은 붉었고, 만지자 손가락에 물감이 묻어났다.

「먼저 다녀갔군.」

도하는 화살을 뽑아 허리에 찼다. 무게가 없었다. 그러나 허리띠는 아래로 처졌다.','두 번째 화살은 개울가 바위에 있었다. 바위가 두 쪽으로 갈라져 있었다.

세 번째 화살은 사람의 문 앞에 꽂혀 있었다. 스승의 집이었다.

문은 안에서 잠겨 있었다. 도하가 두드리자 스승의 목소리가 들렸다. 「네가 그린 것이 아니다.」

「무슨 말씀입니까.」']::text[], '벽화 속의 사냥꾼 3화 · 세 번째 화살
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '34.9 days', now() - interval '34.949999999999996 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000009', 'demo009', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000103', null, null, 'threads', '벽화 속의 사냥꾼 3화 · 세 번째 화살', array['사냥꾼의 화살통에는 화살이 다섯 대 있었다. 도하가 그렇게 그렸다. 지금은 네 대였다.

산길 초입의 소나무에 화살 한 대가 박혀 있었다. 깃은 붉었고, 만지자 손가락에 물감이 묻어났다.

「먼저 다녀갔군.」

도하는 화살을 뽑아 허리에 찼다. 무게가 없었다. 그러나 허리띠는 아래로 처졌다.

두 번째 화살은 개울가 바위에 있었다. 바위가 두 쪽으로 갈라져 있었다.

세 번째 화살은 사람의 문 앞에 꽂혀 있었다. 스승의 집이었다.

문은 안에서 잠겨 있었다. 도하가 두드리자 스승의 목소리가 들렸다. 「네가 그린 것이 아니다.」

「무슨 말씀입니까.」']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '34.699999999999996 days', now() - interval '34.74999999999999 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000010', 'demo010', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000103', null, null, 'x', '벽화 속의 사냥꾼 3화 · 세 번째 화살', array['사냥꾼의 화살통에는 화살이 다섯 대 있었다. 도하가 그렇게 그렸다. 지금은 네 대였다.

산길 초입의 소나무에 화살 한 대가 박혀 있었다. 깃은 붉었고, 만지자 손가락에 물감이 묻어났다.

「먼저 다녀갔군.」

도하는 화살을 뽑아 허리에 찼다. 무게가 없었다. 그러나 허리띠는 아래로 처졌다.','두 번째 화살은 개울가 바위에 있었다. 바위가 두 쪽으로 갈라져 있었다.

세 번째 화살은 사람의 문 앞에 꽂혀 있었다. 스승의 집이었다.

문은 안에서 잠겨 있었다. 도하가 두드리자 스승의 목소리가 들렸다. 「네가 그린 것이 아니다.」

「무슨 말씀입니까.」']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '34.5 days', now() - interval '34.55 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000011', 'demo011', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000103', null, null, 'youtube', '벽화 속의 사냥꾼 3화 · 세 번째 화살', '{}'::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '34.3 days', now() - interval '34.349999999999994 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000012', 'demo012', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000104', null, null, 'instagram', '벽화 속의 사냥꾼 4화 · 처음 그린 사람', array['스승은 궤짝 밑에서 낡은 비단을 꺼냈다. 비단에는 똑같은 사냥꾼이 그려져 있었다. 얼굴만 비어 있었다.

「예순 해 전 그림이다. 그때도 호랑이가 먼저 나갔다.」

도하는 빈 얼굴을 오래 들여다보았다. 자신이 벽에 그린 얼굴은 누구를 보고 그린 것도 아니었다. 손이 저절로 움직였다.','「그 사람은 어떻게 되었습니까.」

「호랑이를 따라갔다. 그리고 돌아오지 않았다.」

밖에서 말발굽 소리가 멈추었다. 문틈으로 흙냄새와 물감 냄새가 함께 들어왔다.

「도하야.」 스승이 비단을 접었다. 「얼굴을 그려 준 것은 너다. 그러니 저 사람은 네 말만 듣는다.」','도하는 빗장을 풀었다. 말 위의 사냥꾼이 활을 내리고 고개를 숙였다.']::text[], '벽화 속의 사냥꾼 4화 · 처음 그린 사람
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '20.9 days', now() - interval '20.95 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000013', 'demo013', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000104', null, null, 'threads', '벽화 속의 사냥꾼 4화 · 처음 그린 사람', array['스승은 궤짝 밑에서 낡은 비단을 꺼냈다. 비단에는 똑같은 사냥꾼이 그려져 있었다. 얼굴만 비어 있었다.

「예순 해 전 그림이다. 그때도 호랑이가 먼저 나갔다.」

도하는 빈 얼굴을 오래 들여다보았다. 자신이 벽에 그린 얼굴은 누구를 보고 그린 것도 아니었다. 손이 저절로 움직였다.

「그 사람은 어떻게 되었습니까.」

「호랑이를 따라갔다. 그리고 돌아오지 않았다.」

밖에서 말발굽 소리가 멈추었다. 문틈으로 흙냄새와 물감 냄새가 함께 들어왔다.

「도하야.」 스승이 비단을 접었다. 「얼굴을 그려 준 것은 너다. 그러니 저 사람은 네 말만 듣는다.」

도하는 빗장을 풀었다. 말 위의 사냥꾼이 활을 내리고 고개를 숙였다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '20.7 days', now() - interval '20.75 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000014', 'demo014', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000104', null, null, 'x', '벽화 속의 사냥꾼 4화 · 처음 그린 사람', array['스승은 궤짝 밑에서 낡은 비단을 꺼냈다. 비단에는 똑같은 사냥꾼이 그려져 있었다. 얼굴만 비어 있었다.

「예순 해 전 그림이다. 그때도 호랑이가 먼저 나갔다.」

도하는 빈 얼굴을 오래 들여다보았다. 자신이 벽에 그린 얼굴은 누구를 보고 그린 것도 아니었다. 손이 저절로 움직였다.','「그 사람은 어떻게 되었습니까.」

「호랑이를 따라갔다. 그리고 돌아오지 않았다.」

밖에서 말발굽 소리가 멈추었다. 문틈으로 흙냄새와 물감 냄새가 함께 들어왔다.

「도하야.」 스승이 비단을 접었다. 「얼굴을 그려 준 것은 너다. 그러니 저 사람은 네 말만 듣는다.」','도하는 빗장을 풀었다. 말 위의 사냥꾼이 활을 내리고 고개를 숙였다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '20.5 days', now() - interval '20.55 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000015', 'demo015', 'episode', 'de300000-0000-4000-8001-000000000001', 'de300000-0000-4000-8002-000000000104', null, null, 'youtube', '벽화 속의 사냥꾼 4화 · 처음 그린 사람', '{}'::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'ready', null, null, now() - interval '0.5 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000016', 'demo016', 'work', 'de300000-0000-4000-8001-000000000001', null, null, null, 'instagram', '벽화 속의 사냥꾼', array['고구려의 화공 도하는 왕의 무덤 안쪽 벽에 사냥 그림을 그린다. 그림을 마친 밤, 말을 탄 사냥꾼이 활을 내리고 도하를 돌아본다. 벽화가 움직인 까닭을 찾아 도하는 횃불을 들고 무덤으로 다시 들어간다.']::text[], '벽화 속의 사냥꾼
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '55 days', now() - interval '55.05 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000017', 'demo017', 'work', 'de300000-0000-4000-8001-000000000001', null, null, null, 'threads', '벽화 속의 사냥꾼', array['고구려의 화공 도하는 왕의 무덤 안쪽 벽에 사냥 그림을 그린다. 그림을 마친 밤, 말을 탄 사냥꾼이 활을 내리고 도하를 돌아본다. 벽화가 움직인 까닭을 찾아 도하는 횃불을 들고 무덤으로 다시 들어간다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'posted', null, now() - interval '54 days', now() - interval '54.05 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000018', 'demo018', 'work', 'de300000-0000-4000-8001-000000000001', null, null, null, 'x', '벽화 속의 사냥꾼', array['고구려의 화공 도하는 왕의 무덤 안쪽 벽에 사냥 그림을 그린다. 그림을 마친 밤, 말을 탄 사냥꾼이 활을 내리고 도하를 돌아본다. 벽화가 움직인 까닭을 찾아 도하는 횃불을 들고 무덤으로 다시 들어간다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'ready', now() + interval '1 day', null, now() - interval '0.5 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000019', 'demo019', 'work', 'de300000-0000-4000-8001-000000000001', null, null, null, 'youtube', '벽화 속의 사냥꾼', array['고구려의 화공 도하는 왕의 무덤 안쪽 벽에 사냥 그림을 그린다. 그림을 마친 밤, 말을 탄 사냥꾼이 활을 내리고 도하를 돌아본다. 벽화가 움직인 까닭을 찾아 도하는 횃불을 들고 무덤으로 다시 들어간다.

(화면을 보여 드리려고 넣은 예시 작품입니다. 실제 연재작이 아닙니다.)']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼 #판타지 #미스터리 #액션', 'ready', now() + interval '3 days', null, now() - interval '0.5 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000020', 'demo020', 'demand', null, null, 'de300000-0000-4000-8003-000000000001', 'de300000-0000-4000-8004-000000000012', 'instagram', '책장 너머의 나라', array['책장을 넘기면 다른 나라의 문이 열린다. 돌아오는 길은 마지막 장에 있다. 그런데 마지막 장이 찢겨 있다.']::text[], '책장 너머의 나라
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#책장너머의나라', 'posted', null, now() - interval '9.9 days', now() - interval '9.950000000000001 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000021', 'demo021', 'demand', null, null, 'de300000-0000-4000-8003-000000000001', 'de300000-0000-4000-8004-000000000012', 'threads', '책장 너머의 나라', array['책장을 넘기면 다른 나라의 문이 열린다. 돌아오는 길은 마지막 장에 있다. 그런데 마지막 장이 찢겨 있다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#책장너머의나라', 'posted', null, now() - interval '9.8 days', now() - interval '9.850000000000001 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000022', 'demo022', 'demand', null, null, 'de300000-0000-4000-8003-000000000001', 'de300000-0000-4000-8004-000000000012', 'x', '책장 너머의 나라', array['책장을 넘기면 다른 나라의 문이 열린다. 돌아오는 길은 마지막 장에 있다. 그런데 마지막 장이 찢겨 있다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#책장너머의나라', 'posted', null, now() - interval '9.700000000000001 days', now() - interval '9.750000000000002 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000023', 'demo023', 'demand', null, null, 'de300000-0000-4000-8003-000000000002', 'de300000-0000-4000-8004-000000000021', 'instagram', '벽화 속의 사냥꾼', array['무덤 벽에 그려진 사냥꾼이 어느 밤 활을 내렸다. 그림을 그린 화공이 그 까닭을 찾아 나선다.']::text[], '벽화 속의 사냥꾼
이어지는 이야기는 프로필 링크에서 볼 수 있어요.', '#벽화속의사냥꾼', 'posted', null, now() - interval '77.9 days', now() - interval '77.95 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000024', 'demo024', 'demand', null, null, 'de300000-0000-4000-8003-000000000002', 'de300000-0000-4000-8004-000000000021', 'threads', '벽화 속의 사냥꾼', array['무덤 벽에 그려진 사냥꾼이 어느 밤 활을 내렸다. 그림을 그린 화공이 그 까닭을 찾아 나선다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼', 'posted', null, now() - interval '77.80000000000001 days', now() - interval '77.85000000000001 days');
insert into public.mkt_posts (id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, created_at) values ('de300000-0000-4000-8005-000000000025', 'demo025', 'demand', null, null, 'de300000-0000-4000-8003-000000000002', 'de300000-0000-4000-8004-000000000021', 'x', '벽화 속의 사냥꾼', array['무덤 벽에 그려진 사냥꾼이 어느 밤 활을 내렸다. 그림을 그린 화공이 그 까닭을 찾아 나선다.']::text[], '이어지는 이야기는 여기에서 볼 수 있어요.', '#벽화속의사냥꾼', 'posted', null, now() - interval '77.7 days', now() - interval '77.75 days');
insert into public.mkt_goals (work_id, metric, target) values ('de300000-0000-4000-8001-000000000001', 'inflow', 5), ('de300000-0000-4000-8001-000000000001', 'complete', 55), ('de300000-0000-4000-8001-000000000001', 'next', 50), ('de300000-0000-4000-8001-000000000001', 'fan', 3), ('de300000-0000-4000-8001-000000000001', 'revisit', 12);
insert into public.mkt_changes (id, work_id, item, channel, metric, before_text, after_text, expect, days, started_at, decision, decided_at) values
 ('de300000-0000-4000-8006-000000000001', 'de300000-0000-4000-8001-000000000001', '나누는 자리', 'instagram', 'complete', '앞에서부터 5문단만 실었어요', '활시위 소리가 나는 장면까지 8문단을 실었어요', '궁금한 채로 들어오면 끝까지 볼 것 같아요', 14, now() - interval '16 days', null, null),
 ('de300000-0000-4000-8006-000000000002', 'de300000-0000-4000-8001-000000000001', '올리는 시각', 'threads', 'complete', '낮 12시에 올렸어요', '밤 10시에 올렸어요', '밤에 읽는 분이 더 많을 것 같아요', 14, now() - interval '6 days', null, null),
 ('de300000-0000-4000-8006-000000000003', 'de300000-0000-4000-8001-000000000001', '회차 끝의 다음 화 안내', null, 'next', '다음 화 제목만 보였어요', '다음 화의 첫 문장을 함께 보여요', '이어서 읽는 분이 늘 것 같아요', 14, now() - interval '34 days', 'keep', now() - interval '19 days');
-- 방문 기록: 가짜 방문자 2,600명이 최근 56일 동안 들른 것처럼 넣는다
do $$
declare
  w constant uuid := 'de300000-0000-4000-8001-000000000001';
  i int; n int; a text; t timestamptz; days float; pid uuid; ch text; e record; stop boolean; pdone float; pnext float; visit int; ps int;
  d record; ang uuid; r float;
begin
  perform setseed(0.42);
  for i in 1..2600 loop
    a := 'demo-visitor-' || lpad(i::text, 6, '0');
    days := 55.8 * random();
    t := now() - days * interval '1 day';
    for visit in 1..2 loop
      if visit = 2 then
        exit when random() > 0.17;
        t := t + (1 + random() * 5) * interval '1 day';
        exit when t > now();
      end if;
      days := extract(epoch from now() - t) / 86400;
      pid := null; ch := null;
      if random() < 0.86 then
        select p.id, p.channel into pid, ch from public.mkt_posts p
         where p.work_id = w and p.status = 'posted' and p.posted_at <= t
         order by -ln(1 - random()) / ((case p.channel when 'instagram' then 5 when 'threads' then 3.4 when 'x' then 1.9 else 1.3 end) / (1 + extract(epoch from t - p.posted_at) / 86400 / 6)) limit 1;
      end if;
      if pid is null then insert into public.mkt_hits (anon_id, kind, work_id, at) values (a, 'work', w, t);
      else insert into public.mkt_hits (anon_id, kind, post_id, at) values (a, 'click', pid, t); end if;
      if random() < 0.82 then
        pdone := case when ch = 'instagram' then case when days <= 16 then 0.63 else 0.45 end when ch = 'threads' then 0.61 when ch = 'x' then 0.52 when ch = 'youtube' then 0.40 else 0.66 end;
        pnext := case when days <= 34 then 0.58 else 0.41 end;
        n := 0;
        for e in select id, paragraph_count as pc from public.story_episodes where work_id = w and is_published and published_at <= t and episode_no >= visit order by episode_no loop
          n := n + 1;
          insert into public.story_events (anon_id, platform, event, work_id, episode_id, created_at) values (a, 'web', 'episode_open', w, e.id, t + n * interval '6 minutes' - interval '5 minutes');
          stop := random() > pdone;
          ps := case when stop then 1 + floor(random() * (e.pc - 1))::int else e.pc end;
          insert into public.story_events (anon_id, platform, event, work_id, episode_id, paragraph_no, created_at) values (a, 'web', 'episode_exit', w, e.id, ps, t + n * interval '6 minutes' - interval '1 minute');
          exit when stop or random() > pnext;
          pdone := 0.8;
        end loop;
        if visit = 1 and not coalesce(stop, true) and random() < 0.075 then
          insert into public.usage_events (anon_id, event, page, props, created_at) values (a, 'signup', '/signup', '{"demo": true}', t + n * interval '6 minutes' + interval '1 minute');
        end if;
      end if;
    end loop;
  end loop;

  -- 채널에서 본 횟수: 게시물마다 이레 간격으로 적은 것처럼
  insert into public.mkt_stats (post_id, measured_at, views)
  select p.id, m.at, greatest(20, round((select count(*) from public.mkt_hits h where h.post_id = p.id and h.at <= m.at)
           * case p.channel when 'instagram' then 17 when 'threads' then 21 when 'x' then 34 else 26 end * (1 + (ascii(right(p.code, 1)) % 5) * 0.06)))::int
    from public.mkt_posts p cross join lateral (select g as at from generate_series(p.posted_at + interval '2 days', now(), interval '7 days') g) m
   where p.work_id = w and p.status = 'posted';

  -- 수요 알아보기 둘: 소개 페이지를 본 사람, 관심, 질문의 답, 알림 신청(없는 주소라 메일이 가지 않는다)
  for d in select x.id, x.opened_at, (select max(p.posted_at) from public.mkt_posts p where p.demand_id = x.id) as posted, x.question,
                  case when x.status = 'open' then 520 else 398 end as cnt, case when x.status = 'open' then now() else x.opened_at + interval '14 days' end as until
             from public.mkt_demands x where x.id::text like 'de300000-%' order by x.id loop
    for i in 1..d.cnt loop
      a := 'demo-visitor-' || case when d.question = '' then 'c' else 'd' end || lpad(i::text, 5, '0');
      t := d.posted + random() * (d.until - d.posted);
      select g.id into ang from public.mkt_angles g where g.demand_id = d.id and g.created_at <= t order by g.created_at desc limit 1;
      if random() < 0.88 then
        select p.id into pid from public.mkt_posts p where p.demand_id = d.id
         order by -ln(1 - random()) / case p.channel when 'instagram' then 4 when 'threads' then 3 else 1.6 end limit 1;
        insert into public.mkt_hits (anon_id, kind, post_id, demand_id, angle_id, at) values (a, 'click', pid, d.id, ang, t);
      end if;
      insert into public.mkt_hits (anon_id, kind, demand_id, angle_id, at) values (a, 'view', d.id, ang, t + interval '2 seconds');
      r := random();
      if r < 0.62 and d.question <> '' then insert into public.mkt_hits (anon_id, kind, demand_id, angle_id, at) values (a, 'preview_open', d.id, ang, t + interval '20 seconds'); end if;
      if r < 0.41 and d.question <> '' then insert into public.mkt_hits (anon_id, kind, demand_id, angle_id, at) values (a, 'preview_done', d.id, ang, t + interval '80 seconds'); end if;
      if r < 0.34 then insert into public.mkt_interests (demand_id, anon_id, angle_id, at) values (d.id, a, ang, t + interval '90 seconds'); end if;
      if r < (case when d.question = '' then 0.18 when ang = 'de300000-0000-4000-8004-000000000012' then 0.21 else 0.09 end) then
        insert into public.mkt_signups (demand_id, angle_id, email, anon_id, consent_version, token_hash, confirmed_at, start_mail_at, last_mail_at, created_at)
        values (d.id, ang, a || '@example.invalid', a, 'demo', md5(a) || md5(a || 'x'), t + interval '5 minutes', t + interval '5 minutes', t, t);
      end if;
    end loop;
  end loop;
  insert into public.mkt_answers (demand_id, anon_id, body, at)
  select 'de300000-0000-4000-8003-000000000001', 'demo-visitor-d' || lpad((x.no * 7)::text, 5, '0'), x.body, now() - x.no * interval '9 hours'
    from unnest(array['할아버지가 왜 책 속으로 갔는지 궁금해요','책 속의 노인이 누구인지 알고 싶어요','지유가 혼자 들어가는지 친구와 가는지 궁금합니다','찢긴 마지막 장을 가져간 사람이요','노인과 할아버지가 어떤 약속을 했는지요','지유가 돌아올 수 있는지가 제일 궁금해요','책을 처음 만든 사람 이야기도 보고 싶어요','발자국의 주인이 누구일까요','할머니도 이 책을 알고 있었을 것 같아요','책 속 나라의 아이들 이야기요','노인이 착한 사람인지 모르겠어요','할아버지의 젊은 시절이 나오면 좋겠어요']) with ordinality x(body, no);
  -- 결정할 때의 숫자를 그때까지의 기록과 맞춘다
  update public.mkt_decisions c set
    visitors = (select count(distinct h.anon_id) from public.mkt_hits h where h.demand_id = c.demand_id and h.kind = 'view' and h.at < c.created_at),
    signups = (select count(*) from public.mkt_signups g where g.demand_id = c.demand_id and g.confirmed_at < c.created_at)
   where c.demand_id::text like 'de300000-%';
end $$;

commit;

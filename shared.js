window.EX = (function () {
  'use strict';

  /* ───────── 환율 ───────── */
  const BASE = 1000;                 // 시작 환율: 1달러 = 1,000원
  const RATE = { up: 2000, down: 500 };
  const ROUNDS = 3;
  const BONUS_ROUND = ROUNDS + 1;
  const LAST_ROUND = ROUNDS;         // 3회차까지. 그 뒤는 '추리판'(망한 사람 보고 대박 맞히기)
  // 모든 회차 무작위. (예전: 1회차 무조건 상승·2회차 무조건 하락 → 먼저 한 반이 소문내면 다음 반은 정답을 알고 고름)
  // 두 방향 비교는 2회차 뒤 비교 화면이 실제 결과와 상관없이 '오르면/내리면'을 나란히 보여 준다.
  // 속보 방향: 3회차 안에 상승·하락이 둘 다 나오되 번갈아 나오지 않게(예: 상승→하락→하락) — 학생이 다음 방향을 예측하지 못하게
  const PLANS = [['up','down','down'],['down','up','up'],['up','up','down'],['down','down','up']];
  const makePlan = () => PLANS[Math.floor(Math.random() * PLANS.length)];
  const directionFor = (round, plan) => (plan && plan[round - 1]) || (Math.random() < .5 ? 'up' : 'down');
  const MULT = () => 1;              // 인생 점수는 이야기 돈 비율대로: 대박(돈 2배) +200만, 망함(반토막) −100만

  /* ───────── 내 돈 (단위: 만원) ─────────
     모두 1,000만원을 들고 시작. 대박이면 늘고 망하면 줄어든다. 최종 순위 = 가진 돈 */
  const START = 1000;
  const PTS = { win: 200, same: 0, lose: -100, pred: 100, quiz: 100, hint: -30, sort: 20, clue: 100, adv: 100 };   // 인생게임: 차이가 적당히 벌어지게(극단적이진 않게)
  const man = n => comma(n) + '만원';
  const plusMan = n => (n > 0 ? '+' : n < 0 ? '−' : '') + comma(Math.abs(n)) + '만원';

  /* ───────── 돈 표시 ───────── */
  const comma = n => Math.round(n).toLocaleString('ko-KR');
  const usd = n => comma(n) + '달러';
  const won = n => n >= 1e8 ? comma(n / 1e8) + '억원' : n >= 1e4 ? comma(n / 1e4) + '만원' : comma(n) + '원';

  /* ───────── 인생 카드 8종 ─────────
     f(환율) = 이 사람에게 돌아오는 결과 / fmt = 표시 방법
     upGood: 환율이 오르면 좋은 사람(true) / 나쁜 사람(false)
     img: 그림 파일을 넣으면 이모지 대신 그림이 나와요 (예: 'img/char_1.png') */
  const CHARS = [
    { id: 1, story: {2:{amt:6000000,what:"가족이 보낸 등록금 600만원",brief:"등록금이 모자라서 가족이 600만 원을 보내 줬어. 달러로 바꿔 학교에 내야 해.",win:"등록금 내고도 남았다! 친구들이랑 피자 파티",lose:"등록금이 모자라… 알바를 더 해야 해"},3:{amt:1500000,what:"비행기표 값 150만원",brief:"방학에 집에 오려고 비행기표를 사야 해. 가족이 보낸 150만 원을 달러로 바꿔.",win:"비행기표 사고 선물까지 샀어",lose:"비행기표가 너무 비싸… 이번 방학엔 못 가"}}, brief: '가족이 보낸 300만 원을 달러로 바꿔서 미국에서 써.', label: '미국 유학생', name: "미국에서 공부하는 학생", e: '', img: 'img/poster-1.webp', color: '#ffb3c7', upGood: false,
      sit: "가족이 한국 돈 300만 원을 보내 줬어. 미국에서 쓰려면 달러로 바꿔야 해.",
      task: '300만원을 달러로 바꾸기', now: '지금 바로 바꿀래', later: '속보 보고 바꿀래',
      role: "미국 학교에 다녀. 한국에서 가족이 보내 준 돈으로 밥을 사 먹고 책도 사.", measure: "미국에서 쓸 생활비", report: {"up": "같은 300만 원을 바꿔도 달러를 덜 받아. 밥과 책을 살 돈이 줄었어.", "down": "같은 300만 원을 바꿨는데 달러를 더 받아. 밥과 책을 살 돈이 늘었어."},
      f: (r, a = 3000000) => a / r, fmt: usd, what: '가족이 보낸 300만원',
      q: '가족이 보낸 300만원은 몇 달러가 될까?', hint: '원 ÷ 환율 = 달러',
      win: '달러가 두 배?! 한 학기 버틸 수 있어', same: '아껴 쓰면 되겠지…', lose: '햄버거 대신 식빵이다,, 배고파' },
    { id: 2, story: {2:{amt:1000000,what:"동생 입학 선물 100만원",brief:"동생 입학식이 다가와. 100만 원을 달러로 바꿔 동생 책가방·신발 값을 보내.",win:"동생 책가방에 신발까지 사 줬다!",lose:"책가방 하나 겨우… 미안해 동생아"},3:{amt:4000000,what:"지붕 수리비 400만원",brief:"고향 집 지붕을 고쳐야 해. 400만 원을 달러로 바꿔 수리비를 보내.",win:"지붕 고치고도 남았대! 엄마가 웃으셨어",lose:"수리비가 모자라… 다음 달까지 비 새는 집"}}, brief: '월급 200만 원을 달러로 바꿔 고향 가족에게 보내.', label: '외국인 근로자', name: "한국 공장에서 일하는 사람", e: '', img: 'img/poster-2.webp', color: '#ffd59e', upGood: false,
      sit: "외국에서 와서 한국 공장에서 일해. 월급 200만 원을 고향 가족에게 보내. 가족은 달러로 받아.",
      task: '월급 200만원을 달러로 송금', now: '지금 바로 보낼래', later: '속보 보고 보낼래',
      role: "한국 공장에서 일하고 월급을 원으로 받아. 그 돈을 달러로 바꿔 고향 가족에게 보내.", measure: "가족에게 보낼 돈", report: {"up": "달러가 비싸져서 같은 월급으로 살 수 있는 달러가 줄었어. 가족에게 덜 보내게 돼.", "down": "달러가 싸져서 같은 월급으로 달러를 더 많이 살 수 있어. 가족에게 더 보내게 돼."},
      f: (r, a = 2000000) => a / r, fmt: usd, what: '월급 200만원',
      q: '월급 200만원은 몇 달러가 될까?', hint: '원 ÷ 환율 = 달러',
      win: '이번 달은 가족한테 넉넉히 보낸다!', same: '이번 달도 고생했다', lose: '똑같이 일했는데 보낼 돈이 반토막..' },
    { id: 3, story: {2:{amt:1000,what:"쇼핑 돈 1,000달러를 바꾼 원화",brief:"서울 명동에서 화장품이랑 옷을 사려고 1,000달러를 한국 돈으로 바꿔.",win:"원화가 두 배! 쇼핑백이 모자라",lose:"사고 싶은 게 많은데 돈이 반밖에…"},3:{amt:3000,what:"가족 여행비 3,000달러를 바꾼 원화",brief:"이번엔 가족이랑 제주도 여행! 3,000달러를 한국 돈으로 바꿔.",win:"제주도에서 흑돼지 실컷 먹었다",lose:"제주도 여행을 하루 줄여야겠어…"}}, brief: '한국 여행 경비 2,000달러를 한국 돈으로 바꿔서 써.', label: '한국 여행 온 미국인', name: "한국으로 여행 온 미국인 관광객", e: '', img: 'img/poster-3.webp', color: '#c9b8ff', upGood: true,
      sit: "미국에서 한국으로 여행 왔어. 여행 경비 2,000달러를 한국 돈으로 바꿔서 밥 먹고 구경할 거야.",
      task: '여행 경비 2,000달러를 원화로 바꾸기', now: '지금 바로 바꿀래', later: '속보 보고 바꿀래',
      role: "미국에 사는 관광객이야. 한국에서 쓰려면 달러를 한국 돈으로 바꿔야 해.", measure: "한국에서 쓸 여행 경비", report: {"up": "같은 2,000달러를 더 많은 원으로 바꿔. 한국에서 더 많이 먹고 구경할 수 있어.", "down": "같은 2,000달러를 더 적은 원으로 바꿔. 한국에서 쓸 돈이 줄었어."},
      f: (r, a = 2000) => a * r, fmt: won, what: '여행 경비 2,000달러를 바꾼 원화',
      q: '여행 경비 2,000달러는 원화로 얼마일까?', hint: '달러 × 환율 = 원',
      win: 'Wow! 한국 여행이 두 배로 즐거워', same: 'Okay, 계획대로 여행해', lose: 'Oh no… 떡볶이만 먹어야겠어' },
    { id: 4, story: {2:{amt:100000000,what:"1억원으로 들여올 수 있는 아이폰",brief:"새 학기 시즌! 1억 원으로 아이폰(1대 1,000달러)을 들여와.",win:"학생 손님들한테 다 팔 만큼 들여왔다",lose:"새 학기인데 물건이 모자라…"},3:{amt:300000000,what:"3억원으로 들여올 수 있는 아이폰",brief:"연말 선물 시즌이야. 3억 원으로 아이폰(1대 1,000달러)을 최대한 많이 들여와.",win:"크리스마스 선물로 불티나게 팔리겠다",lose:"선물 시즌에 창고가 텅텅…"}}, brief: '아이폰을 1대 1,000달러에 사 와서 한국에서 팔아.', label: '수입 사장님', name: "아이폰을 사 오는 사장님", e: '', img: 'img/poster-4.webp', color: '#b8e2ff', upGood: false,
      sit: "가게에 쓸 돈은 2억 원이야. 미국에서 아이폰 한 대를 살 때마다 1,000달러를 내.",
      task: '2억원으로 아이폰 수입하기', now: '지금 바로 수입할래', later: '속보 보고 수입할래',
      role: "미국에서 아이폰을 사 와서 한국 가게에서 팔아. 미국에 아이폰값을 달러로 내.", measure: "가게에 들여올 아이폰", report: {"up": "한 대를 사는 데 100만 원이 들었는데 이제 200만 원이 들어. 같은 돈으로 절반만 사 올 수 있어.", "down": "한 대를 사는 데 100만 원이 들었는데 이제 50만 원이면 돼. 같은 돈으로 두 배를 사 올 수 있어."},
      f: (r, a = 2e8) => a / (r * 1000), fmt: n => comma(n) + '대', what: '2억원으로 들여올 수 있는 아이폰',
      q: '2억원으로 아이폰(1대 1,000달러)을 몇 대 들여올 수 있을까?', hint: '1대 값(원) = 1,000달러 × 환율',
      win: '창고가 꽉 찼다! 사장님 부자 되세요', same: '평소만큼 들여왔다', lose: '반밖에 못 들여와… 손님한테 뭐 팔지?' },
    { id: 5, story: {2:{amt:20000,what:"2만 달러를 갚을 때 드는 원화",brief:"빵집을 넓히려고 미국 은행에서 빌린 2만 달러, 이번 달이 갚는 날이야.",win:"빚 갚고 남은 돈으로 새 오븐 산다",lose:"빵 팔아 번 돈이 빚 갚는 데 다 들어가…"},3:{amt:5000,what:"5천 달러를 갚을 때 드는 원화",brief:"마지막 남은 빚 5천 달러! 이것만 갚으면 끝이야.",win:"빚 끝! 이제 진짜 내 가게다",lose:"마지막 빚이 제일 무겁네…"}}, brief: '미국 은행에서 빌린 1만 달러를 한국 돈으로 바꿔 갚아.', label: '달러 빚진 사장님', name: "미국 은행에 빚을 갚는 사장님", e: '', img: 'img/poster-5.webp', color: '#ffc2a8', upGood: false,
      sit: "은행에 갚을 돈은 1만 달러야. 빌린 달러 수는 그대로야.",
      task: '빚 10,000달러를 원화로 갚기', now: '지금 바로 갚을래', later: '속보 보고 갚을래',
      role: "가게를 열 때 미국 은행에서 달러를 빌렸어. 한국에서 번 돈을 달러로 바꿔서 갚아.", measure: "빚을 갚으려면 필요한 한국 돈", report: {"up": "1만 달러를 사려면 한국 돈을 두 배로 내야 해. 같은 빚을 갚기가 더 힘들어졌어.", "down": "1만 달러를 사는 데 한국 돈이 절반만 들어. 같은 빚을 갚기가 더 쉬워졌어."},
      f: (r, a = 10000) => a * r, fmt: won, what: '갚아야 할 돈(원화)',
      q: '빚 10,000달러를 갚으려면 원화로 얼마가 필요할까?', hint: '달러 × 환율 = 원',
      win: '같은 달러 빚인데, 갚는 데 드는 원화가 줄었어!', same: '천만원 갚고 깔끔하게 끝', lose: '갚을 돈이 왜 이렇게 늘었어?!' },
    { id: 6, story: {2:{amt:3000,what:"3,000달러를 바꾼 원화",brief:"미국 학교에 태블릿을 팔고 3,000달러를 받았어. 이걸 한국 돈으로 바꿔.",win:"같은 태블릿인데 원화가 두 배로 들어왔다!",lose:"팔긴 팔았는데 원화가 반밖에 안 들어와…"},3:{amt:10000,what:"1만 달러를 바꾼 원화",brief:"미국 큰 마트에 갤럭시를 팔고 1만 달러를 받았어. 한국 돈으로 바꿔 새 공장 지을 돈을 모아.",win:"새 공장 짓는 날이 빨라졌다",lose:"공장은 내년에나…"}}, brief: '미국에 갤럭시를 팔고 받은 1,000달러를 한국 돈으로 바꿔.', label: '수출 사장님', name: "갤럭시를 미국에 파는 사장님", e: '', img: 'img/poster-6.webp', color: '#a8f0d4', upGood: true,
      sit: "미국 가게에 갤럭시를 한 대 팔고 1,000달러를 받았어. 이제 한국 돈으로 바꿀 거야.",
      task: '판매 대금 1,000달러를 원화로 바꾸기', now: '지금 바로 바꿀래', later: '속보 보고 바꿀래',
      role: "한국에서 만든 갤럭시를 미국 가게에 팔아. 미국 가게가 갤럭시값을 달러로 줘.", measure: "갤럭시 한 대를 팔고 받는 한국 돈", report: {"up": "똑같이 한 대를 팔았어. 받은 달러를 한국 돈으로 바꾸니 전보다 더 많이 받아.", "down": "똑같이 한 대를 팔았어. 받은 달러를 한국 돈으로 바꾸니 전보다 적게 받아."},
      f: (r, a = 1000) => a * r, fmt: won, what: '1대 팔고 받는 원화',
      q: '1,000달러를 원화로 바꾸면 얼마일까?', hint: '달러 × 환율 = 원',
      win: '같은 폰 팔았는데 돈이 두 배?!', same: '1대 팔아서 100만원, 평소대로', lose: '팔아도 남는 게 없네…' },
    { id: 7, story: {2:{amt:1000,what:"엄마가 받는 생신 용돈",brief:"엄마 생신이야! 1,000달러를 생신 용돈으로 보내 드려. 엄마는 한국 돈으로 바꿔 쓰셔.",win:"엄마: 생일 용돈이 두 배네? 최고의 생일이야",lose:"엄마: 마음만으로도 고마워~ ^^"},3:{amt:3000,what:"엄마가 받는 설날 용돈",brief:"설날이야. 3,000달러를 세뱃돈 겸 용돈으로 엄마께 보내 드려.",win:"엄마: 손주들 세뱃돈까지 넉넉하다!",lose:"엄마: 세뱃돈 좀 줄여야겠다~"}}, brief: '미국에서 받은 월급 중 2,000달러를 한국에 계신 엄마께 용돈으로 보내 드려. 엄마는 한국 돈으로 바꿔 써.', label: '구글 개발자', name: "미국에서 일하는 개발자", e: '', img: 'img/poster-7.webp', color: '#fff0a0', upGood: true,
      sit: "미국 구글에서 일해. 월급에서 2,000달러를 한국에 계신 엄마께 용돈으로 보내 드려. 엄마는 원으로 바꿔서 써.",
      task: '엄마께 용돈 2,000달러 보내기', now: '지금 바로 보낼래', later: '속보 보고 보낼래',
      role: "미국 회사에서 컴퓨터 프로그램을 만들어. 월급을 달러로 받아 한국에 계신 엄마에게 보내.", measure: "엄마가 받는 용돈(한국 돈)", report: {"up": "보낸 달러는 똑같아도 달러 한 장을 더 많은 원으로 바꿀 수 있어. 엄마가 쓸 돈이 늘었어.", "down": "보낸 달러는 똑같아도 달러 한 장을 더 적은 원으로 바꿔. 엄마가 쓸 돈이 줄었어."},
      f: (r, a = 2000) => a * r, fmt: won, what: '엄마가 받는 용돈',
      q: '엄마가 받는 2,000달러는 원화로 얼마일까?', hint: '달러 × 환율 = 원',
      win: '엄마: 같은 2,000달러인데 두 배네? 내 자식 최고', same: '엄마: 고마워~', lose: '엄마: 이번 달은 좀 적네..? ^^' },
    { id: 8, story: {2:{amt:20000,what:"2만 달러로 살 수 있는 주식 수",brief:"케이팝 회사가 좋아! 2만 달러를 한국 돈으로 바꿔 그 회사 주식(1주 10만 원)을 사.",win:"Wow! 케이팝 주식 두 배로 샀어",lose:"Oh no… 응원봉만 샀어"},3:{amt:100000,what:"10만 달러로 살 수 있는 주식 수",brief:"한국 배터리 회사 주식(1주 10만 원)을 사려고 10만 달러를 한국 돈으로 바꿔.",win:"Amazing! 배터리 꽉 충전",lose:"배터리가 반만 찼어…"}}, brief: '미국 사람. 5만 달러를 한국 돈으로 바꿔 한국 회사 주식(1주 10만 원)을 사.', label: '한국 주식 사는 미국인', name: "한국 회사 주식을 사는 미국인", e: '', img: 'img/poster-8.webp', color: '#d7f5a3', upGood: true,
      sit: "5만 달러를 한국 돈으로 바꿔 주식을 살 거야. 주식 한 주의 값은 계속 10만 원이야.",
      task: '5만 달러를 원화로 바꿔 주식 사기', now: '지금 바로 살래', later: '속보 보고 살래',
      role: "미국에 살면서 한국 회사의 주식을 사. 한국 주식은 한국 돈으로 사야 해.", measure: "살 수 있는 한국 주식", report: {"up": "같은 달러를 원으로 바꾸니 한국 돈이 늘었어. 한 주 값이 그대로여서 주식을 더 살 수 있어.", "down": "같은 달러를 원으로 바꾸니 한국 돈이 줄었어. 한 주 값이 그대로여서 주식을 덜 사게 돼."},
      f: (r, a = 50000) => a * r / 100000, fmt: n => comma(n) + '주', what: '살 수 있는 주식 수',
      q: '5만 달러로 한국 회사 주식(1주 10만원)을 몇 주 살 수 있을까?', hint: '달러 × 환율 = 원, 그다음 ÷ 10만원',
      win: 'Wow! 두 배로 샀어!', same: 'Okay, 계획대로 샀어', lose: 'Oh no… 반밖에 못 샀어' }
  ];
  const cById = id => CHARS.find(c => c.id === id);
  // 회차마다 같은 인생이라도 다른 이야기(돈의 흐름과 금액은 같음)
  // 회차마다 이야기와 금액이 달라짐(amt: 그 회차 금액). value(환율) = 그 회차 금액으로 계산한 결과
  const storyOf = (c, round) => { const s = { brief: c.brief, win: c.win, lose: c.lose, what: c.what, amt: undefined, ...(c.story?.[round] || {}) }; s.value = rate => c.f(rate, s.amt); return s; };

  /* ───────── 랜덤 속보 ───────── */
  // 중학교 사회② '외화의 수요와 공급' 요인. 외화 수요 ↑ → 환율 상승 / 외화 공급 ↑ → 환율 하락
  const NEWS = {
    up: [
      { t: '여름방학 해외여행객 증가', why: '여행 가려고 달러를 사려는 사람이 늘어 → 외화 수요 ↑ → 환율 상승' },
      { t: '해외 직구로 수입 증가', why: '수입한 물건값을 달러로 내야 해 → 외화 수요 ↑ → 환율 상승' },
      { t: '미국 유학생 증가', why: '학비와 생활비로 달러가 필요해 → 외화 수요 ↑ → 환율 상승' },
      { t: '한국인의 해외 주식 투자 증가', why: '외국 주식을 사려면 달러가 필요해 → 외화 수요 ↑ → 환율 상승' },
      { t: '한국 기업, 외채 상환', why: '빚을 갚으려고 달러를 사야 해 → 외화 수요 ↑ → 환율 상승' }
    ],
    down: [
      { t: '반도체·자동차 수출 증가', why: '물건을 팔고 받은 달러가 들어와 → 외화 공급 ↑ → 환율 하락' },
      { t: '케이팝 공연으로 외국인 관광객 증가', why: '관광객이 가져온 달러가 들어와 → 외화 공급 ↑ → 환율 하락' },
      { t: '외국인의 한국 주식 투자 증가', why: '한국 주식을 사려고 달러를 원화로 바꿔 → 외화 공급 ↑ → 환율 하락' },
      { t: '한국 드라마·게임 해외 판매 증가', why: '해외에서 번 달러가 들어와 → 외화 공급 ↑ → 환율 하락' },
      { t: '한국 기업, 외국에서 달러를 빌림(외채·차관 도입)', why: '빌려 온 달러가 들어와 → 외화 공급 ↑ → 환율 하락' }
    ]
  };

  /* ───────── 계산 ───────── */
  // 이번 회차 결과: 'win' | 'same' | 'lose' | null(카드 없음)
  function outcome(rr,news) {
    if (!cById(rr?.c) || !news) return null;
    return cById(rr.c).upGood === (news.dir === 'up') ? 'win' : 'lose';
  }
  const rateOf = (_,news) => RATE[news.dir];
  // 속보 보고 상승·하락 맞히기: 정답 공개 뒤 +100점
  const guessScore = (rr,news) => news?.revealed === true && rr?.g && rr.g === news.dir ? PTS.pred : 0;
  // 짝짓기: 인생 발표가 끝나고, 8개 인생이 이번 속보에 유리했는지 불리했는지 고르기. 정답 공개 뒤 맞힌 개수 × 20점
  const sortAnswer = (c,news) => c.upGood === (news.dir === 'up') ? 'good' : 'bad';
  const sortScore = (rr,news) => news?.sort === 'shown' && rr?.s ? CHARS.filter(c => rr.s[c.id] === sortAnswer(c,news)).length * PTS.sort : 0;
  // 계산 문제: 선생님이 결과를 공개(moneyShown)하면 맞힌 학생 +100만원
  const quizScore = (rr,news) => news?.moneyShown && rr?.mok ? PTS.quiz : 0;
  // 속보 뒤 '내 인생은 유리? 불리?': 1회차는 1,000달러를 가진 나. 내 인생이 발표될 때 +100만원
  const advAnswer = (rr,news,round) => round === 1 ? (news.dir === 'up' ? 'good' : 'bad') : cById(rr?.c) ? sortAnswer(cById(rr.c),news) : null;
  const advShown = (rr,news,round) => round === 1 ? !!news?.moneyShown : !!news?.opened?.[rr?.c];
  const advScore = (rr,news,round) => rr?.ad && news?.dir && advShown(rr,news,round) && rr.ad === advAnswer(rr,news,round) ? PTS.adv : 0;
  // 잘 안 고르는 '외국인 근로자'를 고르면 보너스(2·3회차)
  const BRAVE = { id: 2, pts: 150 };   // 외국인 근로자: 2·3회차에 고르면 발표 때 깜짝 +150만
  const braveScore = (rr,round) => round > 1 && rr?.c === BRAVE.id ? BRAVE.pts : 0;
  function roundScore(rr,news,round) {
    const g = guessScore(rr,news) + sortScore(rr,news) + quizScore(rr,news) + advScore(rr,news,round) + braveScore(rr,round);
    if (news && 'opened' in news && !(news.opened || {})[rr?.c]) return g;
    const o = outcome(rr,news);
    return g + (o ? PTS[o]*MULT(round) : 0);
  }
  function total(p, hist) {
    let s = 0; for (let r = 1; r <= LAST_ROUND; r++) s += roundScore(((p && p.r) || {})[r], (hist || {})[r], r);
    return s;
  }
  /* ───────── 추리판 ─────────
     문제마다: 속보는 비밀. 망한 사람 1명(show)을 보여 주고, 두 사람(opts) 중 대박 난 사람(good)을 고른다. */
  const CLUES = 5;
  function makeClues(n = CLUES) {
    const pick = a => a[Math.floor(Math.random() * a.length)], out = [], usedShow = [];
    let dirs = Array.from({ length: n }, (_, i) => (i % 2 ? 'up' : 'down'));
    for (let i = dirs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dirs[i], dirs[j]] = [dirs[j], dirs[i]]; }
    for (const dir of dirs) {
      const winners = CHARS.filter(c => c.upGood === (dir === 'up')).map(c => c.id), losers = CHARS.filter(c => c.upGood !== (dir === 'up')).map(c => c.id);
      const fresh = losers.filter(id => !usedShow.includes(id)), show = pick(fresh.length ? fresh : losers); usedShow.push(show);
      const good = pick(winners), other = pick(losers.filter(id => id !== show));
      out.push({ dir, show, good, opts: Math.random() < .5 ? [good, other] : [other, good] });
    }
    return out;
  }
  function clueScore(p, state) {
    const c = state?.clue; if (!c?.items) return 0;
    return c.items.reduce((s, it, k) => s + ((k < c.i || (k === c.i && c.shown)) && p?.clue?.[k] === it.good ? PTS.clue : 0), 0);
  }
  function balance(id,p,state){
    return START+total(p,state.hist||{})+clueScore(p,state)+Object.values(state.gifts||{}).reduce((sum,g)=>sum+(g.to===id?g.amount:0)-(g.from===id?g.amount:0),0);
  }
  const wins = (p, hist) => { let n = 0; for (let r = 1; r <= LAST_ROUND; r++) if (outcome(((p && p.r) || {})[r], (hist || {})[r]) === 'win') n++; return n; };

  /* ───────── 환전 계산 문제 (학생이 금액을 직접 입력) ─────────
     1회차는 모두 함께 '수출 사장님 1,000달러'. 2·3회차는 내가 고른 인생. 4회차부터는 없음 */
  function moneyAt(c,rate,r){
    const after=storyOf(c,r).value(rate);
    let dollars;
    if(c.id===4)dollars=after*1000;               // 아이폰 1대 = 1,000달러
    else if(c.id===8)dollars=after*100000/rate;   // 주식 1주 = 10만원
    else dollars=c.id<=2?after:after/rate;
    return {won:dollars*rate,dollars};
  }
  function moneyTask(c,r){
    const role=r===1?cById(6):c;
    if(!role||r>ROUNDS)return null;
    const dollarAnswer=[1,2,4].includes(role.id);
    const base=moneyAt(role,BASE,r);
    const m=base.won/10000,principal=dollarAnswer?(m>=10000?comma(m/10000)+'억 원을':comma(m)+'만 원을'):comma(base.dollars)+'달러를';
    const prompt=role.id===5?principal+' 갚으려면 한국 돈이 얼마나 필요할까?':principal+' 바꾸면 얼마를 받을까?';
    return {role,unit:dollarAnswer?'달러':'만 원',prompt,dollarAnswer};
  }
  // 정답 (task.unit 단위의 숫자)
  function moneyAnswer(task,dir,r){
    const m=moneyAt(task.role,RATE[dir],r);
    return Math.round(task.dollarAnswer?m.dollars:m.won/10000);
  }

  /* 계산 문제 보기 4개 (학생마다 순서는 다르지만 다시 열어도 같은 순서) */
  function seeded(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function quiz(c, dir, seed) {
    const r = RATE[dir], other = dir === 'up' ? RATE.down : RATE.up, extreme = dir === 'up' ? 4000 : 250;
    const ans = c.fmt(c.f(r));
    const opts = [ans, c.fmt(c.f(BASE)), c.fmt(c.f(other)), c.fmt(c.f(extreme))];
    const rnd = seeded(seed || 'x');
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { q: `환율이 1달러 = ${comma(r)}원이 됐어. ${c.q}`, opts, ans, hint: c.hint, rate: r };
  }

  /* 빈 카드가 가장 적은 캐릭터 중에서, 지난 회차에 안 했던 걸로 */
  function pickChar(players, round, myId) {
    const me = players[myId] || {}, used = new Set(Object.values(me.r || {}).map(x => x && x.c).filter(Boolean));
    const cnt = {}; CHARS.forEach(c => cnt[c.id] = 0);
    Object.keys(players).forEach(k => { const x = ((players[k] || {}).r || {})[round]; if (x && x.c && k !== myId) cnt[x.c]++; });
    let pool = CHARS.filter(c => !used.has(c.id)); if (!pool.length) pool = CHARS.slice();
    const min = Math.min(...pool.map(c => cnt[c.id]));
    pool = pool.filter(c => cnt[c.id] === min);
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  /* ───────── 저장소 (Firebase / 체험 모드) ───────── */
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function deep(a, b) { const o = { ...(a || {}) }; Object.keys(b || {}).forEach(k => { o[k] = isObj(b[k]) && isObj(o[k]) ? deep(o[k], b[k]) : b[k]; }); return o; }
  function makeLocalStore(K = 'exRoom:') {
    const subs = { state: [], players: [] };
    const read = k => { try { return JSON.parse(localStorage.getItem(K + k) || 'null'); } catch (e) { return null; } };
    const fire = k => { const v = read(k) || {}; (subs[k] || []).forEach(f => f(v)); };
    const write = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { } fire(k); };
    addEventListener('storage', e => { if (e.key === K + 'state') fire('state'); if (e.key === K + 'players') fire('players'); });
    return {
      mode: 'local',
      onState(cb) { subs.state.push(cb); cb(read('state') || {}); },
      async setState(p) { write('state', deep(read('state') || {}, p)); },
      async putState(s) { write('state', s); },
      onPlayers(cb) { subs.players.push(cb); cb(read('players') || {}); },
      async getPlayer(id) { return (read('players') || {})[id] || null; },
      async setPlayer(id, p) { const a = read('players') || {}; a[id] = deep(a[id] || {}, p); write('players', a); },
      async clearPlayers() { write('players', {}); }
    };
  }
  async function makeStore(onStatus,teacher=false) { return Classroom.open(makeLocalStore,onStatus,teacher); }
  /* ───────── 소리 (코드로 만든 효과음) ───────── */
  const Snd = (() => {
    let ac = null, on = true, bus = null;
    const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
    // 공간감(잔향)을 주는 출력: 소리가 방에서 울리는 느낌이라 덜 밋밋하다.
    function out() {
      const a = ctx(); if (!a) return null; if (bus) return bus;
      const n = a.sampleRate * 1.8, ir = a.createBuffer(2, n, a.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
      const rev = a.createConvolver(), wet = a.createGain(), dry = a.createGain(); rev.buffer = ir; wet.gain.value = .28; dry.gain.value = 1;
      bus = a.createGain(); bus.connect(dry); bus.connect(rev); rev.connect(wet); dry.connect(a.destination); wet.connect(a.destination); return bus;
    }
    const vary = f => f * (1 + (Math.random() - .5) * .03); // 매번 아주 살짝 다른 음높이
    function tone(f, t0, len, type, v) { const a = ctx(), o2 = out(); if (!a || !on) return; const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; const t = a.currentTime + t0; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .18, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(o2); o.start(t); o.stop(t + len + .02); }
    // 종소리: 비정수 배음을 겹쳐서 맑게
    function bell(f, t0, v = .12, len = 1.4) { [[1, 1], [2.76, .45], [5.4, .22], [8.9, .1]].forEach(([m, k]) => tone(f * m, t0, len / Math.sqrt(m), 'sine', v * k)); }
    // 쉭: 걸러낸 잡음
    function swish(t0, len = .35, from = 400, to = 4000, v = .16) {
      const a = ctx(), o2 = out(); if (!a || !on) return; const n = Math.floor(a.sampleRate * len), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0; src.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * .3); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      src.connect(f); f.connect(g); g.connect(o2); src.start(t);
    }
    const pick = list => list[Math.floor(Math.random() * list.length)];
    return {
      get on() { return on; }, toggle() { on = !on; return on; },
      tap() { tone(vary(620), 0, .07, 'triangle', .08); },
      // 카드 뒤집기: 쉭 + 짧은 종 (매번 다른 음)
      // 카드 고르기·뒤집기: 위로 올라가는 밝은 반짝 소리(장조) — 불길하게 들리지 않게
      flip() { swish(0, .2, 1200, 6000, .08); const base = pick([784, 880, 1047]); [1, 1.25, 1.5, 2].forEach((m, i) => bell(base * m, .03 + i * .05, .07, .7)); },
      tick() { tone(vary(1500), 0, .04, 'square', .05); tone(750, 0, .05, 'sine', .05); },
      // 지지직: 끊겼다 이어지는 TV 잡음
      staticBurst() {
        const a = ctx(), o2 = out(); if (!a || !on) return; const len = .7, n = Math.floor(a.sampleRate * len), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
        let gate = 1, next = 0; for (let i = 0; i < n; i++) { if (i >= next) { gate = Math.random() < .7 ? .4 + Math.random() * .6 : .05; next = i + Math.floor(a.sampleRate * (.015 + Math.random() * .05)); } d[i] = (Math.random() * 2 - 1) * gate * (1 - i / n * .5); }
        const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; src.buffer = b; f.type = 'highpass'; f.frequency.value = 900; g.gain.value = .22;
        src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
      },
      // 속보: 뉴스 시그널(올라가는 아르페지오) + 북소리
      alarm() { [0, .5].forEach(t => { tone(110, t, .25, 'sine', .3); swish(t, .18, 200, 900, .12); }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, .12 + i * .08, .1, 1.1)); tone(880, .6, .5, 'square', .05); },
      win() { [523, 659, 784, 1047].forEach((f, i) => { bell(f, i * .09, .11, 1.2); tone(f / 2, i * .09, .3, 'triangle', .06); }); swish(.3, .5, 2000, 8000, .06); },
      lose() { [392, 349, 311, 262].forEach((f, i) => { tone(f, i * .16, .4, 'sawtooth', .07); tone(f * .5, i * .16, .45, 'sine', .1); }); },
      ding() { bell(pick([880, 988, 1047]), 0, .14, 1.6); bell(1319, .12, .1, 1.4); },
      bad() { tone(170, 0, .25, 'sawtooth', .12); tone(160, .05, .3, 'square', .06); },
      drum() { for (let i = 0; i < 14; i++) { tone(80 + i * 5, i * .07, .09, 'sine', .14 + i * .008); swish(i * .07, .06, 300, 900, .05); } },
      // 신비로운 '두둥': 짝짓기·마감 같은 전환 때
      mystic() { [220, 277, 330, 415].forEach((f, i) => bell(f, i * .12, .09, 2)); swish(0, 1.2, 300, 3000, .06); },
      // 축포 '펑' + 팡파레
      fanfare() {
        const a = ctx(); if (!a || !on) return;
        const pop = t0 => { const n = a.sampleRate * .4, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); const src = a.createBufferSource(), g = a.createGain(); src.buffer = buf; g.gain.value = .5; src.connect(g); g.connect(out()); src.start(a.currentTime + t0); };
        pop(0); pop(.12);
        const horn = (f, t0, len) => { const o = a.createOscillator(), f2 = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0; o.type = 'sawtooth'; o.frequency.value = f; f2.type = 'lowpass'; f2.frequency.value = 2400; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.setValueAtTime(.16, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(f2); f2.connect(g); g.connect(out()); o.start(t); o.stop(t + len + .05); };
        [[392, .25, .14], [392, .4, .14], [392, .55, .14], [523, .7, .5], [659, 1.15, .18], [784, 1.35, .9]].forEach(([f, t, l]) => { horn(f, t, l); horn(f * 2, t, l); });
      },
      // 띠로리~ (빰 빰 빰 빠아암)
      ttiroli() {
        const a = ctx(); if (!a || !on) return;
        [[311, 0, .42], [294, .45, .42], [277, .9, .42], [262, 1.35, 1.5]].forEach(([f, t0, len], i) => {
          const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
          o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + .12); lp.frequency.linearRampToValueAtTime(600, t + len);
          if (i === 3) { const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + .25); lfo.stop(t + len); }
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .05); g.gain.setValueAtTime(.2, t + len * .75); g.gain.exponentialRampToValueAtTime(.0001, t + len);
          o.connect(lp); lp.connect(g); g.connect(out()); o.start(t); o.stop(t + len + .05);
        });
      }
    };
  })();

  /* ───────── 도우미 ───────── */
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s ?? '').toLowerCase().replace(/[\s·.,\-()~]/g, '');
  const pid = name => 'p_' + norm(name).replace(/[\/#\[\]$]/g, '');
  const face = c => c && c.img ? `<img class="cimg" src="${esc(c.img)}" alt="">` : `<span class="cemo">${c ? c.e : ''}</span>`;
  const OUT = { win: { e: '', t: '대박', col: '#2fbf71' }, same: { e: '', t: '본전', col: '#8a94a6' }, lose: { e: '', t: '망함', col: '#ff5a6e' } };

  return { BRAVE, advAnswer, advShown, CLUES, makeClues, clueScore, START, man, plusMan, moneyTask, moneyAnswer, quizScore, storyOf, makePlan, sortAnswer, sortScore, balance, BASE, RATE, ROUNDS, BONUS_ROUND, LAST_ROUND, directionFor, MULT, PTS, CHARS, cById, NEWS, OUT,
           outcome, rateOf, roundScore, total, wins, quiz, pickChar,
           makeStore, Snd, esc, norm, pid, face, comma, won, usd, hasKey: false };
})();

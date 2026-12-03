/* ==========================================================
 * 백지탈출 — languages/python.js
 * 파이썬 전용 데이터와 규칙
 *   1. 사전: 문법 단어 / 값 / 미리 만들어진 도구 / 메서드 / 공구함(모듈) / 약속된 이름 / 기호
 *   2. classify : 단어마다 색(종류) 정하기
 *   3. explain  : 줄마다 비유 주석 만들기
 *   4. check    : 초보 실수 알림
 *   5. info     : 단어 카드 설명
 *   6. examples : 예제 코드
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;
  const { josa } = B.util;

  /* ====================== 1. 사전 ====================== */

  // 🟦 문법 (외워야 해요)
  const KEYWORDS = {
    if: { desc: '"만약 ~라면"이에요. 조건이 맞을 때만 아래 들여쓴 줄을 실행해요.', analogy: '🪧 갈림길 표지판이에요. 조건이 맞으면 이쪽 길로 가요.' },
    elif: { desc: '"그게 아니고 만약 ~라면"이에요. 위의 if가 틀렸을 때 다음 조건을 확인해요. (else if를 줄인 말)', analogy: '🪧 앞 표지판에 해당하지 않으면 보는 다음 표지판이에요.' },
    else: { desc: '"그것도 아니면"이에요. 위 조건들이 모두 틀렸을 때 실행해요.', analogy: '🪧 어떤 표지판에도 해당하지 않을 때 가는 마지막 길이에요.' },
    for: { desc: '여러 개를 하나씩 꺼내면서 같은 일을 반복해요.', analogy: '👥 줄 선 사람을 한 명씩 처리하는 것과 같아요.' },
    while: { desc: '조건이 맞는 동안 계속 반복해요.', analogy: '🔁 배고픈 동안 계속 먹기. 끝나는 조건이 없으면 영원히 돌아요.' },
    in: { desc: 'for 에서는 "어디에서 하나씩 꺼낼지", 조건에서는 "안에 들어 있는지"를 뜻해요.', analogy: '📦 "이 상자들 안에서"라는 뜻이에요.' },
    def: { desc: '함수(레시피)를 새로 만들어요. 이름을 불러야(호출) 실행돼요.', analogy: '📇 레시피 카드 적어두기. 요리는 레시피 이름을 부를 때 해요.' },
    return: { desc: '함수의 결과를 돌려주고, 함수를 끝내요.', analogy: '🛵 심부름 다녀와서 결과를 건네주기.' },
    import: { desc: '미리 만들어진 공구함(모듈)을 가져와요.', analogy: '🧰 공구함 가져오기.' },
    from: { desc: '"~에서"라는 뜻이에요. from 공구함 import 도구 → 공구함에서 필요한 도구만 꺼내요.', analogy: '🧰 공구함에서 도구 하나만 쏙 꺼내기.' },
    as: { desc: '별명을 붙여요. (import 공구함 as 별명, with … as 이름)', analogy: '🏷️ 긴 이름 대신 부를 별명표.' },
    class: { desc: '클래스(틀)를 만들어요. 같은 모양의 객체를 여러 개 찍어낼 수 있어요.', analogy: '🐟 붕어빵 틀이에요. 틀 하나로 붕어빵을 여러 개 찍어내요.' },
    break: { desc: '지금 돌고 있는 반복(for/while)에서 바로 빠져나가요.', analogy: '🚪 반복 탈출 비상구.' },
    continue: { desc: '이번 차례의 남은 줄은 건너뛰고 다음 차례로 넘어가요.', analogy: '⏭️ 이번 판만 건너뛰기.' },
    pass: { desc: '아무것도 하지 않아요. 문법상 한 줄이 꼭 필요한 자리를 채울 때 써요.', analogy: '🤐 "여긴 나중에 채울게요" 자리 표시.' },
    and: { desc: '"그리고"예요. 양쪽 조건이 둘 다 맞아야 참이에요.', analogy: '🔗 "둘 다" 조건.' },
    or: { desc: '"또는"이에요. 둘 중 하나만 맞아도 참이에요.', analogy: '🔀 "둘 중 하나라도" 조건.' },
    not: { desc: '"아니다"예요. 참과 거짓을 뒤집어요.', analogy: '🔄 반대로 뒤집기.' },
    is: { desc: '"완전히 같은 것인가?"를 확인해요. 주로 is None 처럼 써요.', analogy: '🪪 신분증까지 같은지 확인하기.' },
    try: { desc: '일단 실행해 보고, 문제(에러)가 생기면 except 쪽으로 넘어가요.', analogy: '🛟 안전망을 깔고 해보기.' },
    except: { desc: 'try 안에서 문제가 생겼을 때 실행할 줄이에요.', analogy: '🛟 떨어졌을 때 받아주는 안전망.' },
    finally: { desc: '문제가 생기든 안 생기든 마지막에 꼭 실행해요.', analogy: '🧹 무슨 일이 있어도 마지막에 하는 뒷정리.' },
    raise: { desc: '일부러 문제(에러)를 일으켜요.', analogy: '🚨 비상벨 누르기.' },
    with: { desc: '파일처럼 열고 닫아야 하는 것을 쓰고 나면 자동으로 정리(닫기)해줘요.', analogy: '🚪 나올 때 문을 알아서 닫아주는 자동문.' },
    lambda: { desc: '이름 없는 한 줄짜리 작은 함수를 만들어요.', analogy: '📝 포스트잇에 적은 간단 레시피.' },
    global: { desc: '함수 안에서 바깥(전체)에 있는 상자를 쓰겠다고 알려요.', analogy: '🏠 "공용 상자를 쓸게요" 선언.' },
    nonlocal: { desc: '함수 안의 함수에서 바로 바깥 함수의 상자를 쓰겠다고 알려요.', analogy: '🏠 "옆방 상자를 쓸게요" 선언.' },
    del: { desc: '이름표나 안의 값을 지워요.', analogy: '🗑️ 상자 버리기.' },
    assert: { desc: '이 조건이 꼭 맞아야 한다고 확인해요. 틀리면 에러를 내요.', analogy: '✅ 중간 점검표.' },
    yield: { desc: '값을 하나씩 내보내고 잠깐 멈춰요. (제너레이터)', analogy: '🍡 꼬치에서 하나씩 빼주기.' },
    async: { desc: '기다리는 동안 다른 일을 할 수 있는 함수를 만들 때 써요.', analogy: '⏳ 진동벨 받고 기다리기.' },
    await: { desc: 'async 함수 안에서 결과가 올 때까지 기다려요.', analogy: '⏳ 진동벨 울릴 때까지 기다리기.' },
  };

  // 🟩 값으로 보는 단어
  const VALUES = {
    True: { desc: '참(맞음)을 뜻하는 값이에요. 첫 글자는 꼭 대문자예요.', analogy: '⭕ 동그라미 표시.' },
    False: { desc: '거짓(틀림)을 뜻하는 값이에요. 첫 글자는 꼭 대문자예요.', analogy: '❌ 가위표 표시.' },
    None: { desc: '"아무것도 없음"을 뜻하는 값이에요.', analogy: '📭 텅 빈 상자.' },
  };

  // 🟪 미리 만들어진 도구 (내장 함수)
  // say: 대입문 오른쪽에 왔을 때 "무엇을 넣는지" 말로 풀어주는 함수 (선택)
  const BUILTINS = {
    print: { desc: '괄호 안의 내용을 화면에 보여줘요.', analogy: '📢 화면에 글자를 보여주는 확성기예요.' },
    input: { desc: '사용자에게 질문하고, 키보드로 입력한 대답을 받아와요. 받은 대답은 항상 글자(문자열)예요.', analogy: '🪟 질문하고 대답을 기다리는 창구예요.' },
    len: { desc: '길이(개수)를 세어줘요. 글자 수, 리스트 칸 수 등.', analogy: '📏 줄자.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) : ''}의 길이(개수)` },
    range: { desc: '번호를 차례로 만들어줘요. range(5) → 0, 1, 2, 3, 4', analogy: '🎫 0번부터 n-1번까지 번호표를 뽑는 기계예요.' },
    int: { desc: '정수(소수점 없는 숫자)로 바꿔줘요. "12" → 12', analogy: '🔢 글자를 숫자로 바꾸는 변환기.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) : ''}${a[0] ? '을(를) ' : ''}정수로 바꾼 값` },
    float: { desc: '소수(실수)로 바꿔줘요. "3.5" → 3.5', analogy: '🔢 소수점까지 있는 숫자로 바꾸는 변환기.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) + '을(를) ' : ''}소수로 바꾼 값` },
    str: { desc: '글자(문자열)로 바꿔줘요. 12 → "12"', analogy: '🔤 숫자를 글자로 바꾸는 변환기.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) + '을(를) ' : ''}글자로 바꾼 값` },
    list: { desc: '리스트(줄 세운 상자들)를 만들거나, 다른 것을 리스트로 바꿔요.', analogy: '🚶‍♂️🚶‍♀️ 줄 세운 상자들.' },
    dict: { desc: '사전을 만들어요. 열쇠(key)와 값을 짝지어 모아 두고, 열쇠로 값을 찾아요. {"사과": 3}', analogy: '📒 단어장 — 단어(열쇠)로 뜻(값)을 찾아요.' },
    set: { desc: '중복 없는 모음을 만들어요.', analogy: '🎒 같은 물건은 하나만 넣는 주머니.' },
    tuple: { desc: '바꿀 수 없는 리스트(튜플)를 만들어요.', analogy: '🔒 잠긴 상자 줄.' },
    bool: { desc: '참(True)/거짓(False)으로 바꿔줘요.', analogy: '⭕❌ O/X 판정기.' },
    sum: { desc: '안에 든 숫자를 모두 더해줘요.', analogy: '🧮 합계 계산기.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) : ''} 안의 숫자를 모두 더한 값` },
    max: { desc: '가장 큰 값을 찾아줘요.', analogy: '🏆 1등 찾기.', say: (a, X) => `${a.map((x) => X.fragOf(x)).join(', ')} 중 가장 큰 값` },
    min: { desc: '가장 작은 값을 찾아줘요.', analogy: '🐜 꼴찌 찾기.', say: (a, X) => `${a.map((x) => X.fragOf(x)).join(', ')} 중 가장 작은 값` },
    abs: { desc: '절댓값(부호를 뗀 크기)을 구해줘요. -3 → 3', analogy: '📐 0에서 얼마나 먼지 재기.' },
    round: { desc: '반올림해줘요. round(3.14159, 2) → 3.14', analogy: '✂️ 소수점 자르기 가위.', say: (a, X) => `${a[0] ? X.fragOf(a[0]) + '을(를) ' : ''}반올림한 값` },
    sorted: { desc: '작은 것부터 순서대로 정렬한 새 리스트를 만들어줘요. (원래 것은 그대로)', analogy: '📊 키 순서로 다시 줄 세우기.' },
    reversed: { desc: '순서를 거꾸로 뒤집어줘요.', analogy: '🔃 줄 뒤집기.' },
    enumerate: { desc: '하나씩 꺼낼 때 번호도 같이 붙여줘요. (0, 첫째), (1, 둘째) …', analogy: '🏷️ 줄 선 사람에게 번호표 붙여주기.' },
    zip: { desc: '여러 줄을 나란히 묶어서 같은 순서끼리 짝지어줘요.', analogy: '🤝 두 줄을 짝꿍끼리 손잡게 하기.' },
    map: { desc: '모든 칸에 같은 도구를 한꺼번에 적용해요.', analogy: '🏭 컨베이어 벨트.' },
    filter: { desc: '조건에 맞는 것만 골라내요.', analogy: '🧺 체로 거르기.' },
    open: { desc: '파일을 열어요.', analogy: '📂 서랍 열기.' },
    type: { desc: '값의 종류(자료형)를 알려줘요. type(3) → int', analogy: '🔍 무슨 종류인지 확인하는 돋보기.' },
    isinstance: { desc: '값이 특정 종류인지 확인해요.', analogy: '🔍 "이거 붕어빵 맞아?" 확인.' },
    chr: { desc: '번호를 글자로 바꿔요. chr(65) → "A"', analogy: '🔤 번호 → 글자 변환표.' },
    ord: { desc: '글자를 번호로 바꿔요. ord("A") → 65', analogy: '🔢 글자 → 번호 변환표.' },
    any: { desc: '하나라도 참이면 True예요.', analogy: '🙋 한 명이라도 손 들었나?' },
    all: { desc: '모두 참이어야 True예요.', analogy: '🙆 모두 손 들었나?' },
    pow: { desc: '거듭제곱을 계산해요. pow(2, 3) → 8', analogy: '🚀 같은 수를 여러 번 곱하기.' },
    divmod: { desc: '몫과 나머지를 한 번에 구해요.', analogy: '🍰 케이크 나누고 남은 조각까지.' },
    format: { desc: '값을 원하는 모양의 글자로 바꿔요.', analogy: '🖨️ 서식 맞춰 인쇄하기.' },
    id: { desc: '값이 컴퓨터 안 어디에 있는지 번호를 알려줘요.', analogy: '🪪 주민번호.' },
    help: { desc: '도구 사용법을 보여줘요.', analogy: '📖 설명서.' },
    iter: { desc: '하나씩 꺼낼 수 있는 상태로 만들어요.', analogy: '🎟️ 번호표 뭉치.' },
    next: { desc: '다음 것을 하나 꺼내요.', analogy: '🎟️ 번호표 한 장 뽑기.' },
    super: { desc: '부모 틀(클래스)의 기능을 불러요.', analogy: '👪 부모님 레시피 빌려 쓰기.' },
    object: { desc: '모든 틀(클래스)의 기본 바탕이에요.', analogy: '🧱 기본 반죽.' },
    exit: { desc: '프로그램을 바로 끝내요.', analogy: '🛑 정지 버튼.' },
    quit: { desc: '프로그램을 바로 끝내요.', analogy: '🛑 정지 버튼.' },
    hex: { desc: '16진수 글자로 바꿔요.', analogy: '🔣 16진수 변환기.' },
    bin: { desc: '2진수 글자로 바꿔요.', analogy: '🔣 2진수 변환기.' },
    repr: { desc: '값을 코드에 쓰는 모양 그대로 글자로 보여줘요.', analogy: '🔬 속 모양 그대로 보기.' },
    eval: { desc: '글자로 된 식을 계산해요. (조심해서 써야 해요)', analogy: '⚠️ 아무 말이나 실행하는 위험한 도구.' },
  };

  // 🟪 점(.) 뒤에 오는 미리 만들어진 도구 (메서드)
  const METHODS = {
    append: { desc: '리스트 맨 뒤에 하나를 추가해요.', analogy: '🚶 줄 맨 뒤에 세우기.' },
    insert: { desc: '리스트의 원하는 자리에 끼워 넣어요.', analogy: '🚶 줄 중간에 끼워 세우기.' },
    pop: { desc: '리스트에서 하나를 빼내요. (기본은 맨 뒤)', analogy: '🚶 줄에서 한 명 빼내기.' },
    remove: { desc: '리스트에서 해당 값을 찾아 지워요.', analogy: '🚶 이름 불러서 줄에서 빼기.' },
    sort: { desc: '리스트를 작은 것부터 순서대로 정렬해요. (원래 리스트가 바뀌어요)', analogy: '📊 키 순서로 줄 세우기.' },
    reverse: { desc: '리스트 순서를 거꾸로 뒤집어요.', analogy: '🔃 줄 뒤집기.' },
    index: { desc: '값이 몇 번째 칸에 있는지 찾아요.', analogy: '🔎 몇 번째에 서 있는지 찾기.' },
    count: { desc: '값이 몇 번 들어 있는지 세요.', analogy: '🔢 같은 사람 몇 명인지 세기.' },
    extend: { desc: '다른 리스트를 뒤에 통째로 이어 붙여요.', analogy: '🚃 기차 칸 연결하기.' },
    clear: { desc: '안을 모두 비워요.', analogy: '🧹 싹 비우기.' },
    copy: { desc: '똑같은 복사본을 만들어요.', analogy: '📠 복사기.' },
    split: { desc: '글자를 기준 글자(기본은 띄어쓰기)로 잘라서 리스트로 만들어요.', analogy: '✂️ 띄어쓰기마다 자르는 가위.' },
    join: { desc: '리스트의 글자들을 하나로 이어 붙여요.', analogy: '🧵 실로 꿰기.' },
    strip: { desc: '글자 양 끝의 공백을 없애요.', analogy: '🧽 가장자리 닦기.' },
    lstrip: { desc: '글자 왼쪽 끝 공백을 없애요.', analogy: '🧽 왼쪽 닦기.' },
    rstrip: { desc: '글자 오른쪽 끝 공백을 없애요.', analogy: '🧽 오른쪽 닦기.' },
    upper: { desc: '영어를 모두 대문자로 바꿔요.', analogy: '🔠 크게 쓰기.' },
    lower: { desc: '영어를 모두 소문자로 바꿔요.', analogy: '🔡 작게 쓰기.' },
    title: { desc: '단어 첫 글자만 대문자로 바꿔요.', analogy: '🔠 제목처럼 쓰기.' },
    capitalize: { desc: '맨 첫 글자만 대문자로 바꿔요.', analogy: '🔠 문장 첫 글자 크게.' },
    replace: { desc: '글자 일부를 다른 글자로 바꿔요.', analogy: '🔁 찾아 바꾸기.' },
    find: { desc: '글자가 몇 번째에 있는지 찾아요. 없으면 -1', analogy: '🔎 찾기.' },
    startswith: { desc: '이 글자로 시작하는지 확인해요.', analogy: '🔎 첫머리 확인.' },
    endswith: { desc: '이 글자로 끝나는지 확인해요.', analogy: '🔎 끝머리 확인.' },
    format: { desc: '글자 안의 {} 빈칸에 값을 채워 넣어요.', analogy: '📝 빈칸 채우기.' },
    isdigit: { desc: '글자가 모두 숫자인지 확인해요.', analogy: '🔍 숫자만 있나?' },
    isalpha: { desc: '글자가 모두 문자(글자)인지 확인해요.', analogy: '🔍 글자만 있나?' },
    isnumeric: { desc: '숫자로 된 글자인지 확인해요.', analogy: '🔍 숫자만 있나?' },
    keys: { desc: '사전의 열쇠(key)들만 모아줘요.', analogy: '🗝️ 열쇠 꾸러미만 꺼내기.' },
    values: { desc: '사전의 값들만 모아줘요.', analogy: '📦 내용물만 모으기.' },
    items: { desc: '사전의 (열쇠, 값) 짝을 모아줘요.', analogy: '🤝 열쇠와 값을 짝꿍끼리 모으기.' },
    get: { desc: '사전에서 열쇠(key)로 값을 꺼내요. 없으면 기본값을 줘요.', analogy: '🗝️ 열쇠로 사물함 열기.' },
    update: { desc: '사전에 내용을 한꺼번에 추가·수정해요.', analogy: '🗂️ 단어장 업데이트.' },
    add: { desc: 'set(주머니)에 하나를 넣어요.', analogy: '🎒 주머니에 넣기.' },
    read: { desc: '파일 내용을 읽어요.', analogy: '📖 읽기.' },
    readline: { desc: '파일에서 한 줄을 읽어요.', analogy: '📖 한 줄 읽기.' },
    readlines: { desc: '파일의 모든 줄을 리스트로 읽어요.', analogy: '📖 전부 읽기.' },
    write: { desc: '파일에 글자를 써요.', analogy: '✏️ 쓰기.' },
    close: { desc: '파일을 닫아요.', analogy: '📁 서랍 닫기.' },
  };

  // 🟪 공구함(모듈)
  const MODULES = {
    random: { short: '무작위 뽑기 도구', desc: '무작위(랜덤)로 숫자나 항목을 뽑는 도구가 든 공구함이에요.', analogy: '🎲 주사위·제비뽑기 공구함.' },
    math: { short: '수학 계산 도구', desc: '제곱근, 원주율 같은 수학 계산 도구가 든 공구함이에요.', analogy: '📐 계산기 공구함.' },
    time: { short: '시간 도구', desc: '시간을 재거나 잠깐 기다리는 도구가 든 공구함이에요.', analogy: '⏱️ 시계 공구함.' },
    datetime: { short: '날짜·시간 도구', desc: '날짜와 시간을 다루는 공구함이에요.', analogy: '📅 달력 공구함.' },
    os: { short: '운영체제 도구', desc: '파일, 폴더 같은 컴퓨터 기능을 쓰는 공구함이에요.', analogy: '🖥️ 컴퓨터 관리 공구함.' },
    sys: { short: '파이썬 시스템 도구', desc: '파이썬 자체를 다루는 공구함이에요.', analogy: '⚙️ 엔진룸 공구함.' },
    turtle: { short: '거북이 그림 도구', desc: '거북이를 움직여 그림을 그리는 공구함이에요.', analogy: '🐢 그림 그리는 거북이.' },
    string: { short: '글자 모음 도구', desc: '알파벳 목록 같은 글자 관련 공구함이에요.', analogy: '🔤 글자 공구함.' },
    json: { short: 'JSON 도구', desc: '데이터를 JSON 글자로 바꾸거나 읽는 공구함이에요.', analogy: '📦 포장 공구함.' },
    re: { short: '글자 패턴 찾기 도구', desc: '글자에서 패턴을 찾는 공구함(정규식)이에요.', analogy: '🔎 돋보기 공구함.' },
    statistics: { short: '통계 도구', desc: '평균, 중앙값 같은 통계 도구가 든 공구함이에요.', analogy: '📊 통계 공구함.' },
    collections: { short: '특별한 모음 도구', desc: '편리한 모음(Counter 등)이 든 공구함이에요.', analogy: '🗃️ 수납함 공구함.' },
  };

  // 🟪 공구함 안의 도구
  const MODFUNCS = {
    'random.randint': { desc: 'a부터 b까지(b 포함) 정수 하나를 무작위로 뽑아요.', analogy: '🎲 숫자 제비뽑기.', say: (a, X) => a.length >= 2 ? `${X.fragOf(a[0])}부터 ${X.fragOf(a[1])} 사이에서 무작위로 뽑은 숫자` : null },
    'random.choice': { desc: '리스트에서 하나를 무작위로 골라요.', analogy: '🎲 제비뽑기.', say: (a, X) => a[0] ? `${X.fragOf(a[0])} 중에서 무작위로 고른 하나` : null },
    'random.random': { desc: '0 이상 1 미만의 소수를 무작위로 뽑아요.', analogy: '🎲 0~1 사이 숫자 뽑기.', say: () => '0~1 사이 무작위 소수' },
    'random.shuffle': { desc: '리스트 순서를 무작위로 섞어요.', analogy: '🃏 카드 섞기.' },
    'random.randrange': { desc: 'range처럼 범위를 정해서 무작위로 하나 뽑아요.', analogy: '🎲 번호표 중 하나 뽑기.' },
    'random.sample': { desc: '겹치지 않게 여러 개를 무작위로 뽑아요.', analogy: '🎲 로또 번호 뽑기.' },
    'math.sqrt': { desc: '제곱근을 구해요. sqrt(9) → 3.0', analogy: '📐 루트 계산기.', say: (a, X) => a[0] ? `${X.fragOf(a[0])}의 제곱근` : null },
    'math.pi': { desc: '원주율 3.14159… 값이에요.', analogy: '🥧 파이(π).' },
    'math.floor': { desc: '소수점 아래를 버려요(내림).', analogy: '⬇️ 내림.' },
    'math.ceil': { desc: '소수점 아래를 올려요(올림).', analogy: '⬆️ 올림.' },
    'math.pow': { desc: '거듭제곱을 계산해요.', analogy: '🚀 여러 번 곱하기.' },
    'math.factorial': { desc: '팩토리얼(1×2×…×n)을 구해요.', analogy: '🪜 계단 곱하기.' },
    'math.gcd': { desc: '최대공약수를 구해요.', analogy: '🤝 공통 약수 중 최고.' },
    'math.sin': { desc: '사인(sin) 값을 구해요.', analogy: '🌊 삼각함수.' },
    'math.cos': { desc: '코사인(cos) 값을 구해요.', analogy: '🌊 삼각함수.' },
    'time.sleep': { desc: '정한 초만큼 잠깐 멈춰 기다려요.', analogy: '😴 잠깐 낮잠.' },
    'time.time': { desc: '지금 시각을 초 단위 숫자로 알려줘요.', analogy: '⏱️ 스톱워치 보기.' },
    'sys.exit': { desc: '프로그램을 끝내요.', analogy: '🛑 정지 버튼.' },
  };

  // 🟪 도구에 넘기는 "이름 붙은 재료" (키워드 인자)
  const KWARGS = {
    end: { desc: 'print가 마지막에 붙이는 글자예요. 원래는 줄 바꿈이라, end="" 로 바꾸면 줄을 안 바꾸고 이어서 써요.', analogy: '🔚 확성기 방송의 끝인사 바꾸기.' },
    sep: { desc: 'print에서 쉼표로 나눈 것들 사이에 넣을 글자예요. 원래는 띄어쓰기 한 칸이에요.', analogy: '➖ 사이에 끼우는 칸막이.' },
    key: { desc: '정렬·최댓값 찾기를 할 때 "무엇을 기준으로 볼지" 정해요.', analogy: '📏 줄 세우는 기준.' },
    reverse: { desc: 'True면 큰 것부터(거꾸로) 정렬해요.', analogy: '🔃 거꾸로 줄 세우기.' },
    start: { desc: '시작 번호(또는 시작 값)를 정해요.', analogy: '🏁 출발선.' },
    file: { desc: 'print로 쓸 곳(파일)을 정해요.', analogy: '📄 어디에 받아 적을지.' },
    flush: { desc: 'True면 기다리지 않고 바로 화면에 내보내요.', analogy: '🚿 바로 내보내기.' },
    encoding: { desc: '파일 글자를 어떤 방식(예: utf-8)으로 읽고 쓸지 정해요.', analogy: '🈳 글자 번역 규칙.' },
  };

  // 🟪 문제(에러) 종류 이름 — except 뒤나 에러 메시지에 나와요
  const EXCEPTIONS = {
    Exception: '거의 모든 문제를 다 아우르는 큰 분류',
    BaseException: '모든 문제의 가장 큰 분류',
    ValueError: '값이 이상한 문제 (예: int("abc") — 숫자가 아닌 글자를 숫자로 바꾸려 함)',
    TypeError: '종류가 안 맞는 문제 (예: "3" + 4 — 글자와 숫자를 더하려 함)',
    ZeroDivisionError: '0으로 나누려는 문제',
    IndexError: '없는 칸 번호를 찾는 문제 (예: 3칸짜리 리스트의 [5]번 칸)',
    KeyError: '사전에 없는 열쇠(key)를 찾는 문제',
    NameError: '만든 적 없는 이름을 쓰는 문제 (오타일 때가 많아요)',
    AttributeError: '없는 칸이나 도구를 점(.)으로 꺼내려는 문제',
    SyntaxError: '문법 규칙을 어긴 문제 (괄호·콜론·따옴표 빠짐 등)',
    IndentationError: '들여쓰기가 맞지 않는 문제',
    FileNotFoundError: '파일을 찾을 수 없는 문제',
    ImportError: '공구함(모듈)을 가져오지 못한 문제',
    ModuleNotFoundError: '그런 공구함(모듈)이 없는 문제',
    RuntimeError: '실행 중에 생긴 일반적인 문제',
    RecursionError: '레시피가 자기 자신을 너무 많이 부른 문제',
    OverflowError: '숫자가 너무 커진 문제',
    StopIteration: '더 꺼낼 것이 없다는 신호',
    KeyboardInterrupt: '사용자가 Ctrl+C로 멈춘 것',
    AssertionError: 'assert 점검에서 걸린 문제',
    NotImplementedError: '아직 만들지 않은 기능이라는 표시',
    OSError: '컴퓨터(운영체제)와 관련된 문제',
  };

  // 🟪 약속된 이름 (바꾸면 안 돼요)
  const CONVENTIONS = {
    self: { desc: '붕어빵 틀(클래스) 안에서 "지금 이 붕어빵 자기 자신"을 가리키는 약속된 이름이에요.', analogy: '🙋 "나 자신".' },
    cls: { desc: '클래스 메서드에서 "이 틀 자신"을 가리키는 약속된 이름이에요.', analogy: '🐟 "이 틀".' },
    __name__: { desc: '지금 파일이 어떻게 실행됐는지 담겨 있는 약속된 이름이에요. 직접 실행하면 "__main__"이 들어 있어요.', analogy: '🪪 이 파일의 출입증.' },
    __main__: { desc: '"이 파일을 직접 실행했다"는 뜻의 약속된 글자예요.', analogy: '🚩 "내가 주인공" 표시.' },
    __init__: { desc: '붕어빵을 찍어낼 때 자동으로 실행되는 준비 레시피의 약속된 이름이에요.', analogy: '🐟 반죽 붓기 전 준비 단계.' },
    __str__: { desc: 'print로 보여줄 때 어떻게 보일지 정하는 약속된 이름이에요.', analogy: '🏷️ 이름표 디자인.' },
    __repr__: { desc: '개발자용으로 어떻게 보일지 정하는 약속된 이름이에요.', analogy: '🔬 속 모양 이름표.' },
    __len__: { desc: 'len()으로 길이를 물을 때 쓰는 약속된 이름이에요.', analogy: '📏 길이 답변서.' },
    __file__: { desc: '지금 파일의 위치가 담긴 약속된 이름이에요.', analogy: '📍 파일 주소.' },
    __doc__: { desc: '설명 메모(독스트링)가 담긴 약속된 이름이에요.', analogy: '📝 설명서.' },
  };

  // 설명이 있는 기호 (누르면 카드가 떠요)
  const OPS = {
    '=': { desc: '"넣기(대입)"예요. 오른쪽 값을 왼쪽 이름표 상자에 넣어요. 수학의 "같다"가 아니에요!', analogy: '📦 상자에 넣기.' },
    '==': { desc: '양쪽이 같은지 비교해요. 같으면 True, 다르면 False.', analogy: '⚖️ 저울에 올려 비교하기.' },
    '!=': { desc: '양쪽이 다른지 비교해요.', analogy: '⚖️ 다르면 True.' },
    '<': { desc: '왼쪽이 더 작은지 비교해요.', analogy: '⚖️ 작다.' },
    '>': { desc: '왼쪽이 더 큰지 비교해요.', analogy: '⚖️ 크다.' },
    '<=': { desc: '왼쪽이 작거나 같은지 비교해요. (이하)', analogy: '⚖️ 이하.' },
    '>=': { desc: '왼쪽이 크거나 같은지 비교해요. (이상)', analogy: '⚖️ 이상.' },
    '+=': { desc: '원래 값에 더해서 다시 넣어요. a += 1 은 a = a + 1 과 같아요.', analogy: '➕ 저금통에 더 넣기.' },
    '-=': { desc: '원래 값에서 빼서 다시 넣어요.', analogy: '➖ 저금통에서 꺼내기.' },
    '*=': { desc: '원래 값에 곱해서 다시 넣어요.', analogy: '✖️ 불리기.' },
    '/=': { desc: '원래 값을 나눠서 다시 넣어요.', analogy: '➗ 나누기.' },
    '+': { desc: '숫자끼리는 더하기, 글자끼리는 이어 붙이기예요.', analogy: '➕ 더하기/잇기.' },
    '-': { desc: '빼기예요.', analogy: '➖ 빼기.' },
    '*': { desc: '곱하기예요. 글자 * 숫자는 글자를 여러 번 반복해요.', analogy: '✖️ 곱하기.' },
    '/': { desc: '나누기예요. 결과는 항상 소수예요. 7 / 2 → 3.5', analogy: '➗ 나누기.' },
    '//': { desc: '나눈 몫(소수점 버림)이에요. 7 // 2 → 3', analogy: '🍰 몇 조각씩 나눠지나.' },
    '%': { desc: '나눈 나머지예요. 7 % 2 → 1 (짝수·홀수 판별에 자주 써요)', analogy: '🍰 나누고 남은 조각.' },
    '**': { desc: '거듭제곱이에요. 2 ** 3 → 8', analogy: '🚀 여러 번 곱하기.' },
    ':': { desc: '줄 끝의 : 은 "여기부터 아래 들여쓴 줄이 이 문장에 속해요"라는 표시예요. (리스트 자르기[1:3]나 사전 {열쇠: 값}에서는 구분 기호예요.)', analogy: '📂 "아래는 이 폴더 안" 표시.' },
    '.': { desc: '"~의 안에 있는"이라는 뜻이에요. random.randint 는 "random 공구함의 randint 도구"예요.', analogy: '🔑 안에 든 것 꺼내기.' },
  };

  const STATEMENT_WORDS = ['def', 'class', 'if', 'elif', 'else', 'for', 'while', 'return', 'import', 'from', 'try', 'except', 'finally', 'with', 'break', 'continue', 'pass', 'raise', 'global', 'del', 'assert'];
  const BLOCK_WORDS = ['if', 'elif', 'else', 'for', 'while', 'def', 'class', 'try', 'except', 'finally', 'with'];

  /* ====================== 2. 색 분류 ====================== */

  function classify(X) {
    const S = X.sig;
    const isW = X.isWord;
    const isO = X.isOp;
    const set = (t, cat, role, extra) => { t.cat = cat; if (role) t.role = role; if (extra) Object.assign(t, extra); };

    const modules = new Map(); // 코드 안에서 부르는 이름 → 실제 공구함 이름
    const aliasNames = new Set();
    const imported = new Map(); // from 으로 꺼낸 도구 이름 → 공구함 이름
    X.py = { modules, imported };

    // ---- 1) import 문 먼저 ----
    for (const st of X.stmts) {
      const t = st.toks;
      if (isW(t[0], 'import')) {
        set(t[0], 'syntax');
        let j = 1;
        while (j < t.length) {
          const parts = [];
          while (j < t.length && t[j].type === 'ident' && !isW(t[j], 'as')) {
            parts.push(t[j]);
            j++;
            if (isO(t[j], '.')) j++; else break;
          }
          const full = parts.map((p) => p.text).join('.');
          parts.forEach((p, idx) => set(p, 'tool', 'module', { module: parts.slice(0, idx + 1).map((x) => x.text).join('.') }));
          if (isW(t[j], 'as') && t[j + 1] && t[j + 1].type === 'ident') {
            set(t[j], 'syntax');
            set(t[j + 1], 'name', 'alias', { def: true, module: full });
            modules.set(t[j + 1].text, full);
            aliasNames.add(t[j + 1].text);
            j += 2;
          } else if (parts[0]) {
            modules.set(parts[0].text, parts[0].text);
          }
          if (isO(t[j], ',')) j++; else break;
        }
      } else if (isW(t[0], 'from')) {
        set(t[0], 'syntax');
        let j = 1;
        const parts = [];
        while (j < t.length && !isW(t[j], 'import')) { if (t[j].type === 'ident') parts.push(t[j]); j++; }
        const full = parts.map((p) => p.text).join('.');
        parts.forEach((p) => set(p, 'tool', 'module', { module: full }));
        if (isW(t[j], 'import')) { set(t[j], 'syntax'); j++; }
        while (j < t.length) {
          const a = t[j];
          if (isO(a, '*')) { X.skipUndefinedCheck = true; X.py.star = full; }
          if (a.type === 'ident') {
            set(a, 'tool', 'imported', { module: full });
            imported.set(a.text, full);
            if (isW(t[j + 1], 'as') && t[j + 2] && t[j + 2].type === 'ident') {
              set(t[j + 1], 'syntax');
              set(t[j + 2], 'name', 'alias', { def: true, module: full, of: a.text });
              aliasNames.add(t[j + 2].text);
              j += 3;
              continue;
            }
          }
          j++;
        }
      }
    }

    // ---- 2) 이름표를 붙이는 곳(정의) 찾기 + 함수별 범위 ----
    const funcNames = new Set();
    const attrDefs = new Set();
    const seen = new Set();
    const globalDecl = new Set();
    const scopeStack = [];

    const markDef = (tok, role, scope) => {
      if (!tok || tok.type !== 'ident' || tok.cat) return;
      if (KEYWORDS[tok.text] || VALUES[tok.text] || CONVENTIONS[tok.text]) return;
      tok.def = true;
      if (!tok.role) tok.role = role;
      let sc = scope;
      if (role === 'var' && globalDecl.has(scope + '|' + tok.text)) sc = '';
      const key = sc + '|' + tok.text;
      if (!seen.has(key)) { seen.add(key); tok.firstInScope = true; }
    };

    for (const st of X.stmts) {
      const t = st.toks;
      if (!t.length) continue;
      while (scopeStack.length && st.indent <= scopeStack[scopeStack.length - 1].indent) scopeStack.pop();
      const top = scopeStack[scopeStack.length - 1];
      const scope = top ? top.name : '';
      st.scope = scope;
      const f = t[0];

      if (isW(f, 'def') && t[1] && t[1].type === 'ident') {
        const inClass = top && top.kind === 'class';
        markDef(t[1], inClass ? 'method' : 'func', scope);
        funcNames.add(t[1].text);
        if (inClass) attrDefs.add(t[1].text);
        const fnScope = scope + '/' + t[1].text + '#' + st.index;
        scopeStack.push({ indent: st.indent, name: fnScope, kind: 'def' });
        const open = t[2];
        if (isO(open, '(') && open.match) {
          for (let k = open.k + 1; k < open.match.k; k++) {
            const p = S[k];
            if (p.type === 'ident' && p.depth === open.depth + 1 && isO(S[k - 1], '(', ',', '*', '**')) markDef(p, 'param', fnScope);
          }
        }
        continue;
      }
      if (isW(f, 'class') && t[1] && t[1].type === 'ident') {
        markDef(t[1], 'class', scope);
        scopeStack.push({ indent: st.indent, name: scope + '/class:' + t[1].text, kind: 'class' });
        continue;
      }

      for (let j = 0; j < t.length; j++) {
        const x = t[j];
        if (isW(x, 'for')) {
          for (let m = j + 1; m < t.length && !(isW(t[m], 'in') && t[m].depth === x.depth); m++) {
            if (t[m].type === 'ident' && !isO(t[m - 1], '.')) markDef(t[m], 'loopvar', scope);
          }
        } else if (isW(x, 'lambda')) {
          for (let m = j + 1; m < t.length && !isO(t[m], ':'); m++) if (t[m].type === 'ident') markDef(t[m], 'param', scope + '/lambda' + x.i);
        } else if (isW(x, 'as') && t[j + 1] && t[j + 1].type === 'ident') {
          markDef(t[j + 1], 'var', scope);
        } else if (isO(x, ':=') && t[j - 1]) {
          markDef(t[j - 1], 'var', scope);
        } else if (isW(x, 'global', 'nonlocal')) {
          for (let m = j + 1; m < t.length; m++) if (t[m].type === 'ident') globalDecl.add(scope + '|' + t[m].text);
        }
      }

      // 대입문: 맨 바깥의 = 왼쪽이 이름표를 붙이는 곳
      const base = t[0].depth;
      const eqs = [];
      t.forEach((x, idx) => { if (isO(x, '=') && x.depth === base) eqs.push(idx); });
      if (eqs.length) {
        let segStart = 0;
        for (const eq of eqs) {
          let seg = t.slice(segStart, eq);
          const colon = seg.findIndex((x) => isO(x, ':') && x.depth === base);
          if (colon >= 0) seg = seg.slice(0, colon);
          seg.forEach((x, idx) => {
            if (x.type !== 'ident' || x.depth !== base) return;
            const after = seg[idx + 1];
            if (isO(after, '.', '[', '(')) return; // obj.attr / a[i] / f() 의 앞부분은 '쓰는 곳'
            if (isO(seg[idx - 1], '.')) { markDef(x, 'field', 'attr'); attrDefs.add(x.text); return; }
            markDef(x, 'var', scope);
          });
          segStart = eq + 1;
        }
      }
    }

    const definedNames = new Set(S.filter((t) => t.def).map((t) => t.text));
    X.py.funcNames = funcNames;

    // ---- 3) 남은 단어 색 정하기 ----
    for (const tok of S) {
      if (tok.cat) continue;
      if (tok.type === 'string') {
        if (tok.triple && tok.stmt && tok.stmt.toks.length === 1) set(tok, 'comment', 'docstring');
        else if (/^(['"])__main__\1$/.test(tok.text)) set(tok, 'tool', 'convention', { conv: '__main__' });
        else set(tok, 'value');
        continue;
      }
      if (tok.type === 'number') { set(tok, 'value'); continue; }
      if (tok.type === 'op') { if (OPS[tok.text]) set(tok, 'op'); continue; }
      if (tok.type !== 'ident') continue;

      const w = tok.text;
      if (VALUES[w]) { set(tok, 'value', 'const'); continue; }
      if (KEYWORDS[w]) { set(tok, 'syntax'); continue; }

      const p = X.prev(tok);
      if (isO(p, '.')) {
        const baseTok = X.prev(p);
        if (baseTok && baseTok.type === 'ident' && modules.has(baseTok.text) && (baseTok.role === 'module' || baseTok.role === 'alias')) {
          set(tok, 'tool', 'modfunc', { module: modules.get(baseTok.text) });
        } else if (baseTok && baseTok.missingImport) {
          set(tok, 'tool', 'modfunc', { module: baseTok.text });
        } else if (attrDefs.has(w)) {
          set(tok, 'name', funcNames.has(w) ? 'method' : 'field');
        } else if (METHODS[w]) {
          set(tok, 'tool', 'method');
        } else if (/^__\w+__$/.test(w)) {
          set(tok, 'tool', 'convention');
        } else {
          set(tok, 'name', 'field', { external: true });
        }
        continue;
      }
      if (CONVENTIONS[w]) { set(tok, 'tool', 'convention'); continue; }
      if (aliasNames.has(w)) { set(tok, 'name', 'alias'); continue; }
      if (imported.has(w) && !tok.def) { set(tok, 'tool', 'imported', { module: imported.get(w) }); continue; }
      if (modules.has(w) && !tok.def) { set(tok, 'tool', 'module', { module: modules.get(w) }); continue; }
      if (MODULES[w] && isO(X.next(tok), '.') && !definedNames.has(w)) { set(tok, 'tool', 'module', { module: w, missingImport: true }); continue; }

      // 도구에 넘기는 이름 붙은 재료: print(..., end="")
      const n = X.next(tok);
      if (isO(n, '=') && isO(p, '(', ',') && tok.encl && tok.encl.text === '(') {
        const callee = X.prev(tok.encl);
        if (callee && callee.cat === 'tool' && KWARGS[w]) { set(tok, 'tool', 'kwarg'); continue; }
      }
      if (EXCEPTIONS[w]) {
        set(tok, 'tool', 'exception');
        if (tok.def) tok.shadow = true;
        continue;
      }
      if (BUILTINS[w]) {
        set(tok, 'tool', 'builtin');
        if (tok.def) tok.shadow = true;
        continue;
      }
      set(tok, 'name');
    }
  }

  /* ====================== 3. 줄 비유 주석 ====================== */

  function explain(st, X) {
    const t = st.toks;
    const f = t[0];
    if (!f) return null;
    if (f.role === 'docstring') return '📝 <b>설명 메모(독스트링)</b>: 이 레시피나 틀이 무슨 일을 하는지 사람에게 알려주는 글이에요. 실행에는 영향이 없어요.';

    if (f.type === 'ident' && f.cat === 'syntax') {
      switch (f.text) {
        case 'import': return explainImport(t, X);
        case 'from': return explainFrom(t, X);
        case 'def': return explainDef(t, X);
        case 'class': return explainClass(t, X);
        case 'if': case 'elif': return explainIf(t, X);
        case 'else': return '🪧 <b>마지막 길(else)</b>: 위의 어떤 표지판에도 해당하지 않으면 이쪽 길로 가요.';
        case 'for': return explainFor(t, X);
        case 'while': return explainWhile(t, X);
        case 'return': return explainReturn(t, X);
        case 'break': return '🚪 <b>반복 탈출 비상구</b>: 지금 돌고 있는 반복(for/while)에서 바로 빠져나가요.';
        case 'continue': return '⏭️ <b>이번 판만 건너뛰기</b>: 아래 남은 줄은 건너뛰고, 반복의 다음 차례로 넘어가요.';
        case 'pass': return '🤐 <b>빈자리 표시(pass)</b>: 아무 일도 하지 않아요. 내용을 나중에 채울 자리를 비워둔 거예요.';
        case 'try': return '🛟 <b>안전망 깔고 해보기(try)</b>: 아래 줄을 실행해 보다가 문제(에러)가 생기면 except 쪽으로 넘어가요.';
        case 'except': {
          const kinds = t.filter((x) => x.role === 'exception');
          const what = kinds.length
            ? kinds.map((x) => `${X.h.tool(x.text)}(${EXCEPTIONS[x.text].replace(/ \(.*\)$/, '')})`).join(', ') + ' 같은 '
            : '';
          return `🛟 <b>문제가 생겼을 때(except)</b>: 위 try 안에서 ${what}문제가 생기면 멈추지 않고 아래 줄을 실행해요.`;
        }
        case 'finally': return '🧹 <b>마지막 뒷정리(finally)</b>: 문제가 생기든 안 생기든 마지막에 꼭 실행해요.';
        case 'with': return '🚪 <b>자동문(with)</b>: 파일처럼 열고 닫아야 하는 것을 쓰고, 다 쓰면 알아서 닫아줘요.';
        case 'raise': return '🚨 <b>비상벨(raise)</b>: 일부러 문제(에러)를 일으켜서 "여기서 멈춰!"라고 알려요.';
        case 'global': return '🏠 <b>공용 상자 쓰기</b>: 이 레시피 안에서 바깥(전체)에 있는 상자를 직접 쓰겠다고 알려요.';
        case 'del': return '🗑️ <b>지우기(del)</b>: 이름표나 칸에 든 값을 지워요.';
        case 'assert': return '✅ <b>중간 점검(assert)</b>: 이 조건이 꼭 맞아야 해요. 틀리면 에러를 내고 멈춰요.';
        default: break;
      }
    }

    const eq = X.findTop(t, '=', '+=', '-=', '*=', '/=', '//=', '%=', '**=');
    if (eq > 0) return explainAssign(t, eq, X);
    return explainCallStmt(t, X);
  }

  function explainImport(t, X) {
    const H = X.h;
    const items = [];
    for (let j = 1; j < t.length; j++) {
      if (t[j].role === 'module' && !X.isOp(t[j + 1], '.')) {
        const alias = X.isWord(t[j + 1], 'as') ? t[j + 2] : null;
        items.push({ mod: t[j].module, alias });
      }
    }
    if (!items.length) return null;
    const parts = items.map((it) => {
      const info = MODULES[it.mod];
      return `${H.tool(it.mod)}${info ? `(${info.short})` : ''}${it.alias ? ` → 별명 ${H.name(it.alias.text)}` : ''}`;
    });
    const first = items[0];
    const callName = first.alias ? first.alias.text : first.mod;
    let s = `🧰 <b>공구함 가져오기</b>: ${parts.join(', ')} 공구함을 꺼내와요. 이제 ${H.code(callName + '.도구이름')} 처럼 안에 든 도구를 꺼내 쓸 수 있어요.`;
    if (items.some((it) => it.alias)) s += ' as 뒤의 별명은 마음대로 지어도 돼요.';
    return s;
  }

  function explainFrom(t, X) {
    const H = X.h;
    const mod = t[1] ? t[1].module : '';
    if (t.some((x) => X.isOp(x, '*'))) return `🧰 <b>공구함 통째로 쏟기</b>: ${H.tool(mod)} 공구함의 도구를 한꺼번에 다 꺼내와요. 어떤 이름이 들어왔는지 안 보여서 헷갈릴 수 있어요.`;
    const tools = t.filter((x) => x.role === 'imported').map((x) => H.tool(x.text));
    if (!tools.length) return null;
    return `🧰 <b>공구함에서 도구만 꺼내기</b>: ${H.tool(mod)} 공구함에서 ${tools.join(', ')} 도구만 꺼내와요. 이제 앞에 ${H.code(mod + '.')} 없이 바로 쓸 수 있어요.`;
  }

  function paramsOf(t, X) {
    const open = t[2];
    const params = [];
    if (X.isOp(open, '(') && open.match) {
      for (let k = open.k + 1; k < open.match.k; k++) {
        const p = X.sig[k];
        if (p.type === 'ident' && p.depth === open.depth + 1 && X.isOp(X.sig[k - 1], '(', ',', '*', '**')) params.push(p);
      }
    }
    return params;
  }

  function explainDef(t, X) {
    const H = X.h;
    const nameTok = t[1];
    if (!nameTok) return null;
    const params = paramsOf(t, X);
    const real = params.filter((p) => p.text !== 'self' && p.text !== 'cls');
    const list = real.map((p) => H.name(p.text)).join(', ');
    const lastName = real.length ? real[real.length - 1].text : '';
    if (nameTok.text === '__init__') {
      return `🐟 <b>준비 레시피(__init__)</b>: 붕어빵 틀로 새 붕어빵을 찍어낼 때 <b>자동으로 먼저 실행</b>되는 약속된 레시피예요.${real.length ? ` 재료로 ${list}${josa(lastName, '을/를')} 받아요.` : ''} self는 '지금 찍어낸 붕어빵 자기 자신'이에요.`;
    }
    const isMethod = nameTok.role === 'method';
    let s = `📇 <b>레시피 카드 만들기</b>: ${X.nj(nameTok.text, '이라는/라는')} ${isMethod ? '레시피(메서드)' : '레시피(함수)'}를 적어둬요. `;
    s += real.length ? `재료(매개변수)는 ${list}${josa(lastName, '이에요/예요')}. ` : '재료 없이 만드는 레시피예요. ';
    s += '아래 들여쓴 줄들이 요리 순서예요. 지금은 적어두기만 하고, 이름을 불러야(호출) 실제로 요리해요.';
    if (params[0] && params[0].text === 'self') s += ' (맨 앞 self는 붕어빵 자기 자신을 가리키는 약속된 이름이에요.)';
    return s;
  }

  function explainClass(t, X) {
    const H = X.h;
    const nameTok = t[1];
    if (!nameTok) return null;
    let s = `🐟 <b>붕어빵 틀 만들기</b>: ${X.nj(nameTok.text, '이라는/라는')} 틀(클래스)을 만들어요. 이 틀로 같은 모양의 붕어빵(객체)을 여러 개 찍어낼 수 있어요.`;
    if (X.isOp(t[2], '(') && t[2].match && t[2].match.k > t[2].k + 1) {
      s += ` 괄호 안 ${X.fragOf(X.sig.slice(t[2].k + 1, t[2].match.k))} 틀을 바탕으로 만들어요(상속).`;
    }
    return s;
  }

  function colonIndex(t, X) {
    const c = X.findTop(t, ':');
    return c < 0 ? t.length : c;
  }

  function explainIf(t, X) {
    const cond = t.slice(1, colonIndex(t, X));
    if (!cond.length) return null;
    if (cond.length === 3 && cond[0].text === '__name__' && /__main__/.test(cond[2].text)) {
      return '🚩 <b>약속된 문장</b>: "이 파일을 직접 실행했을 때만" 아래 줄을 실행하라는 뜻이에요. 다른 파일이 공구함처럼 가져다 쓸 때는 실행되지 않아요.';
    }
    if (t[0].text === 'elif') return `🪧 <b>다음 표지판(elif)</b>: 위 표지판에 해당하지 않았다면, 이번엔 ${X.cond(cond, 'if')} 아래 줄로 가요.`;
    return `🪧 <b>갈림길 표지판</b>: 만약 ${X.cond(cond, 'if')} 아래 들여쓴 줄로 가요.`;
  }

  function literalNum(arr) {
    if (arr.length === 1 && arr[0].type === 'number' && /^\d+$/.test(arr[0].text)) return Number(arr[0].text);
    if (arr.length === 2 && arr[0].text === '-' && arr[1].type === 'number' && /^\d+$/.test(arr[1].text)) return -Number(arr[1].text);
    return null;
  }

  function explainFor(t, X) {
    const H = X.h;
    const inIdx = t.findIndex((x) => X.isWord(x, 'in') && x.depth === t[0].depth);
    if (inIdx < 0) return null;
    const targets = t.slice(1, inIdx).filter((x) => x.type === 'ident');
    const iter = t.slice(inIdx + 1, colonIndex(t, X));
    if (!iter.length) return null;
    const tgt = targets.map((x) => H.name(x.text)).join(', ');

    if (iter[0].text === 'range' && X.isOp(iter[1], '(') && iter[1].match === iter[iter.length - 1]) {
      const a = X.args(iter[1]);
      const endOf = (arr) => {
        const n = literalNum(arr);
        return n !== null ? `${H.val(String(n - 1))}번` : `${X.fragOf(arr)} 바로 앞 번호`;
      };
      const startOf = (arr) => `${X.fragOf(arr)}번`;
      let desc = '';
      if (a.length === 1) {
        const n = literalNum(a[0]);
        desc = `0번부터 ${endOf(a[0])}까지${n !== null && n > 0 ? ` (모두 ${n}장)` : ''}`;
      } else if (a.length === 2) {
        desc = `${startOf(a[0])}부터 ${endOf(a[1])}까지`;
      } else if (a.length >= 3) {
        const step = literalNum(a[2]);
        desc = step !== null && step < 0
          ? `${startOf(a[0])}부터 ${H.val(String(-step))}씩 거꾸로 내려가며 ${X.fragOf(a[1])} 바로 앞 번호까지`
          : `${startOf(a[0])}부터 ${X.fragOf(a[2])}씩 건너뛰며 ${X.fragOf(a[1])} 바로 앞 번호까지`;
      }
      return `🎫 <b>번호표 기계</b>: ${X.fj(iter, '은/는')} ${desc} 번호표를 뽑아요. 👥 번호표를 한 장씩 꺼내 ${tgt} 상자에 넣고, 그때마다 아래 들여쓴 줄을 반복해요.`;
    }
    if (iter.length === 1 && iter[0].type === 'string') {
      return `👥 <b>한 글자씩 처리하기</b>: 글자 ${X.fragOf(iter)}에서 맨 앞 글자부터 하나씩 꺼내 ${tgt} 상자에 넣고, 그때마다 아래 들여쓴 줄을 반복해요.`;
    }
    if (iter[0].text === 'enumerate') {
      return `👥 <b>번호 붙여 한 명씩 처리하기</b>: ${X.fragOf(iter)}에서 하나씩 꺼낼 때마다 번호(0부터)와 내용을 함께 ${tgt} 상자에 나눠 넣고, 아래 들여쓴 줄을 반복해요.`;
    }
    return `👥 <b>줄 선 사람 한 명씩 처리하기</b>: ${X.fragOf(iter)} 안에 있는 것을 맨 앞부터 하나씩 꺼내 ${tgt} 상자에 넣고, 그때마다 아래 들여쓴 줄을 반복해요.`;
  }

  function explainWhile(t, X) {
    const cond = t.slice(1, colonIndex(t, X));
    if (!cond.length) return null;
    if (cond.length === 1 && (cond[0].text === 'True' || cond[0].text === '1')) {
      return '🔁 <b>무한 반복</b>: 조건이 늘 True(참)라서 스스로 끝나지 않아요. 영원히 돌기 때문에, 안쪽에 반복 탈출 비상구(break)가 꼭 있어야 해요.';
    }
    return `🔁 <b>조건이 맞는 동안 계속</b>: ${X.cond(cond, 'while')} 아래 들여쓴 줄을 계속 반복해요. (배고픈 동안 계속 먹기처럼요!) 조건이 끝내 안 바뀌면 영원히 돌 수 있어요.`;
  }

  function explainReturn(t, X) {
    const H = X.h;
    const rest = t.slice(1);
    if (!rest.length) return '🛵 <b>심부름 끝</b>: 결과 없이 레시피를 끝내고, 부른 곳으로 돌아가요.';
    const what = rest.length === 1 && rest[0].cat === 'name' ? `${H.name(rest[0].text)} 상자 안의 값` : `${X.fragOf(rest)} 계산 결과`;
    return `🛵 <b>심부름 다녀와서 결과 건네주기</b>: ${X.obj(what)} 레시피를 부른 곳에 건네주고, 이 레시피는 여기서 끝나요.`;
  }

  /** 오른쪽 값이 무엇인지 명사로 풀기 */
  function describeValue(rhs, X) {
    const H = X.h;
    const f = rhs[0];
    const last = rhs[rhs.length - 1];
    if (rhs.length === 1) {
      if (f.type === 'number' || f.type === 'string' || f.role === 'const') {
        const txt = f.text.length > 30 ? f.text.slice(0, 28) + '…' : f.text;
        return { kind: 'literal', html: H.val(txt) };
      }
      if (f.cat === 'name') return { kind: 'name', html: `${H.name(f.text)} 상자 안의 값` };
    }
    if (rhs.length === 2 && f.text === '-' && rhs[1].type === 'number') return { kind: 'literal', html: H.val('-' + rhs[1].text) };
    if (X.isOp(f, '[') && f.match === last) {
      const inner = X.sig.slice(f.k + 1, last.k);
      if (inner.some((x) => X.isWord(x, 'for') && x.depth === f.depth + 1)) return { kind: 'comp' };
      const items = X.args(f).filter((a) => a.length);
      return { kind: 'list', items };
    }
    if (X.isOp(f, '{') && f.match === last) return { kind: 'dict', html: rhs.length === 2 ? '빈 사전(dict)' : '사전(dict, 열쇠:값 모음)' };

    // 호출: 이름(…) 또는 모듈.이름(…)
    if (X.isOp(last, ')') && last.match) {
      const open = last.match;
      const fn = X.prev(open);
      const startsAtFn = fn && (fn === f || (X.isOp(X.prev(fn), '.') && X.prev(fn, 2) === f));
      if (fn && fn.type === 'ident' && startsAtFn) {
        const a = X.args(open);
        // input / int(input()) / float(input())
        if (fn.text === 'input' && fn === f) return { kind: 'input', prompt: a[0], conv: null };
        if ((fn.text === 'int' || fn.text === 'float') && fn === f && a.length === 1 && a[0][0] && a[0][0].text === 'input' && X.isOp(a[0][1], '(')) {
          return { kind: 'input', prompt: X.args(a[0][1])[0], conv: fn.text };
        }
        const ni = fn.cat === 'name' ? X.nameInfo(fn.text) : null;
        if (ni && ni.role === 'class') return { kind: 'object', html: `${H.name(fn.text)} 틀로 찍어낸 새 붕어빵 객체` };
        if (fn.cat === 'name') return { kind: 'call', html: `${H.name(fn.text)} 레시피대로 요리해서 돌려받은 값` };
        let entry = null;
        if (fn.role === 'modfunc' || fn.role === 'imported') entry = MODFUNCS[fn.module + '.' + fn.text];
        else if (fn.role === 'builtin') entry = BUILTINS[fn.text];
        if (entry && entry.say) {
          const said = entry.say(a, X);
          if (said) return { kind: 'tool', html: said, tool: fn };
        }
        return { kind: 'tool', html: `${X.fragOf(rhs)}의 결과`, tool: fn };
      }
    }
    return { kind: 'expr', html: `${X.fragOf(rhs)} 계산 결과` };
  }

  function explainAssign(t, eq, X) {
    const H = X.h;
    const op = t[eq].text;
    const lhs = t.slice(0, eq);
    const rhs = t.slice(eq + 1);
    if (!rhs.length || !lhs.length) return null;
    if (op !== '=') return explainAug(lhs, rhs, op, X);
    if (X.findTop(rhs, '=') >= 0) return '📦 <b>여러 상자에 한 번에 넣기</b>: = 왼쪽에 있는 상자들 모두에 맨 오른쪽 값을 똑같이 넣어요.';

    const colon = X.findTop(lhs, ':');
    const target = colon >= 0 ? lhs.slice(0, colon) : lhs;
    const parts = X.splitTop(target, ',').filter((p) => p.length);
    if (parts.length > 1) {
      return `📦 <b>여러 상자에 나눠 넣기</b>: ${parts.map((p) => X.fragOf(p)).join(', ')} 상자에 = 오른쪽 값들을 순서대로 하나씩 나눠 넣어요.`;
    }
    const v = describeValue(rhs, X);

    // 이름 하나에 넣기
    if (target.length === 1 && target[0].type === 'ident') {
      const tok = target[0];
      const nm = tok.text;
      const first = !!tok.firstInScope;
      if (v.kind === 'input') {
        const prompt = v.prompt && v.prompt.length ? `화면에 ${X.fragOf(v.prompt)}라고 묻고 ` : '';
        const conv = v.conv ? `받은 대답(글자)을 ${H.tool(v.conv)} 도구로 숫자로 바꾼 뒤, ` : '받은 대답을 ';
        const box = first ? `${X.nj(nm, '이라는/라는')} 이름표를 붙인 <b>새 상자</b>에 넣어요.` : `${H.name(nm)} 상자 안 내용을 그 값으로 바꿔요.`;
        const tip = v.conv ? '' : ' 💡 input으로 받은 건 숫자처럼 보여도 항상 <b>글자</b>예요.';
        return `🪟 <b>질문 창구</b>: ${prompt}키보드 대답을 기다려요. ${conv}${box}${tip}`;
      }
      if (v.kind === 'comp') {
        return `📦 <b>한 번에 줄 세우기(리스트 컴프리헨션)</b>: 대괄호 안의 for로 하나씩 꺼내면서 바로 새 줄(리스트)을 만들어 ${X.nj(nm, '이라는/라는')} 이름표를 붙여요.${rhs.some((x) => X.isWord(x, 'if')) ? ' if 조건에 맞는 것만 골라 담아요.' : ''}`;
      }
      if (v.kind === 'list') {
        const lastItem = v.items.length ? v.items[Math.min(4, v.items.length - 1)] : null;
        const inside = v.items.length
          ? ` 안에 ${v.items.slice(0, 5).map((a) => X.fragOf(a, 16)).join(', ')}${v.items.length > 5 ? ' …' : ''}${josa(v.items.length > 5 ? '…' : lastItem[lastItem.length - 1].text, '이/가')} 차례로 들어 있어요 (${v.items.length}칸).`
          : ' 지금은 비어 있어요.';
        return first
          ? `📦 <b>줄 세운 상자들(리스트)</b>을 새로 만들어 ${X.nj(nm, '이라는/라는')} 이름표를 붙여요.${inside}`
          : `📦 ${H.name(nm)} 이름표를 새 줄(리스트)로 옮겨 붙여요.${inside}`;
      }
      const lead = v.kind === 'object' ? '🐟' : v.kind === 'call' ? '🍳' : v.kind === 'tool' && v.tool && v.tool.module === 'random' ? '🎲' : '📦';
      if (first) {
        return `${lead} <b>새 상자</b>를 만들어 ${X.nj(nm, '이라는/라는')} 이름표를 붙이고, 그 안에 ${X.obj(v.html)} 넣어요.`;
      }
      return `${lead} ${H.name(nm)} 상자 안 내용을 ${X.to(v.html)} 바꿔요. 원래 있던 값은 사라져요.`;
    }

    // 객체.칸 = 값
    if (target.length >= 3 && X.isOp(target[target.length - 2], '.') && target[target.length - 1].type === 'ident') {
      const attr = target[target.length - 1];
      const objToks = target.slice(0, -2);
      const isSelf = objToks.length === 1 && objToks[0].text === 'self';
      return `📦 ${X.fragOf(objToks)} 안의 ${H.name(attr.text)} 칸에 ${X.obj(v.html || X.fragOf(rhs))} 넣어요.${isSelf ? ' (붕어빵마다 따로 가진 상자예요)' : ''}`;
    }
    // 줄[번호] = 값
    const lastT = target[target.length - 1];
    if (X.isOp(lastT, ']') && lastT.match && target[0].type === 'ident' && X.prev(lastT.match) === target[0]) {
      const idx = X.sig.slice(lastT.match.k + 1, lastT.k);
      return `📦 ${H.name(target[0].text)} 줄의 ${X.fragOf(idx)}번 칸 내용을 ${X.to(v.html || X.fragOf(rhs))} 바꿔요.`;
    }
    return `📦 ${X.fragOf(target)}에 ${X.obj(v.html || X.fragOf(rhs))} 넣어요.`;
  }

  function explainAug(lhs, rhs, op, X) {
    const H = X.h;
    const target = lhs.length === 1 && lhs[0].type === 'ident' ? H.name(lhs[0].text) : X.fragOf(lhs);
    const nm = lhs.length === 1 ? lhs[0].text : '';
    const one = rhs.length === 1 && rhs[0].text === '1';
    if (op === '+=' && one) return `➕ <b>하나 세기</b>: ${target} 상자 값을 1 늘려요. (${H.code(`${nm} = ${nm} + 1`)} 과 같아요)`;
    if (op === '-=' && one) return `➖ <b>하나 빼기</b>: ${target} 상자 값을 1 줄여요.`;
    const v = X.fragOf(rhs);
    const last = rhs[rhs.length - 1].text;
    const map = {
      '+=': `원래 값에 ${v}${josa(last, '을/를')} 더해서`,
      '-=': `원래 값에서 ${v}${josa(last, '을/를')} 빼서`,
      '*=': `원래 값에 ${v}${josa(last, '을/를')} 곱해서`,
      '/=': `원래 값을 ${v}${josa(last, '으로/로')} 나눠서`,
      '//=': `원래 값을 ${v}${josa(last, '으로/로')} 나눈 몫을`,
      '%=': `원래 값을 ${v}${josa(last, '으로/로')} 나눈 나머지를`,
      '**=': `원래 값을 ${v}번 거듭제곱해서`,
    };
    return `➕ <b>상자 값 고치기</b>: ${target} 상자의 ${map[op] || '원래 값을 계산해서'} 다시 넣어요.`;
  }

  function explainCallStmt(t, X) {
    const H = X.h;
    const last = t[t.length - 1];
    if (!X.isOp(last, ')') || !last.match) return null;
    const open = last.match;
    const fn = X.prev(open);
    if (!fn || fn.type !== 'ident') return null;
    const dot = X.prev(fn);
    const hasRecv = X.isOp(dot, '.') && dot.k > t[0].k;
    const recv = hasRecv ? t.slice(0, dot.k - t[0].k) : null;
    if (!hasRecv && fn !== t[0]) return null;
    const args = X.args(open);

    if (!hasRecv && fn.text === 'print') return explainPrint(args, X);
    if (hasRecv && fn.text === 'append' && fn.cat === 'tool') {
      return `🚶 <b>줄 맨 뒤에 세우기</b>: ${X.fragOf(recv)} 줄 맨 뒤에 ${args[0] ? X.fj(args[0], '을/를') : '값을'} 세워요(추가해요).`;
    }
    if (hasRecv && fn.role === 'modfunc') {
      const e = MODFUNCS[fn.module + '.' + fn.text];
      return `🧰 ${H.tool(X.textOf(recv) + '.' + fn.text)} 도구를 써요${e ? ' — ' + e.desc : '.'}`;
    }
    if (hasRecv && fn.role === 'method' && fn.cat === 'tool') {
      return `🧰 ${X.fragOf(recv)}에 ${H.tool(fn.text)} 도구를 써요 — ${METHODS[fn.text].desc}`;
    }
    const withArgs = args.length && args[0].length ? ` 재료로 ${args.map((a) => X.fragOf(a, 20)).join(', ')}${josa(args[args.length - 1].slice(-1)[0].text, '을/를')} 넣어요.` : '';
    if (fn.cat === 'name') {
      const ni = X.nameInfo(fn.text);
      if (!hasRecv && ni && ni.role === 'class') return `🐟 <b>붕어빵 찍어내기</b>: ${H.name(fn.text)} 틀로 새 붕어빵(객체)을 하나 찍어내요.${withArgs}`;
      if (hasRecv) return `🍳 <b>레시피대로 요리하기</b>: ${X.fragOf(recv)}의 ${H.name(fn.text)} 레시피(메서드)를 불러서 실행해요.${withArgs}`;
      return `🍳 <b>레시피대로 요리하기</b>: ${X.nj(fn.text, '이라는/라는')} 레시피를 불러서 실행해요(함수 호출).${withArgs}`;
    }
    if (fn.role === 'builtin' && BUILTINS[fn.text]) return `🧰 ${H.tool(fn.text)} 도구를 써요 — ${BUILTINS[fn.text].desc}`;
    if (fn.role === 'imported') {
      const e = MODFUNCS[fn.module + '.' + fn.text];
      return `🧰 ${H.tool(fn.text)} 도구를 써요${e ? ' — ' + e.desc : '.'}`;
    }
    return null;
  }

  function explainPrint(args, X) {
    const parts = args.filter((a) => a.length);
    if (!parts.length) return '📢 <b>확성기</b>: 괄호 안이 비어 있으면 빈 줄 하나를 보여줘요.';
    const isKw = (a) => a.length >= 2 && a[0].role === 'kwarg' && X.isOp(a[1], '=');
    const shown = parts.filter((a) => !isKw(a));
    const kws = parts.filter(isKw);
    let s = '📢 <b>확성기</b>: ';
    if (shown.length) {
      const first = shown[0][0];
      const lastArr = shown[shown.length - 1];
      const lastTok = lastArr[lastArr.length - 1];
      s += `화면에 ${X.frag(first, lastTok, 56)}${josa(lastTok.text, '을/를')} 보여줘요.`;
    } else {
      s += '화면에 빈 줄을 보여줘요.';
    }
    const all = shown.flat();
    if (all.some((x) => x.fPiece)) s += ' f-문자열이라 { } 자리에 상자 안의 값이 끼워져요.';
    if (shown.length > 1) s += ' 쉼표(,)로 나눈 것들은 한 칸씩 띄어서 이어 나와요.';
    if (shown.some((a) => a.some((x) => X.isOp(x, '+') && x.depth === a[0].depth) && a.some((x) => x.type === 'string'))) s += ' + 는 글자끼리 이어 붙여요(띄어쓰기 없이).';
    kws.forEach((a) => {
      if (a[0].text === 'end') s += ` ${X.fragOf(a)}${josa(a[a.length - 1].text, '은/는')} 끝에 줄 바꿈 대신 붙일 글자예요.`;
      if (a[0].text === 'sep') s += ` ${X.fragOf(a)}${josa(a[a.length - 1].text, '은/는')} 사이에 끼울 글자예요.`;
    });
    return s;
  }

  /* ====================== 4. 초보 실수 알림 ====================== */

  function check(X) {
    const H = X.h;
    const stmts = X.stmts;
    const isW = X.isWord;
    const isO = X.isOp;
    const indentStack = [0];
    let prevOpened = false;

    stmts.forEach((st, si) => {
      const t = st.toks;
      const f = t[0];
      const last = t[t.length - 1];
      const nextSt = stmts[si + 1];

      // (1) 들여쓰기
      const top = indentStack[indentStack.length - 1];
      if (prevOpened) {
        if (st.indent > top) indentStack.push(st.indent);
      } else if (st.indent > top) {
        X.warn(st.firstLine, '이 줄만 갑자기 안쪽으로 들어가 있어요. 위 줄과 같은 위치에서 시작해야 하는지 확인해 보세요. (파이썬은 들여쓰기로 "어디에 속한 줄인지"를 구분해요)', undefined, 'indent-unexpected');
      } else if (st.indent < top) {
        while (indentStack.length > 1 && indentStack[indentStack.length - 1] > st.indent) indentStack.pop();
        if (indentStack[indentStack.length - 1] !== st.indent) {
          X.warn(st.firstLine, '이 줄의 들여쓰기 위치가 위쪽 줄들과 딱 맞지 않아요. 스페이스 개수를 세어 보세요.', undefined, 'indent-mismatch');
        }
      }

      // (2) 콜론(:) 빠짐
      const isBlock = f.type === 'ident' && f.cat === 'syntax' && BLOCK_WORDS.includes(f.text);
      const opens = isBlock && isO(last, ':');
      const noColon = isBlock && !t.some((x) => isO(x, ':') && x.depth === f.depth);
      if (noColon) {
        X.warn(st.lastLine, `${H.syn(f.text)} 줄 끝에 콜론(:)이 빠진 것 같아요. 콜론은 "여기부터 아래 들여쓴 줄이 이 문장에 속해요"라는 표시예요.`, undefined, 'colon', { kw: f.text });
      }
      if (opens) {
        if (!nextSt) X.warn(st.firstLine, '콜론(:) 다음에 실행할 줄이 없어요. 이 문장에 속한 줄을 아래에 들여써서 적어 주세요.', undefined, 'indent-missing');
        else if (nextSt.indent <= st.indent) X.warn(st.firstLine, '이 줄이 콜론(:)으로 끝났는데, 다음 줄이 안쪽으로 들여쓰기 되어 있지 않아요. 이 문장에 속한 줄은 한 단계 안쪽(보통 스페이스 4칸)으로 들어가야 해요.', undefined, 'indent-missing');
      }
      prevOpened = opens || noColon;

      // (3) 조건 안에 = 하나
      if (isW(f, 'if', 'elif', 'while')) {
        const bad = t.find((x) => isO(x, '=') && x.depth === f.depth);
        if (bad) X.warn(st.firstLine, '조건 안에 <b>=</b>가 하나만 있어요. "상자에 넣기"와 "같은지 비교하기"는 다른 기호예요. 어느 쪽을 쓰려던 건지 확인해 보세요.', undefined, 'assign-in-cond');
      }

      // (4) while True 인데 비상구가 없음
      if (isW(f, 'while') && t[1] && (t[1].text === 'True' || t[1].text === '1') && isO(t[2], ':')) {
        let hasExit = false;
        for (let j = si + 1; j < stmts.length && stmts[j].indent > st.indent; j++) {
          const g = stmts[j].toks;
          if (g.some((x) => isW(x, 'break', 'return') || (x.text === 'exit' && x.cat === 'tool'))) { hasExit = true; break; }
        }
        if (!hasExit) X.warn(st.firstLine, '이 무한 반복 안에 비상구(break)가 안 보여요. 끝나는 길이 없으면 프로그램이 영원히 멈추지 않아요.', undefined, 'infinite-while');
      }

      // (5) 다른 언어 습관
      t.forEach((x) => {
        if (isO(x, '++', '--')) X.warn(x.line, `파이썬에는 <b>${x.text}</b> 기호가 없어요. 1을 더하거나 빼는 파이썬다운 방법을 찾아보세요.`, 'pp:' + x.line, 'pp', { op: x.text });
        if (isO(x, '&&', '||')) X.warn(x.line, `파이썬에서는 <b>${x.text}</b> 대신 "그리고/또는"을 영어 단어로 써요.`, 'logic:' + x.line, 'logic-op', { op: x.text });
      });
      if (isO(f, '//')) X.warn(st.firstLine, '파이썬에서 메모(주석)는 // 가 아니라 다른 기호로 시작해요. 이 줄을 메모로 쓰려던 건지 확인해 보세요.', undefined, 'slash-comment');
      if (isW(f, 'print') && f.cat === 'tool' && t[1] && !isO(t[1], '(')) {
        X.warn(st.firstLine, '파이썬 3에서는 print 뒤에 괄호 ( )가 꼭 있어야 해요.', undefined, 'print-paren');
      }
    });

    // (6) 도구 이름을 내 이름으로 덮어쓰기
    for (const t of X.sig) {
      if (t.shadow) {
        t.warn = true;
        X.warn(t.line, `${X.nj(t.text, '은/는')} 이미 있는 도구 이름이에요. 덮어쓰면 원래 ${H.tool(t.text)} 기능을 못 써요. 다른 이름을 지어보세요.`, 'shadow:' + t.text, 'shadow', { name: t.text });
      }
      if (t.missingImport) {
        t.warn = true;
        X.warn(t.line, `${H.tool(t.text)} 공구함을 쓰려면 먼저 가져와야(import) 해요. 맨 위에서 가져왔는지 확인해 보세요.`, 'imp:' + t.text, 'missing-import', { name: t.text });
      }
    }
  }

  /* ====================== 5. 단어 카드 설명 ====================== */

  function info(tok, X) {
    const w = tok.text;
    if (tok.cat === 'syntax') return KEYWORDS[w] || { desc: '파이썬 문법 단어예요.' };
    if (tok.cat === 'value' && VALUES[w]) return VALUES[w];
    if (tok.cat === 'op') return OPS[w] || null;
    if (tok.cat === 'tool') {
      if (tok.role === 'module') {
        const m = MODULES[tok.module] || MODULES[w];
        return m ? { desc: m.desc, analogy: m.analogy } : { desc: `'${tok.module || w}' 공구함(모듈)이에요. import로 가져와서 안의 도구를 꺼내 써요.`, analogy: '🧰 공구함.' };
      }
      if (tok.role === 'modfunc' || tok.role === 'imported') {
        return MODFUNCS[tok.module + '.' + w] || { desc: `'${tok.module}' 공구함 안에 들어 있는 도구예요.`, analogy: '🔧 공구함에서 꺼낸 도구.' };
      }
      if (tok.role === 'method') return METHODS[w];
      if (tok.role === 'convention') return Object.assign({ badge: '약속된 이름' }, CONVENTIONS[tok.conv || w] || { desc: '파이썬이 미리 정해둔 약속된 이름이에요. 마음대로 바꾸면 안 돼요.' });
      if (tok.role === 'kwarg') return KWARGS[w];
      if (tok.role === 'exception') {
        return { badge: '문제 종류 이름', desc: `${EXCEPTIONS[w]}. 어떤 종류의 문제(에러)인지 나타내는 이름이에요. 에러 메시지 맨 끝 줄이나 except 뒤에서 볼 수 있어요.`, analogy: '🚨 병원 진단명처럼 "무슨 문제인지" 알려주는 이름표예요.' };
      }
      return BUILTINS[w] || { desc: '미리 만들어진 도구예요.' };
    }
    return null;
  }

  /** 이름 바꾸기에서 새 이름이 괜찮은지 (괜찮으면 null) */
  function validateName(n) {
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n)) {
      if (/^\p{N}/u.test(n)) return '이름은 숫자로 시작할 수 없어요. (예: 1st ✗ → first ✓)';
      if (/\s/.test(n)) return '이름에는 띄어쓰기를 넣을 수 없어요. 단어를 이으려면 _ 를 써보세요. (예: my_score)';
      return '이름에는 글자, 숫자, _ 만 쓸 수 있어요. 기호(-, !, ? 등)는 안 돼요.';
    }
    if (KEYWORDS[n] || VALUES[n]) return `${n}${josa(n, '은/는')} 파이썬 문법 단어라 이름으로 쓸 수 없어요. 컴퓨터가 문법인지 이름인지 헷갈려요.`;
    if (BUILTINS[n] || CONVENTIONS[n] || EXCEPTIONS[n]) return `${n}${josa(n, '은/는')} 이미 있는 도구 이름이에요. 이 이름을 쓰면 원래 ${n} 기능을 못 쓰게 돼요.`;
    if (MODULES[n]) return `${n}${josa(n, '은/는')} 공구함(모듈) 이름이라 헷갈릴 수 있어요. 다른 이름을 지어보세요.`;
    return null;
  }

  /* ====================== 6. 예제 ====================== */

  const examples = [
    {
      title: '① 이름 물어보고 인사하기',
      code: [
        '# 이름을 물어보고 인사하는 프로그램',
        'name = input("이름이 뭐예요? ")',
        'hobby = input("좋아하는 게 뭐예요? ")',
        'greeting = "반가워요"',
        '',
        'print(greeting, name + "님!")',
        'print(f"{name}님은 {hobby}을(를) 좋아하는군요.")',
      ].join('\n'),
    },
    {
      title: '② 구구단',
      code: [
        '# 원하는 단의 구구단 출력하기',
        'dan = int(input("몇 단을 볼까요? "))',
        'print(f"--- {dan}단 ---")',
        '',
        'for i in range(1, 10):',
        '    result = dan * i',
        '    print(dan, "x", i, "=", result)',
      ].join('\n'),
    },
    {
      title: '③ 점수 평균 구하기',
      code: [
        '# 점수 목록의 평균을 구하고 합격 여부 알려주기',
        'def get_average(numbers):',
        '    total = 0',
        '    for num in numbers:',
        '        total += num',
        '    return total / len(numbers)',
        '',
        'scores = []',
        'scores.append(90)',
        'scores.append(75)',
        'scores.append(82)',
        '',
        'avg = get_average(scores)',
        'print("평균:", avg)',
        '',
        'if avg >= 80:',
        '    print("합격이에요!")',
        'else:',
        '    print("조금만 더 힘내요!")',
      ].join('\n'),
    },
    {
      title: '④ 숫자 맞히기 게임',
      code: [
        '# 1~50 사이 숫자 맞히기 게임',
        'import random',
        '',
        'answer = random.randint(1, 50)',
        'tries = 0',
        '',
        'while True:',
        '    guess = int(input("숫자를 맞혀보세요: "))',
        '    tries += 1',
        '    if guess > answer:',
        '        print("더 작은 숫자예요.")',
        '    elif guess < answer:',
        '        print("더 큰 숫자예요.")',
        '    else:',
        '        print(f"정답! {tries}번 만에 맞혔어요.")',
        '        break',
      ].join('\n'),
    },
  ];

  B.registerLanguage({
    id: 'python',
    label: 'Python',
    fileExt: '.py',
    lexer: {
      lineComment: '#',
      blockComment: null,
      tripleQuotes: true,
      stringPrefixes: true,
      preprocessor: false,
      continuationBrackets: '([{',
    },
    truthWord: '참(True)',
    commentNote: '📝 <b>메모</b>: # 뒤의 글은 사람을 위한 메모예요. 컴퓨터는 이 부분을 읽지 않고 넘어가요.',
    // 문자열 안 "값이 들어갈 빈칸" 찾기
    placeholderRe: /\{[^{}]*\}|%[-+ 0#]*\d*(?:\.\d+)?[sdifxXc]/g,
    placeholderInfo: { '%d': '정수', '%i': '정수', '%f': '소수', '%s': '글자', '%c': '글자 하나', '%x': '16진수' },
    nameRule: '한글, 영어, 숫자, _ (숫자로 시작은 안 돼요)',
    dict: { keywords: KEYWORDS, values: VALUES, builtins: BUILTINS, methods: METHODS, modules: MODULES, modfuncs: MODFUNCS, kwargs: KWARGS, conventions: CONVENTIONS, ops: OPS },
    typoWords: [...Object.keys(KEYWORDS), ...Object.keys(BUILTINS), ...Object.keys(MODULES), ...Object.keys(EXCEPTIONS), 'True', 'False', 'None'],
    // 이 코드가 Python처럼 보이는 신호 (언어 잘못 골랐을 때 알려주기용)
    detect: [
      { re: /^[ \t]*def[ \t]+\w+[ \t]*\(.*\)[ \t]*:/gm, w: 5, max: 2 },
      { re: /^[ \t]*(?:import[ \t]+\w+|from[ \t]+[\w.]+[ \t]+import)\b/gm, w: 4, max: 2 },
      { re: /^[ \t]*(?:if|elif|else|for|while|try|except|finally|class|with)\b[^{};\n]*:[ \t]*(?:#.*)?$/gm, w: 2, max: 4 },
      { re: /\belif\b/g, w: 3, max: 1 },
      { re: /\bprint[ \t]*\(/g, w: 2, max: 2 },
      { re: /\binput[ \t]*\(/g, w: 2, max: 1 },
      { re: /\bin[ \t]+range[ \t]*\(/g, w: 3, max: 1 },
      { re: /\b(?:True|False|None)\b/g, w: 1, max: 2 },
      { re: /^[ \t]*#(?![ \t]*(?:include|define|ifn?def|endif|pragma|if|else|undef)\b)/gm, w: 1, max: 2 },
    ],
    // 괄호가 열린 채로 줄이 끝났을 때, 다음 줄이 '새 문장'으로 보이는지
    startsStatement(tok, after) {
      if (tok.type !== 'ident') return false;
      if (STATEMENT_WORDS.includes(tok.text)) return true;
      return !!after && after.type === 'op' && ['=', '+=', '-=', '*=', '/=', '//=', '%=', '**='].includes(after.text);
    },
    classify,
    explain,
    check,
    info,
    validateName,
    examples,
  });
})(typeof window !== 'undefined' ? window : globalThis);

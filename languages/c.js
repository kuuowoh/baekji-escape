/* ==========================================================
 * 백지탈출 — languages/c.js
 * C 언어 전용 데이터와 규칙
 *   1. 사전: 문법 단어 / 전처리 지시어 / 헤더(공구함) / 표준 도구 / 기호
 *   2. classify : 단어마다 색(종류) 정하기 (변수 선언, 함수 정의, 구조체 찾기)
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
    int: { desc: '정수(소수점 없는 숫자)를 담는 상자 종류예요. 함수 앞에 붙으면 "정수를 돌려준다"는 뜻이에요.', analogy: '🔢 정수 전용 상자.' },
    char: { desc: '글자 하나를 담는 상자 종류예요. 글자 여러 개(문자열)는 char 배열에 담아요.', analogy: '🔤 글자 한 칸 상자.' },
    float: { desc: '소수(실수)를 담는 상자 종류예요.', analogy: '💧 소수 전용 상자.' },
    double: { desc: 'float보다 더 정밀한 소수를 담는 상자 종류예요.', analogy: '💧💧 더 큰 소수 상자.' },
    void: { desc: '"없음"이라는 뜻이에요. 함수 앞에 붙으면 돌려주는 값이 없다는 뜻이에요.', analogy: '📭 빈손.' },
    long: { desc: 'int보다 큰 정수를 담을 수 있는 상자 종류예요.', analogy: '🔢 큰 정수 상자.' },
    short: { desc: 'int보다 작은 정수를 담는 상자 종류예요.', analogy: '🔢 작은 정수 상자.' },
    unsigned: { desc: '음수 없이 0 이상만 담는다는 표시예요.', analogy: '➕ 플러스 전용.' },
    signed: { desc: '음수도 담을 수 있다는 표시예요. (기본값)', analogy: '±' },
    const: { desc: '값을 한 번 넣으면 바꿀 수 없게 막아요.', analogy: '🔒 잠긴 상자.' },
    struct: { desc: '여러 상자를 하나로 묶은 세트(구조체)를 만들어요.', analogy: '🧱 칸막이 도시락통.' },
    typedef: { desc: '긴 종류 이름에 짧은 새 이름을 붙여요.', analogy: '🏷️ 별명 붙이기.' },
    enum: { desc: '이름 붙은 번호 목록을 만들어요. (RED=0, GREEN=1 …)', analogy: '📋 번호 붙은 메뉴판.' },
    union: { desc: '여러 종류가 한 공간을 나눠 쓰는 상자예요.', analogy: '🔀 공유 사물함.' },
    static: { desc: '값이 함수가 끝나도 사라지지 않고 남아 있게 해요.', analogy: '📌 붙박이 상자.' },
    extern: { desc: '다른 파일에 있는 상자를 쓰겠다고 알려요.', analogy: '📞 다른 집 상자 빌리기.' },
    sizeof: { desc: '상자 종류나 값이 메모리를 몇 바이트 차지하는지 알려줘요.', analogy: '📏 상자 크기 재기.' },
    return: { desc: '함수의 결과를 돌려주고 함수를 끝내요. main에서 return 0은 "문제없이 끝났어요" 보고예요.', analogy: '🛵 심부름 다녀와서 결과 건네주기.' },
    if: { desc: '"만약 ~라면"이에요. 괄호 안 조건이 맞을 때만 실행해요.', analogy: '🪧 갈림길 표지판.' },
    else: { desc: '"그게 아니면"이에요. 위 조건이 틀렸을 때 실행해요.', analogy: '🪧 다른 쪽 길.' },
    for: { desc: '(시작; 조건; 변화) 순서로 정해서 반복해요.', analogy: '👥 줄 선 사람을 한 명씩 처리하기.' },
    while: { desc: '괄호 안 조건이 맞는 동안 계속 반복해요.', analogy: '🔁 배고픈 동안 계속 먹기.' },
    do: { desc: '일단 한 번 실행하고, 그다음부터 while 조건을 확인해요.', analogy: '🔁 일단 한 입 먹고 생각하기.' },
    switch: { desc: '값에 따라 맞는 case로 바로 점프해요.', analogy: '🎛️ 번호 누르면 그 층으로 가는 엘리베이터.' },
    case: { desc: 'switch에서 "값이 이것일 때" 시작하는 자리예요.', analogy: '🏷️ 엘리베이터 층 버튼.' },
    default: { desc: 'switch에서 어떤 case에도 안 맞을 때 오는 자리예요.', analogy: '🏷️ 나머지 전부.' },
    break: { desc: '반복이나 switch에서 바로 빠져나가요.', analogy: '🚪 반복 탈출 비상구.' },
    continue: { desc: '이번 차례 남은 줄은 건너뛰고 다음 차례로 넘어가요.', analogy: '⏭️ 이번 판만 건너뛰기.' },
    goto: { desc: '정해둔 이름표 위치로 바로 뛰어가요. (헷갈려서 잘 안 써요)', analogy: '🌀 순간이동.' },
    auto: { desc: '보통 생략하는 옛날 표시예요.', analogy: '🗃️' },
    register: { desc: '빠른 곳에 두라고 부탁하는 옛날 표시예요.', analogy: '⚡' },
    volatile: { desc: '값이 언제든 바뀔 수 있다고 알려요.', analogy: '⚡' },
    inline: { desc: '함수를 부르는 대신 그 자리에 내용을 펼쳐 넣으라는 부탁이에요.', analogy: '📋' },
  };
  const TYPE_WORDS = new Set(['int', 'char', 'float', 'double', 'void', 'long', 'short', 'unsigned', 'signed', 'const', 'static', 'extern', 'volatile', 'register', 'auto', 'inline', 'struct', 'union', 'enum', 'typedef']);

  const DIRECTIVES = {
    '#include': { desc: '공구함(헤더 파일)을 가져와요. 컴파일 전에 그 파일 내용을 여기에 붙여 넣어요.', analogy: '🧰 요리 시작 전에 공구함 꺼내오기.' },
    '#define': { desc: '이름을 정해 두면, 컴파일 전에 그 이름을 정한 값으로 모두 바꿔 넣어요.', analogy: '🏷️ "앞으로 PI라고 하면 3.14예요" 약속.' },
    '#undef': { desc: '#define으로 정한 이름을 없애요.', analogy: '🏷️ 약속 취소.' },
    '#ifdef': { desc: '그 이름이 정해져 있으면 아래 줄을 포함해요.', analogy: '🚦' },
    '#ifndef': { desc: '그 이름이 정해져 있지 않으면 아래 줄을 포함해요.', analogy: '🚦' },
    '#if': { desc: '조건이 맞으면 아래 줄을 포함해요. (컴파일 전에 판단)', analogy: '🚦' },
    '#elif': { desc: '전처리용 "아니고 만약"이에요.', analogy: '🚦' },
    '#else': { desc: '전처리용 "그게 아니면"이에요.', analogy: '🚦' },
    '#endif': { desc: '#if / #ifdef 구간의 끝이에요.', analogy: '🚦' },
    '#pragma': { desc: '컴파일러에게 주는 특별 지시예요.', analogy: '📣' },
  };

  // 🟪 공구함(헤더)
  const HEADERS = {
    'stdio.h': { short: '화면 출력·키보드 입력 도구', desc: '"화면에 글자 쓰기, 키보드로 입력받기" 도구가 든 공구함이에요. (standard input/output)', analogy: '🧰 printf, scanf가 들어 있는 기본 공구함.' },
    'stdlib.h': { short: '여러 기본 도구', desc: '메모리 빌리기(malloc), 무작위 숫자(rand), 프로그램 끝내기(exit) 같은 기본 도구 공구함이에요.', analogy: '🧰 만능 공구함.' },
    'string.h': { short: '문자열 도구', desc: '글자 길이 재기, 복사하기, 비교하기 같은 문자열 도구 공구함이에요.', analogy: '🧵 글자 다루는 공구함.' },
    'math.h': { short: '수학 계산 도구', desc: '제곱근(sqrt), 거듭제곱(pow) 같은 수학 도구 공구함이에요.', analogy: '📐 계산기 공구함.' },
    'time.h': { short: '시간 도구', desc: '현재 시간을 알려주는 도구 공구함이에요.', analogy: '⏱️ 시계 공구함.' },
    'ctype.h': { short: '글자 종류 도구', desc: '숫자인지, 알파벳인지 판별하고 대소문자를 바꾸는 공구함이에요.', analogy: '🔍 글자 감별 공구함.' },
    'stdbool.h': { short: '참/거짓 도구', desc: 'bool, true, false를 쓸 수 있게 해주는 공구함이에요.', analogy: '⭕❌ 공구함.' },
    'limits.h': { short: '숫자 한계값', desc: 'INT_MAX처럼 상자에 담을 수 있는 최대·최소값이 든 공구함이에요.', analogy: '📏 한계 측정표.' },
    'windows.h': { short: '윈도우 전용 도구', desc: '윈도우 운영체제 기능을 쓰는 공구함이에요.', analogy: '🪟 윈도우 공구함.' },
    'conio.h': { short: '콘솔 도구(윈도우)', desc: '키 입력을 바로 받는 등 콘솔 화면을 다루는 공구함이에요.', analogy: '⌨️' },
  };

  // 🟪 미리 만들어진 도구 (header: 들어 있는 공구함, type: 상자 종류로도 쓰임)
  const TOOLS = {
    printf: { header: 'stdio.h', desc: '화면에 글자를 보여줘요. %d 같은 빈칸에 값을 채워 넣을 수 있어요.', analogy: '📢 화면에 글자를 보여주는 확성기예요.' },
    scanf: { header: 'stdio.h', desc: '키보드로 입력한 값을 받아서 상자에 넣어요. 상자 이름 앞에 &(주소)를 붙여요.', analogy: '🪟 질문하고 대답을 기다리는 창구예요.' },
    scanf_s: { header: 'stdio.h', desc: '비주얼 스튜디오용 안전한 scanf예요.', analogy: '🪟 안전장치 달린 질문 창구.' },
    puts: { header: 'stdio.h', desc: '글자를 화면에 보여주고 줄을 바꿔요.', analogy: '📢 한 줄 확성기.' },
    gets: { header: 'stdio.h', desc: '한 줄을 입력받아요. (위험해서 지금은 안 써요)', analogy: '⚠️ 낡은 창구.' },
    fgets: { header: 'stdio.h', desc: '한 줄을 정해진 길이만큼 안전하게 입력받아요.', analogy: '🪟 길이 제한 있는 창구.' },
    getchar: { header: 'stdio.h', desc: '키보드에서 글자 하나를 받아요.', analogy: '🪟 한 글자 창구.' },
    putchar: { header: 'stdio.h', desc: '화면에 글자 하나를 보여줘요.', analogy: '📢 한 글자 확성기.' },
    fopen: { header: 'stdio.h', desc: '파일을 열어요.', analogy: '📂 서랍 열기.' },
    fclose: { header: 'stdio.h', desc: '파일을 닫아요.', analogy: '📁 서랍 닫기.' },
    fprintf: { header: 'stdio.h', desc: '파일에 글자를 써요.', analogy: '✏️ 파일에 쓰는 확성기.' },
    fscanf: { header: 'stdio.h', desc: '파일에서 값을 읽어요.', analogy: '📖 파일 창구.' },
    sprintf: { header: 'stdio.h', desc: '화면 대신 문자열 상자에 글자를 써요.', analogy: '📝 메모지에 쓰는 확성기.' },
    strlen: { header: 'string.h', desc: '문자열의 길이(글자 수)를 세어요.', analogy: '📏 글자 줄자.' },
    strcpy: { header: 'string.h', desc: '문자열을 다른 상자 줄로 복사해요.', analogy: '📠 글자 복사기.' },
    strncpy: { header: 'string.h', desc: '정한 길이만큼 문자열을 복사해요.', analogy: '📠 길이 제한 복사기.' },
    strcmp: { header: 'string.h', desc: '두 문자열이 같은지 비교해요. 같으면 0이에요.', analogy: '⚖️ 글자 저울.' },
    strcat: { header: 'string.h', desc: '문자열 뒤에 다른 문자열을 이어 붙여요.', analogy: '🧵 글자 잇기.' },
    memset: { header: 'string.h', desc: '메모리를 같은 값으로 한꺼번에 채워요.', analogy: '🖌️ 한 번에 칠하기.' },
    malloc: { header: 'stdlib.h', desc: '필요한 만큼 메모리(상자 공간)를 빌려요.', analogy: '🏠 창고 빌리기.' },
    calloc: { header: 'stdlib.h', desc: '메모리를 빌리고 0으로 깨끗이 채워요.', analogy: '🏠 청소된 창고 빌리기.' },
    realloc: { header: 'stdlib.h', desc: '빌린 메모리 크기를 바꿔요.', analogy: '🏠 창고 넓히기.' },
    free: { header: 'stdlib.h', desc: '빌린 메모리를 돌려줘요.', analogy: '🏠 창고 반납.' },
    rand: { header: 'stdlib.h', desc: '무작위 숫자를 하나 뽑아요.', analogy: '🎲 주사위.' },
    srand: { header: 'stdlib.h', desc: '무작위 뽑기의 시작점(씨앗)을 정해요. 보통 srand(time(NULL))로 써요.', analogy: '🌱 주사위 섞기.' },
    exit: { header: 'stdlib.h', desc: '프로그램을 바로 끝내요.', analogy: '🛑 정지 버튼.' },
    system: { header: 'stdlib.h', desc: '운영체제 명령을 실행해요. (예: system("pause"))', analogy: '🖥️ 컴퓨터에 직접 명령.' },
    atoi: { header: 'stdlib.h', desc: '글자로 된 숫자를 정수로 바꿔요. "12" → 12', analogy: '🔢 변환기.' },
    abs: { header: 'stdlib.h', desc: '정수의 절댓값(부호 뗀 크기)을 구해요.', analogy: '📐 0에서 거리.' },
    sqrt: { header: 'math.h', desc: '제곱근을 구해요.', analogy: '📐 루트 계산기.' },
    pow: { header: 'math.h', desc: '거듭제곱을 계산해요. pow(2, 3) → 8', analogy: '🚀 여러 번 곱하기.' },
    fabs: { header: 'math.h', desc: '소수의 절댓값을 구해요.', analogy: '📐' },
    floor: { header: 'math.h', desc: '내림해요.', analogy: '⬇️' },
    ceil: { header: 'math.h', desc: '올림해요.', analogy: '⬆️' },
    time: { header: 'time.h', desc: '현재 시간을 초 단위로 알려줘요.', analogy: '⏱️ 시계 보기.' },
    toupper: { header: 'ctype.h', desc: '글자를 대문자로 바꿔요.', analogy: '🔠' },
    tolower: { header: 'ctype.h', desc: '글자를 소문자로 바꿔요.', analogy: '🔡' },
    isdigit: { header: 'ctype.h', desc: '숫자 글자인지 확인해요.', analogy: '🔍' },
    isalpha: { header: 'ctype.h', desc: '알파벳 글자인지 확인해요.', analogy: '🔍' },
    NULL: { header: 'stdio.h', desc: '"아무것도 가리키지 않는 주소"예요. 빈 주소 표시예요.', analogy: '📭 주소 없음.' },
    EOF: { header: 'stdio.h', desc: '"입력(파일)이 끝났다"는 표시 값이에요.', analogy: '🔚 끝 표시.' },
    RAND_MAX: { header: 'stdlib.h', desc: 'rand()가 뽑을 수 있는 가장 큰 숫자예요.', analogy: '🎲 주사위 최대 눈.' },
    INT_MAX: { header: 'limits.h', desc: 'int 상자에 담을 수 있는 가장 큰 수예요.', analogy: '📏 최대치.' },
    INT_MIN: { header: 'limits.h', desc: 'int 상자에 담을 수 있는 가장 작은 수예요.', analogy: '📏 최소치.' },
    FILE: { header: 'stdio.h', type: true, desc: '파일 정보를 담는 상자 종류예요.', analogy: '📂 파일 손잡이.' },
    size_t: { header: 'stdio.h', type: true, desc: '크기(개수)를 담는 0 이상 정수 종류예요.', analogy: '📏 크기 전용 상자.' },
    bool: { header: 'stdbool.h', type: true, desc: '참(true)/거짓(false)을 담는 상자 종류예요.', analogy: '⭕❌ O/X 상자.' },
  };

  const VALUES = {
    true: { desc: '참(맞음)을 뜻하는 값이에요. (stdbool.h 필요)', analogy: '⭕' },
    false: { desc: '거짓(틀림)을 뜻하는 값이에요. (stdbool.h 필요)', analogy: '❌' },
  };

  const MAIN_INFO = {
    badge: '약속된 이름 · 바꾸면 안 돼요',
    desc: '프로그램이 시작하는 곳이에요. 컴퓨터는 실행하면 main을 제일 먼저 찾아요. 이름이 약속으로 정해져 있어서 바꾸면 안 돼요!',
    analogy: '▶️ 프로그램 시작 버튼.',
  };

  const OPS = {
    '=': { desc: '"넣기(대입)"예요. 오른쪽 값을 왼쪽 상자에 넣어요. 수학의 "같다"가 아니에요!', analogy: '📦 상자에 넣기.' },
    '==': { desc: '양쪽이 같은지 비교해요. 같으면 1(참), 다르면 0(거짓).', analogy: '⚖️ 저울로 비교하기.' },
    '!=': { desc: '양쪽이 다른지 비교해요.', analogy: '⚖️ 다르면 참.' },
    '<': { desc: '왼쪽이 더 작은지 비교해요.', analogy: '⚖️' },
    '>': { desc: '왼쪽이 더 큰지 비교해요.', analogy: '⚖️' },
    '<=': { desc: '왼쪽이 작거나 같은지 비교해요. (이하)', analogy: '⚖️' },
    '>=': { desc: '왼쪽이 크거나 같은지 비교해요. (이상)', analogy: '⚖️' },
    '&&': { desc: '"그리고"예요. 양쪽 조건이 모두 맞아야 참이에요.', analogy: '🔗 둘 다.' },
    '||': { desc: '"또는"이에요. 하나만 맞아도 참이에요.', analogy: '🔀 하나라도.' },
    '!': { desc: '"아니다"예요. 참과 거짓을 뒤집어요.', analogy: '🔄' },
    '&': { desc: '이름 앞에 붙으면 "그 상자의 주소"라는 뜻이에요. scanf에서 "여기로 배달해 주세요"라고 주소를 알려줄 때 써요.', analogy: '📮 택배 받을 주소.' },
    '++': { desc: '상자 값을 1 늘려요. i++ 은 i = i + 1 과 같아요.', analogy: '➕ 하나 세기.' },
    '--': { desc: '상자 값을 1 줄여요.', analogy: '➖ 하나 빼기.' },
    '+=': { desc: '원래 값에 더해서 다시 넣어요.', analogy: '➕ 저금통에 더 넣기.' },
    '-=': { desc: '원래 값에서 빼서 다시 넣어요.', analogy: '➖' },
    '*=': { desc: '원래 값에 곱해서 다시 넣어요.', analogy: '✖️' },
    '/=': { desc: '원래 값을 나눠서 다시 넣어요.', analogy: '➗' },
    '/': { desc: '나누기예요. 정수끼리 나누면 소수점 아래는 버려요. 7 / 2 → 3', analogy: '➗' },
    '%': { desc: '나눈 나머지예요. 7 % 2 → 1 (짝수·홀수 판별에 자주 써요)', analogy: '🍰 나누고 남은 조각.' },
    '*': { desc: '곱하기예요. 선언에서 이름 앞에 붙으면 "주소를 담는 상자(포인터)"라는 표시예요.', analogy: '✖️ / 📍' },
    '->': { desc: '주소(포인터)로 가리킨 세트(구조체)의 칸을 꺼내요.', analogy: '👉 가리킨 도시락통의 칸.' },
    '.': { desc: '세트(구조체) 안의 칸을 꺼내요. p.x 는 "p의 x 칸"이에요.', analogy: '🍱 도시락통의 칸.' },
    ';': { desc: '문장이 끝났다는 표시예요. C는 문장마다 끝에 ; 를 꼭 찍어야 해요.', analogy: '🔚 마침표.' },
    '{': { desc: '묶음(블록)의 시작이에요. { } 안의 줄들이 한 덩어리예요.', analogy: '📂 폴더 열기.' },
    '}': { desc: '묶음(블록)의 끝이에요.', analogy: '📁 폴더 닫기.' },
  };

  const TYPE_KO = { int: '정수', char: '글자 하나', float: '소수', double: '소수(더 정밀)', long: '큰 정수', short: '작은 정수', bool: '참/거짓', FILE: '파일 정보', size_t: '크기(0 이상 정수)' };
  const PH_RE = /%[-+ 0#]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|z|j|t)?[diouxXeEfFgGcspn%]/g;

  /* ====================== 2. 색 분류 ====================== */

  function classify(X) {
    const S = X.sig;
    const n = S.length;
    const isW = X.isWord;
    const isO = X.isOp;
    const set = (t, cat, role, extra) => { t.cat = cat; if (role) t.role = role; if (extra) Object.assign(t, extra); };
    const typedefs = new Set();
    const userFuncs = new Set();
    const includes = new Set();
    X.c = { typedefs, userFuncs, includes };

    const isTypeLike = (t) => t && t.type === 'ident' && (TYPE_WORDS.has(t.text) || (TOOLS[t.text] && TOOLS[t.text].type) || typedefs.has(t.text));
    const isTypeStart = (k) => {
      const t = S[k];
      if (!t || t.type !== 'ident') return false;
      if (TYPE_WORDS.has(t.text) || (TOOLS[t.text] && TOOLS[t.text].type)) return true;
      if (typedefs.has(t.text)) { const nx = S[k + 1]; return !!nx && (nx.type === 'ident' || isO(nx, '*')); }
      return false;
    };

    const braceStack = [];
    const topKind = () => (braceStack.length ? braceStack[braceStack.length - 1].kind : 'file');
    let stmtStart = true;
    let pendingFunc = null;
    let nextBraceKind = null;
    let typedefPending = false;
    let nextBraceTypedef = false;
    // 줄 맨 앞인데 앞 줄이 ; 없이 끝났어도 '새 선언'으로 읽기 (세미콜론 빠뜨린 경우 대비)
    const CONT = ['+', '-', '*', '/', '%', '=', '==', '!=', '<', '>', '<=', '>=', '&&', '||', '(', '[', ',', '?', ':', '&', '|', '.', '->', '+=', '-=', '*=', '/=', '\\'];
    const freshLineDecl = (j) => j > 0 && S[j].line !== S[j - 1].line && !(S[j - 1].type === 'op' && CONT.includes(S[j - 1].text)) && isTypeStart(j);

    function markParams(open) {
      const inner = S.slice(open.k + 1, open.match.k);
      if (!inner.length) return;
      X.splitTop(inner, ',').forEach((seg) => {
        if (!seg.length || (seg.length === 1 && seg[0].text === 'void')) return;
        let nameTok = null;
        for (let i = seg.length - 1; i >= 0; i--) {
          const s = seg[i];
          if (s.type === 'ident' && !isTypeLike(s) && !isW(seg[i - 1], 'struct', 'union', 'enum')) { nameTok = s; break; }
        }
        if (nameTok && seg.some((s) => s !== nameTok && s.type === 'ident')) {
          nameTok.def = true;
          nameTok.role = 'param';
          if (seg.some((s) => isO(s, '*'))) nameTok.ptr = true;
          if (seg.some((s) => isO(s, '['))) nameTok.arr = true;
        }
      });
    }

    function parseDecl(k) {
      let j = k;
      let sawType = false;
      let isTypedef = false;
      while (j < n) {
        const t = S[j];
        if (t.type !== 'ident') break;
        if (t.text === 'typedef') { isTypedef = true; typedefPending = true; j++; continue; }
        if (t.text === 'struct' || t.text === 'union' || t.text === 'enum') {
          sawType = true;
          j++;
          let tagTok = null;
          if (S[j] && S[j].type === 'ident' && !KEYWORDS[S[j].text]) {
            tagTok = S[j];
            tagTok.role = 'struct';
            tagTok.structKind = t.text;
            j++;
          }
          if (isO(S[j], '{')) {
            if (tagTok) tagTok.def = true;
            nextBraceKind = t.text === 'enum' ? 'enum' : 'struct';
            nextBraceTypedef = isTypedef;
            return j;
          }
          continue;
        }
        if (TYPE_WORDS.has(t.text) || (TOOLS[t.text] && TOOLS[t.text].type)) { sawType = true; j++; continue; }
        if (!sawType && typedefs.has(t.text)) { sawType = true; t.role = 'type'; j++; continue; }
        break;
      }
      if (!sawType) return k + 1;
      const role = isTypedef ? 'type' : topKind() === 'struct' ? 'field' : 'var';
      while (j < n) {
        let ptr = false;
        while (isO(S[j], '*')) { ptr = true; j++; }
        const nm = S[j];
        if (!nm || nm.type !== 'ident' || KEYWORDS[nm.text]) return j;
        j++;
        if (isO(S[j], '(') && S[j].match && !isTypedef) {
          nm.def = true;
          nm.role = 'func';
          userFuncs.add(nm.text);
          markParams(S[j]);
          j = S[j].match.k + 1;
          if (isO(S[j], '{')) pendingFunc = nm.text;
          else if (isO(S[j], ';')) nm.proto = true;
          return j;
        }
        nm.def = true;
        nm.role = role;
        if (ptr) nm.ptr = true;
        if (isTypedef) typedefs.add(nm.text);
        while (isO(S[j], '[') && S[j].match) {
          nm.arr = true;
          nm.arrSize = S.slice(S[j].k + 1, S[j].match.k);
          j = S[j].match.k + 1;
        }
        if (isO(S[j], '=')) {
          nm.init = true;
          j++;
          while (j < n && !isO(S[j], ',', ';')) {
            if (freshLineDecl(j)) return j;
            if (isO(S[j], '(', '[', '{') && S[j].match) j = S[j].match.k + 1;
            else if (isO(S[j], ')', '}', ']')) break;
            else j++;
          }
        }
        if (isO(S[j], ',')) { j++; continue; }
        return j;
      }
      return j;
    }

    // ---- 1) 구조 읽기: 선언, 함수, 블록 ----
    let k = 0;
    while (k < n) {
      const t = S[k];
      if (t.type === 'directive') {
        set(t, 'syntax');
        const nx = S[k + 1];
        if (t.word === '#include' && nx && nx.line === t.line) {
          if (nx.type === 'header') includes.add(nx.text.slice(1, -1).trim());
          else if (nx.type === 'string') { nx.role = 'userheader'; includes.add(nx.text.slice(1, -1)); }
        }
        if (t.word === '#define' && nx && nx.line === t.line && nx.type === 'ident') { nx.def = true; nx.role = 'macro'; }
        const st = t.stmt;
        k = st.toks[st.toks.length - 1].k + 1;
        stmtStart = true;
        continue;
      }
      if (!stmtStart && freshLineDecl(k)) stmtStart = true;
      if (stmtStart && isTypeStart(k)) {
        const nk = parseDecl(k);
        stmtStart = false;
        k = Math.max(nk, k + 1);
        continue;
      }
      stmtStart = false;
      if (t.type === 'op') {
        if (t.text === '(' && isW(S[k - 1], 'for')) stmtStart = true;
        else if (t.text === '{') {
          let kind = 'block';
          if (pendingFunc) kind = 'func';
          else if (nextBraceKind) kind = nextBraceKind;
          else if (isO(S[k - 1], '=') || topKind() === 'init') kind = 'init';
          braceStack.push({ kind, typedef: nextBraceKind ? nextBraceTypedef : false });
          t.braceKind = kind;
          pendingFunc = null;
          nextBraceKind = null;
          nextBraceTypedef = false;
          typedefPending = false;
          stmtStart = kind !== 'init' && kind !== 'enum';
        } else if (t.text === '}') {
          const b = braceStack.pop();
          t.braceKind = b ? b.kind : 'block';
          stmtStart = !(b && b.kind === 'init');
          if (b && (b.kind === 'struct' || b.kind === 'enum') && b.typedef) {
            const nm = S[k + 1];
            if (nm && nm.type === 'ident') { nm.def = true; nm.role = 'type'; typedefs.add(nm.text); }
          }
        } else if (t.text === ';') {
          stmtStart = true;
          typedefPending = false;
          pendingFunc = null;
        } else if (t.text === ':' && t.stmt && isW(t.stmt.toks.find((x) => !isO(x, '}')), 'case', 'default')) {
          stmtStart = true;
        } else if (t.text === ')' && t.match && isW(S[t.match.k - 1], 'if', 'while', 'for', 'switch')) {
          stmtStart = true;
        }
      } else if (t.type === 'ident') {
        if (isW(t, 'else', 'do')) stmtStart = true;
        if (topKind() === 'enum' && isO(S[k - 1], '{', ',')) { t.def = true; t.role = 'const'; }
      }
      k++;
    }

    // ---- 2) 각 단어가 어느 함수 안에 있는지 (return 0 이 main 안인지 알려고) ----
    let depth = 0;
    let curFn = null;
    let fnDepth = -1;
    let pend = null;
    for (const t of S) {
      if (t.def && t.role === 'func' && !t.proto) pend = t.text;
      if (isO(t, ';') && depth === 0) pend = null;
      if (isO(t, '{')) {
        depth++;
        if (pend && curFn === null) { curFn = pend; fnDepth = depth; }
        pend = null;
      }
      t.fn = curFn;
      if (isO(t, '}')) {
        if (curFn && depth === fnDepth) curFn = null;
        depth = Math.max(0, depth - 1);
      }
    }

    // ---- 3) 색 정하기 ----
    for (const t of S) {
      if (t.cat) continue;
      if (t.type === 'header') { set(t, 'tool', 'header'); continue; }
      if (t.type === 'string' || t.type === 'number') { set(t, 'value'); continue; }
      if (t.type === 'op') { if (OPS[t.text]) set(t, 'op'); continue; }
      if (t.type !== 'ident') continue;
      const w = t.text;
      if (VALUES[w]) { set(t, 'value', 'const'); continue; }
      if (KEYWORDS[w]) { set(t, 'syntax'); continue; }
      if (w === 'main') { set(t, 'tool', 'main'); continue; }
      const p = X.prev(t);
      if (isO(p, '.', '->')) { set(t, 'name', 'field'); continue; }
      if (t.def) {
        if (TOOLS[w]) { set(t, 'tool', 'std'); t.shadow = true; } else set(t, 'name');
        continue;
      }
      if (TOOLS[w]) { set(t, 'tool', 'std'); continue; }
      set(t, 'name');
      if (!t.role && typedefs.has(w)) t.role = 'type';
      if (!t.role && userFuncs.has(w)) t.role = 'func';
    }
  }

  /* ====================== 3. 줄 비유 주석 ====================== */

  /** 문자열에서 조사 고르기용 글자 (\n 같은 기호 빼기) */
  function strJosa(text, pair) {
    const inner = text.replace(/^["']|["']$/g, '').replace(/\\./g, '').replace(/\s+$/, '');
    return josa(inner || text, pair);
  }

  function typeDesc(typeToks, X) {
    const H = X.h;
    const words = typeToks.map((t) => t.text);
    const si = words.findIndex((w) => w === 'struct' || w === 'union');
    if (si >= 0 && typeToks[si + 1]) return `${H.name(typeToks[si + 1].text)} 세트(구조체)`;
    const userType = typeToks.find((t) => t.cat === 'name');
    if (userType) return `${H.name(userType.text)} 모양`;
    const base = words.find((w) => TYPE_KO[w]) || (words.includes('long') ? 'long' : null);
    const prefix = (words.includes('const') ? '바꿀 수 없는 ' : '') + (words.includes('unsigned') ? '0 이상 ' : '');
    const plainText = words.filter((w) => w !== 'const' && w !== 'static').join(' ');
    if (base) return `${prefix}${TYPE_KO[base]}(${H.syn(plainText)})`;
    return `${X.fragOf(typeToks)} 종류`;
  }

  function initPhrase(arr, X) {
    const H = X.h;
    if (!arr.length) return '';
    const last = arr[arr.length - 1];
    if (arr.length === 1 && (arr[0].type === 'number' || arr[0].type === 'string' || arr[0].role === 'const')) return H.val(arr[0].text);
    if (arr.length === 2 && arr[0].text === '-' && arr[1].type === 'number') return H.val('-' + arr[1].text);
    if (X.isOp(last, ')') && last.match && X.prev(last.match) === arr[0] && arr[0].type === 'ident') {
      if (arr[0].cat === 'name') return `${H.name(arr[0].text)} 레시피대로 요리해서 돌려받은 값`;
      return `${X.fragOf(arr)}의 결과`;
    }
    if (X.isOp(arr[0], '{')) return '{ } 안의 값들';
    if (arr.length === 1 && arr[0].cat === 'name') return `${H.name(arr[0].text)} 상자 안의 값`;
    return `${X.fragOf(arr)} 계산 결과`;
  }

  /** 선언에서 이름 하나 뒤에 오는 = 초기값 토큰들 */
  function initOf(body, idx, X) {
    let j = idx + 1;
    while (X.isOp(body[j], '[') && body[j].match) j = body.indexOf(body[j].match) + 1;
    if (!X.isOp(body[j], '=')) return [];
    const base = body[idx].depth;
    const out = [];
    for (j = j + 1; j < body.length; j++) {
      const t = body[j];
      if (t.depth === base && X.isOp(t, ',', ';')) break;
      out.push(t);
    }
    return out;
  }

  function explain(st, X) {
    const H = X.h;
    const isW = X.isWord;
    const isO = X.isOp;
    let t = st.toks;
    let s = 0;
    while (s < t.length && isO(t[s], '}')) s++;
    t = t.slice(s);
    if (!t.length) return null;
    let e = t.length;
    while (e > 0 && isO(t[e - 1], '{')) e--;
    const body = t.slice(0, e);
    if (!body.length) return null;
    const core = isO(body[body.length - 1], ';') ? body.slice(0, -1) : body;
    const f = body[0];

    // 전처리 줄
    if (f.type === 'directive') {
      if (f.word === '#include') {
        const h = body[1];
        if (h && h.type === 'header') {
          const name = h.text.slice(1, -1).trim();
          const info = HEADERS[name];
          return `🧰 <b>공구함 꺼내오기</b>: 요리 시작 전에 ${H.tool(name)} 공구함을 가져와요.${info ? ' ' + info.desc : ''}`;
        }
        if (h && h.type === 'string') return `🧰 <b>내가 만든 공구함 꺼내오기</b>: 직접 만든 ${H.val(h.text)} 파일을 가져와요.`;
        return null;
      }
      if (f.word === '#define' && body[1]) {
        const val = body.slice(2);
        return `🏷️ <b>이름 약속하기</b>: 앞으로 ${X.nj(body[1].text, '이라고/라고')} 쓰면 ${val.length ? X.fragOf(val) : '(빈 값)'}${val.length ? josa(val[val.length - 1].text, '으로/로') : '으로'} 바꿔 넣어요. 바뀌지 않는 값에 이름을 붙일 때 써요.`;
      }
      return DIRECTIVES[f.word] ? `🚦 ${H.syn(f.word)}: ${DIRECTIVES[f.word].desc}` : null;
    }

    // 조건 / 반복
    if (isW(f, 'else')) {
      if (isW(body[1], 'if')) return explainIf(body.slice(1), X, true);
      return '🪧 <b>다른 쪽 길(else)</b>: 위의 조건이 모두 틀렸을 때 이쪽 길로 가요.';
    }
    if (isW(f, 'if')) return explainIf(body, X, false);
    if (isW(f, 'for')) return explainFor(body, X);
    if (isW(f, 'while')) {
      const open = body[1];
      if (!isO(open, '(') || !open.match) return null;
      const cond = X.sig.slice(open.k + 1, open.match.k);
      if (s > 0 || (isO(X.prev(f), '}') && X.prev(f).match && isW(X.prev(X.prev(f).match), 'do'))) {
        return `🔁 <b>다시 할까?</b>: 위 do { } 를 한 번 실행한 뒤, ${X.cond(cond, 'if')} 다시 위로 올라가 반복해요.`;
      }
      if (cond.length === 1 && (cond[0].text === '1' || cond[0].text === 'true')) {
        return '🔁 <b>무한 반복</b>: 조건이 늘 참이라 스스로 끝나지 않아요. 영원히 돌기 때문에, 안쪽에 반복 탈출 비상구(break)가 꼭 있어야 해요.';
      }
      return `🔁 <b>조건이 맞는 동안 계속</b>: ${X.cond(cond, 'while')} { } 안을 계속 반복해요. (배고픈 동안 계속 먹기처럼요!) 조건이 끝내 안 바뀌면 영원히 돌 수 있어요.`;
    }
    if (isW(f, 'do')) return '🔁 <b>일단 한 번 해보기(do)</b>: { } 안을 먼저 한 번 실행하고, 아래 while 조건을 확인해서 반복할지 정해요.';
    if (isW(f, 'switch')) return `🎛️ <b>번호 엘리베이터(switch)</b>: ${X.fragOf(core.slice(1))} 값에 따라 맞는 case로 바로 점프해요.`;
    if (isW(f, 'case')) return `🏷️ <b>층 버튼(case)</b>: 값이 ${X.fragOf(body.slice(1, X.findTop(body, ':') > 0 ? X.findTop(body, ':') : body.length))}일 때 여기부터 실행해요. break를 만나기 전까지 아래로 쭉 실행돼요.`;
    if (isW(f, 'default')) return '🏷️ <b>나머지 전부(default)</b>: 어떤 case에도 맞지 않을 때 여기로 와요.';
    if (isW(f, 'break')) return '🚪 <b>반복 탈출 비상구</b>: 지금 돌고 있는 반복(또는 switch)에서 바로 빠져나가요.';
    if (isW(f, 'continue')) return '⏭️ <b>이번 판만 건너뛰기</b>: 아래 남은 줄은 건너뛰고, 반복의 다음 차례로 넘어가요.';
    if (isW(f, 'return')) return explainReturn(core, X);

    // main / 함수 정의
    const mainTok = body.find((x) => x.text === 'main' && x.def);
    if (mainTok) {
      const ret = body.slice(0, body.indexOf(mainTok)).filter((x) => x.type === 'ident').map((x) => x.text);
      let retNote;
      if (ret.includes('void')) retNote = ' 앞의 void는 "끝날 때 결과를 보고하지 않는다"는 뜻이에요. (요즘은 <b>int main</b>으로 쓰는 게 표준이에요)';
      else if (ret.includes('int')) retNote = ' 앞의 int는 "끝날 때 정수로 결과를 보고한다"는 뜻이에요.';
      else if (!ret.length) retNote = ' 앞에 종류가 없으면 옛날 방식으로 int라고 봐요. (요즘은 <b>int main</b>처럼 꼭 적어요)';
      else retNote = ` 앞의 ${X.fragOf(body.slice(0, body.indexOf(mainTok)))}${josa(ret[ret.length - 1], '은/는')} 끝날 때 보고하는 결과의 종류예요. (보통은 <b>int main</b>으로 써요)`;
      return `▶️ <b>프로그램 시작 버튼</b>: 컴퓨터는 ${H.tool('main')}을 제일 먼저 찾아서 { } 안의 줄을 위에서부터 차례로 실행해요. main은 <b>약속된 이름</b>이라 바꾸면 안 돼요!${retNote}`;
    }
    const fnTok = body.find((x) => x.def && x.role === 'func');
    if (fnTok) return explainFuncDef(body, fnTok, X);

    // typedef / struct 정의
    if (isW(f, 'typedef')) {
      const nm = body.find((x) => x.def && x.role === 'type');
      if (nm) return `🏷️ <b>종류에 짧은 이름 붙이기(typedef)</b>: 앞으로 이 종류를 ${X.nj(nm.text, '이라는/라는')} 짧은 이름으로 불러요.`;
      return '🏷️ <b>종류에 짧은 이름 붙이기(typedef)</b>: 아래 { } 묶음 끝에 붙는 이름으로 이 종류를 부를 수 있어요.';
    }
    if (isW(f, 'struct', 'union') && body[1] && body[1].def && body[1].role === 'struct') {
      return `🧱 <b>세트 설계하기(struct)</b>: 여러 상자를 칸막이 도시락통처럼 하나로 묶은 ${X.nj(body[1].text, '이라는/라는')} 세트를 설계해요. 아래 { } 안이 각 칸이에요.`;
    }
    if (isW(f, 'enum')) return '📋 <b>번호 메뉴판(enum)</b>: 이름 붙은 번호 목록을 만들어요. 앞에서부터 0, 1, 2 … 번호가 붙어요.';

    // 변수 선언
    const decls = [];
    body.forEach((x, idx) => { if (x.def && (x.role === 'var' || x.role === 'field' || x.role === 'type') && x.cat === 'name') decls.push({ tok: x, idx }); });
    if (decls.length) return explainDecl(body, decls, X);

    // 문장 (호출, 대입, ++)
    return explainStatement(core, X);
  }

  function explainIf(body, X, isElseIf) {
    const open = body[1];
    if (!X.isOp(open, '(') || !open.match) return null;
    const cond = X.sig.slice(open.k + 1, open.match.k);
    const after = X.next(open.match);
    const sameLine = after && after.line === open.match.line && !X.isOp(after, '{', ';');
    const tail = sameLine ? ' 같은 줄의 나머지가 그때 할 일이에요.' : ' { } 안의 줄로 가요.';
    if (isElseIf) return `🪧 <b>다음 표지판(else if)</b>: 위 조건이 틀렸다면, 이번엔 ${X.cond(cond, 'if')}${tail}`;
    return `🪧 <b>갈림길 표지판</b>: 만약 ${X.cond(cond, 'if')}${tail}`;
  }

  function stepDesc(step, X) {
    const H = X.h;
    if (step.length === 2 && step[0].type === 'ident' && X.isOp(step[1], '++', '--')) return `${H.name(step[0].text)} 값을 1 ${step[1].text === '++' ? '늘려요' : '줄여요'}`;
    if (step.length === 2 && X.isOp(step[0], '++', '--') && step[1].type === 'ident') return `${H.name(step[1].text)} 값을 1 ${step[0].text === '++' ? '늘려요' : '줄여요'}`;
    if (step.length === 3 && X.isOp(step[1], '+=', '-=')) return `${H.name(step[0].text)} 값을 ${X.fragOf([step[2]])}만큼 ${step[1].text === '+=' ? '늘려요' : '줄여요'}`;
    return '값을 바꿔요';
  }

  function explainFor(body, X) {
    const open = body[1];
    if (!X.isOp(open, '(') || !open.match) return null;
    const inner = X.sig.slice(open.k + 1, open.match.k);
    const parts = X.splitTop(inner, ';');
    if (parts.length !== 3) return null;
    const [init, cond, step] = parts;
    const H = X.h;
    const bits = [];
    if (init.length) bits.push(`① 처음 한 번: ${X.fragOf(init)}`);
    if (cond.length) bits.push(`② ${X.cond(cond, 'while')} 반복해요`);
    else bits.push('② 조건이 없어서 끝없이 반복해요');
    if (step.length) bits.push(`③ 한 바퀴 끝날 때마다: ${X.fragOf(step)} → ${stepDesc(step, X)}`);
    return `👥 <b>줄 선 사람 한 명씩 처리하기(for)</b>: ${bits.join(' / ')}.`;
  }

  function explainReturn(core, X) {
    const H = X.h;
    const f = core[0];
    const rest = core.slice(1);
    if (f.fn === 'main' && rest.length === 1 && rest[0].text === '0') {
      return '✅ <b>"문제없이 끝났어요" 보고</b>: main에서 return 0은 컴퓨터에게 "프로그램이 잘 끝났어요"라고 알리고 프로그램을 마쳐요.';
    }
    if (!rest.length) return '🛵 <b>심부름 끝</b>: 결과 없이 레시피(함수)를 끝내고, 부른 곳으로 돌아가요.';
    const what = rest.length === 1 && rest[0].cat === 'name' ? `${H.name(rest[0].text)} 상자 안의 값` : `${X.fragOf(rest)} 계산 결과`;
    if (f.fn === 'main') return `🛵 main이 ${X.obj(what)} 컴퓨터에게 보고하고 프로그램을 마쳐요. (0이 아니면 보통 "문제가 있었어요"라는 뜻이에요)`;
    return `🛵 <b>심부름 다녀와서 결과 건네주기</b>: ${X.obj(what)} 레시피를 부른 곳에 건네주고, 이 레시피(함수)는 여기서 끝나요.`;
  }

  function explainFuncDef(body, fnTok, X) {
    const H = X.h;
    const idx = body.indexOf(fnTok);
    const retToks = body.slice(0, idx).filter((x) => !X.isOp(x, '*'));
    const open = X.next(fnTok);
    const params = [];
    if (X.isOp(open, '(') && open.match) {
      const inner = X.sig.slice(open.k + 1, open.match.k);
      if (inner.length) X.splitTop(inner, ',').forEach((seg) => { if (seg.length && !(seg.length === 1 && seg[0].text === 'void')) params.push(seg); });
    }
    const paramText = params.length ? params.map((p) => X.fragOf(p, 24)).join(', ') : '';
    const lastP = params.length ? params[params.length - 1] : null;
    const isVoid = retToks.length === 1 && retToks[0].text === 'void';
    const ret = isVoid ? '결과를 돌려주지 않는(void) 레시피예요.' : `완성되면 ${typeDesc(retToks, X)} 결과를 건네줘요.`;
    if (fnTok.proto) {
      return `📇 <b>레시피 목차(함수 선언)</b>: ${X.nj(fnTok.text, '이라는/라는')} 레시피가 아래 어딘가에 있다고 미리 알려둬요. 실제 요리 순서는 따로 적혀 있어요.`;
    }
    let s = `📇 <b>레시피 카드 만들기</b>: ${X.nj(fnTok.text, '이라는/라는')} 레시피(함수)를 적어둬요. `;
    s += params.length ? `재료(매개변수)는 ${paramText}${josa(lastP[lastP.length - 1].text, '이에요/예요')}. ` : '재료 없이 만드는 레시피예요. ';
    s += ret + ' { } 안이 요리 순서예요. 적어두기만 하고, 이름을 불러야(호출) 실제로 요리해요.';
    return s;
  }

  function explainDecl(body, decls, X) {
    const H = X.h;
    const firstIdx = decls[0].idx;
    const typeToks = body.slice(0, firstIdx).filter((x) => !X.isOp(x, '*'));
    const tdesc = typeDesc(typeToks, X);
    const role = decls[0].tok.role;

    if (role === 'type') return `🏷️ <b>종류에 짧은 이름 붙이기(typedef)</b>: 앞으로 ${tdesc}${josa('종류', '을/를')} ${X.nj(decls[0].tok.text, '이라는/라는')} 짧은 이름으로 불러요.`;
    if (role === 'field') {
      const isChar = typeToks.some((x) => x.text === 'char');
      const parts = decls.map(({ tok }) => {
        if (tok.arr) {
          const size = tok.arrSize && tok.arrSize.length ? X.fragOf(tok.arrSize) : '여러';
          return isChar
            ? `${H.name(tok.text)}(글자 ${size}칸짜리 줄 — 이름·문장 같은 문자열을 담아요)`
            : `${H.name(tok.text)}(${tdesc} ${size}칸짜리 줄)`;
        }
        if (tok.ptr) return `${H.name(tok.text)}(${tdesc} 상자의 주소를 담는 칸)`;
        return `${H.name(tok.text)}(${tdesc}만 담는 칸)`;
      });
      return `🧱 세트(구조체) 안에 칸을 만들어요: ${parts.join(', ')}.`;
    }

    if (decls.length === 1) {
      const { tok, idx } = decls[0];
      const init = initOf(body, idx, X);
      const initText = init.length ? (X.isOp(init[0], '{') ? ' 처음 값으로 { } 안의 값들을 앞 칸부터 차례로 넣어요.' : ` 처음 값으로 ${X.obj(initPhrase(init, X))} 넣어요.`) : '';
      if (tok.arr) {
        const size = tok.arrSize && tok.arrSize.length ? X.fragOf(tok.arrSize) : '(개수는 초기값만큼)';
        const isChar = typeToks.some((x) => x.text === 'char');
        return `📦 <b>상자 줄(배열) 만들기</b>: ${tdesc} 상자 ${size}칸을 한 줄로 붙여 만들고 ${X.nj(tok.text, '이라는/라는')} 이름표를 붙여요.${isChar ? ' 글자를 여러 개 담을 수 있어서 이름·문장 같은 문자열을 넣는 곳이에요.' : ' 칸 번호는 0번부터 시작해요.'}${initText}`;
      }
      if (tok.ptr) {
        return `📍 <b>주소 상자(포인터) 만들기</b>: ${X.nj(tok.text, '은/는')} 다른 ${tdesc} 상자의 <b>주소(위치)</b>를 담는 특별한 상자예요.${initText}`;
      }
      const lead = init.length && X.isOp(init[init.length - 1], ')') && init[0].cat === 'name' ? '🍳' : '📦';
      return `${lead} <b>새 상자 만들기</b>: ${tdesc}만 담는 상자를 만들고 ${X.nj(tok.text, '이라는/라는')} 이름표를 붙여요.${initText || ' 아직 값을 넣지 않았어요. (C에선 이때 상자 안에 알 수 없는 값이 들어 있어서, 쓰기 전에 꼭 값을 넣어야 해요)'}`;
    }

    const names = decls.map((d) => H.name(d.tok.text)).join(', ');
    const inits = decls.map((d) => ({ d, init: initOf(body, d.idx, X) })).filter((x) => x.init.length);
    let s = `📦 <b>새 상자 여러 개 만들기</b>: ${tdesc}만 담는 상자 ${decls.length}개를 만들고 각각 ${names} 이름표를 붙여요.`;
    if (inits.length) s += ` 처음 값: ${inits.map((x) => `${H.name(x.d.tok.text)} ← ${initPhrase(x.init, X)}`).join(', ')}.`;
    else s += ' 아직 값은 넣지 않았어요.';
    return s;
  }

  function explainPrintf(args, X) {
    const H = X.h;
    const fmt = args[0];
    if (!fmt || !fmt.length) return '📢 <b>확성기</b>: 화면에 글자를 보여줘요.';
    if (fmt.length !== 1 || fmt[0].type !== 'string') return `📢 <b>확성기</b>: 화면에 ${X.fj(fmt, '을/를')} 보여줘요.`;
    const text = fmt[0].text;
    const shown = text.length > 40 ? text.slice(0, 38) + '…"' : text;
    let s = `📢 <b>확성기</b>: 화면에 ${H.val(shown)}${strJosa(text, '을/를')} 보여줘요.`;
    const phs = (text.match(PH_RE) || []).filter((p) => p !== '%%');
    if (phs.length) {
      s += ` <b>빈칸 채우기</b>: ${phs.map((p, i) => `${H.val(p)} ← ${args[i + 1] ? X.fragOf(args[i + 1], 24) : '❓'}`).join(', ')}.`;
    }
    if (/\\n/.test(text)) s += /\\n"$/.test(text) && (text.match(/\\n/g) || []).length === 1 ? ' 끝의 \\n은 "줄 바꾸기" 표시예요.' : ' \\n은 "줄 바꾸기" 표시예요.';
    if (/\\t/.test(text)) s += ' \\t는 "탭(여러 칸 띄우기)" 표시예요.';
    return s;
  }

  function explainScanf(args, X) {
    const H = X.h;
    const fmt = args[0];
    const phs = fmt && fmt.length === 1 && fmt[0].type === 'string' ? (fmt[0].text.match(PH_RE) || []).filter((p) => p !== '%%') : [];
    const targets = args.slice(1).filter((a) => a.length);
    const names = targets.map((a) => {
      const core = X.isOp(a[0], '&') ? a.slice(1) : a;
      return core.length === 1 && core[0].cat === 'name' ? H.name(core[0].text) : X.fragOf(core);
    });
    let s = `🪟 <b>질문 창구</b>: 키보드로 값을 입력할 때까지 기다려요. 받은 값을 ${names.join(', ')} 상자에 넣어요${phs.length ? ` (${phs.map((p) => H.val(p)).join(' ')} 빈칸 모양대로)` : ''}.`;
    if (targets.some((a) => X.isOp(a[0], '&'))) {
      s += ` 📮 이름 앞의 ${H.code('&')}는 <b>상자의 주소</b>예요 — 택배 받을 주소를 알려줘야 그 집으로 배달되듯, 상자 주소를 알려줘야 거기에 값을 넣어줄 수 있어요.`;
    }
    return s;
  }

  function explainStatement(core, X) {
    const H = X.h;
    if (!core.length) return null;
    const f = core[0];
    const last = core[core.length - 1];

    // i++ / ++i
    if (core.length === 2 && f.type === 'ident' && X.isOp(core[1], '++', '--')) return `${core[1].text === '++' ? '➕' : '➖'} ${H.name(f.text)} 상자 값을 1 ${core[1].text === '++' ? '늘려요' : '줄여요'}.`;
    if (core.length === 2 && X.isOp(f, '++', '--') && core[1].type === 'ident') return `${f.text === '++' ? '➕' : '➖'} ${H.name(core[1].text)} 상자 값을 1 ${f.text === '++' ? '늘려요' : '줄여요'}.`;

    if (core.length > 2 && X.isOp(last, '++', '--') && core.slice(0, -1).every((x) => x.type === 'ident' || X.isOp(x, '.', '->'))) {
      return `${last.text === '++' ? '➕' : '➖'} ${X.fragOf(core.slice(0, -1))} 값을 1 ${last.text === '++' ? '늘려요' : '줄여요'}.`;
    }

    // 대입
    const eq = X.findTop(core, '=', '+=', '-=', '*=', '/=', '%=');
    if (eq > 0) {
      const lhs = core.slice(0, eq);
      const rhs = core.slice(eq + 1);
      if (!rhs.length) return null;
      const op = core[eq].text;
      const target = lhs.length === 1 && lhs[0].type === 'ident' ? H.name(lhs[0].text) : X.fragOf(lhs);
      if (op === '=') {
        const lastL = lhs[lhs.length - 1];
        if (X.isOp(lastL, ']') && lastL.match && lhs[0].type === 'ident') {
          const idx = X.sig.slice(lastL.match.k + 1, lastL.k);
          return `📦 ${H.name(lhs[0].text)} 줄의 ${X.fragOf(idx)}번 칸 내용을 ${X.to(initPhrase(rhs, X))} 바꿔요.`;
        }
        if (lhs.length >= 3 && X.isOp(lhs[lhs.length - 2], '.', '->')) {
          return `📦 ${X.fragOf(lhs.slice(0, -2))}의 ${H.name(lastL.text)} 칸에 ${X.obj(initPhrase(rhs, X))} 넣어요.`;
        }
        const lead = X.isOp(rhs[rhs.length - 1], ')') && rhs[0].cat === 'name' ? '🍳' : '📦';
        return `${lead} ${target} 상자 안 내용을 ${X.to(initPhrase(rhs, X))} 바꿔요. 원래 있던 값은 사라져요.`;
      }
      const v = X.fragOf(rhs);
      const lt = rhs[rhs.length - 1].text;
      const map = {
        '+=': `원래 값에 ${v}${josa(lt, '을/를')} 더해서`,
        '-=': `원래 값에서 ${v}${josa(lt, '을/를')} 빼서`,
        '*=': `원래 값에 ${v}${josa(lt, '을/를')} 곱해서`,
        '/=': `원래 값을 ${v}${josa(lt, '으로/로')} 나눠서`,
        '%=': `원래 값을 ${v}${josa(lt, '으로/로')} 나눈 나머지를`,
      };
      return `➕ <b>상자 값 고치기</b>: ${target} 상자의 ${map[op]} 다시 넣어요.`;
    }

    // 함수 호출
    if (f.type === 'ident' && X.isOp(core[1], '(') && core[1].match === last) {
      const args = X.args(core[1]);
      if (f.text === 'printf') return explainPrintf(args, X);
      if (f.text === 'scanf' || f.text === 'scanf_s') return explainScanf(args, X);
      if (f.text === 'puts' && args[0]) return `📢 <b>한 줄 확성기</b>: 화면에 ${X.fj(args[0], '을/를')} 보여주고 줄을 바꿔요.`;
      if (f.cat === 'tool' && TOOLS[f.text]) return `🧰 ${H.tool(f.text)} 도구를 써요 — ${TOOLS[f.text].desc}`;
      if (f.cat === 'name') {
        const withArgs = args.length && args[0].length ? ` 재료로 ${args.map((a) => X.fragOf(a, 20)).join(', ')}${josa(args[args.length - 1].slice(-1)[0].text, '을/를')} 넣어요.` : '';
        return `🍳 <b>레시피대로 요리하기</b>: ${X.nj(f.text, '이라는/라는')} 레시피(함수)를 불러서 실행해요.${withArgs}`;
      }
    }
    return null;
  }

  /* ====================== 4. 초보 실수 알림 ====================== */

  function check(X) {
    const H = X.h;
    const isW = X.isWord;
    const isO = X.isOp;
    const CONT_OPS = ['+', '-', '*', '/', '%', '=', '==', '!=', '<', '>', '<=', '>=', '&&', '||', '(', '[', '?', '&', '|', '.', '->', '+=', '-=', '*=', '/=', '%=', '\\', '<<', '>>', '!'];

    X.stmts.forEach((st) => {
      if (st.directive) return;
      const t = st.toks;
      let s = 0;
      while (s < t.length && isO(t[s], '}')) s++;
      const core = t.slice(s);
      if (!core.length) return;
      const f = core[0];
      const last = t[t.length - 1];

      // (1) 세미콜론 빠짐
      const okEnd = isO(last, ';', '{', '}', ',', ':');
      const control = isW(f, 'if', 'for', 'while', 'else', 'do', 'switch', 'case', 'default');
      const funcHeader = core.some((x) => x.def && (x.role === 'func' || x.role === 'main'));
      const contOp = last.type === 'op' && CONT_OPS.includes(last.text);
      const nextTok = X.next(last);
      const nextIsBrace = isO(nextTok, '{');
      const encl = f.encl;
      const inList = encl && encl.text === '{' && (encl.braceKind === 'init' || encl.braceKind === 'enum');
      const broken = t.some((x) => x.bad);
      const typedefOrStruct = isW(f, 'struct', 'typedef', 'enum', 'union') && nextIsBrace;
      if (!okEnd && !control && !funcHeader && !contOp && !nextIsBrace && !inList && !broken && !typedefOrStruct) {
        last.warn = true;
        X.warn(st.lastLine, '이 줄 끝에 세미콜론(;)이 빠진 것 같아요. C는 문장마다 끝에 ; 를 찍어서 "여기서 문장 끝!"이라고 알려줘야 해요.', undefined, 'semicolon');
      }

      // (2) for(...); while(...); if(...);
      if (isW(f, 'for', 'while', 'if') && isO(core[1], '(') && core[1].match) {
        const after = X.next(core[1].match);
        const pv = X.prev(f);
        const doWhile = isW(f, 'while') && (s > 0 || (isO(pv, '}') && pv.match && isW(X.prev(pv.match), 'do')));
        if (isO(after, ';') && !doWhile) {
          X.warn(st.firstLine, `${H.syn(f.text)}( … ) 바로 뒤에 ; 가 붙어 있어요. 이러면 ${f.text === 'if' ? '조건과 상관없이 아래 줄이 실행돼요' : '반복할 내용이 텅 비어버려요'}. 의도한 건지 확인해 보세요.`, undefined, 'ctrl-semicolon', { kw: f.text });
        }
        // (3) 조건 안에 = 하나
        if (!isW(f, 'for')) {
          const open = core[1];
          const bad = X.sig.slice(open.k + 1, open.match.k).find((x) => isO(x, '=') && x.depth === open.depth + 1);
          if (bad) X.warn(st.firstLine, '조건 괄호 안에 <b>=</b>가 하나만 있어요. "상자에 넣기"와 "같은지 비교하기"는 다른 기호예요. 어느 쪽을 쓰려던 건지 확인해 보세요.', undefined, 'assign-in-cond');
        }
      }
    });

    // (4) printf / scanf 빈칸과 값 개수, & 빠짐
    for (const t of X.sig) {
      if (!(t.cat === 'tool' && (t.text === 'printf' || t.text === 'scanf') && isO(X.next(t), '('))) continue;
      const args = X.args(X.next(t));
      const fmt = args[0];
      if (!fmt || fmt.length !== 1 || fmt[0].type !== 'string') continue;
      const phs = (fmt[0].text.match(PH_RE) || []).filter((p) => p !== '%%');
      const vals = args.slice(1).filter((a) => a.length);
      if (phs.length !== vals.length) {
        X.warn(t.line, `${H.tool(t.text)}의 빈칸(${phs.length ? phs.map((p) => H.val(p)).join(' ') : '없음'})은 ${phs.length}개인데, 뒤에 넣은 값은 ${vals.length}개예요. 빈칸 수와 값 수를 맞춰 보세요.`, 'cnt:' + t.i, 'printf-count', { fn: t.text, phs: phs.length, vals: vals.length });
      }
      if (t.text === 'scanf') {
        phs.forEach((p, i) => {
          const a = vals[i];
          if (!a || /[s\[]$/.test(p) || /%\[/.test(p)) return;
          if (isO(a[0], '&')) return;
          if (a.length === 1 && a[0].type === 'ident') {
            const info = X.nameInfo(a[0].text);
            if (info && (info.isArray || info.isPointer)) return;
          }
          X.warn(t.line, `${H.tool('scanf')}로 ${X.fragOf(a)} 상자에 값을 넣으려면 상자의 <b>주소</b>를 알려줘야 해요. 이름 앞에 주소 표시(&)가 빠진 것 같아요.`, 'amp:' + t.i + ':' + i, 'scanf-amp', { arg: X.textOf(a) });
        });
      }
    }

    // (5) 한글 이름, (6) 도구 이름 덮어쓰기, (7) 공구함을 안 가져옴
    const warnedHeader = new Set();
    for (const t of X.sig) {
      if (t.type === 'ident' && t.cat === 'name' && /[^\x00-\x7f]/.test(t.text)) {
        t.warn = true;
        X.warn(t.line, `C에서는 이름에 한글을 쓸 수 없어요. ${H.name(t.text)} 이름을 영어, 숫자, _ 로만 지어 보세요.`, 'ko:' + t.text, 'korean-name', { name: t.text });
      }
      if (t.shadow) {
        t.warn = true;
        X.warn(t.line, `${X.nj(t.text, '은/는')} 이미 있는 도구 이름이에요. 이 이름으로 상자를 만들면 원래 ${H.tool(t.text)} 기능을 못 써요. 다른 이름을 지어보세요.`, 'shadow:' + t.text, 'shadow', { name: t.text });
      }
      if (t.cat === 'tool' && t.role === 'std' && TOOLS[t.text] && TOOLS[t.text].header && !TOOLS[t.text].type) {
        const hd = TOOLS[t.text].header;
        if (!X.c.includes.has(hd)) {
          t.warn = true;
          t.missingInclude = hd;
          if (!warnedHeader.has(hd)) {
            warnedHeader.add(hd);
            X.warn(t.line, `${H.tool(t.text)} 도구를 쓰려면 먼저 ${H.tool(hd)} 공구함을 가져와야(#include) 해요. 맨 위에서 가져왔는지 확인해 보세요.`, undefined, 'missing-include', { header: hd, fn: t.text });
          }
        }
      }
    }
  }

  /* ====================== 5. 단어 카드 설명 ====================== */

  function info(tok) {
    const w = tok.text;
    if (tok.type === 'directive') return DIRECTIVES[tok.word] || { desc: '컴파일 전에 처리되는 전처리 지시어예요.' };
    if (tok.cat === 'syntax') return KEYWORDS[w] || { desc: 'C 문법 단어예요.' };
    if (tok.cat === 'value' && VALUES[w]) return VALUES[w];
    if (tok.cat === 'op') return OPS[w] || null;
    if (tok.cat === 'tool') {
      if (tok.role === 'header') {
        const name = w.slice(1, -1).trim();
        const h = HEADERS[name];
        return h ? { desc: h.desc, analogy: h.analogy } : { desc: `'${name}' 공구함(헤더 파일)이에요.`, analogy: '🧰 공구함.' };
      }
      if (tok.role === 'main') return MAIN_INFO;
      const e = TOOLS[w];
      if (e) return { desc: e.desc + (e.header ? ` (${e.header} 공구함에 들어 있어요)` : ''), analogy: e.analogy, warn: tok.missingInclude ? `이 도구를 쓰려면 먼저 ${tok.missingInclude} 공구함을 가져와야(#include) 해요.` : null };
      return { desc: '미리 만들어진 도구예요.' };
    }
    return null;
  }

  function validateName(n) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n)) {
      if (/^[0-9]/.test(n)) return '이름은 숫자로 시작할 수 없어요. (예: 1st ✗ → first ✓)';
      if (/\s/.test(n)) return '이름에는 띄어쓰기를 넣을 수 없어요. 단어를 이으려면 _ 를 써보세요. (예: my_score)';
      if (/[^\x00-\x7f]/.test(n)) return 'C에서는 이름에 한글을 쓸 수 없어요. 영어, 숫자, _ 만 써주세요.';
      return '이름에는 영어, 숫자, _ 만 쓸 수 있어요. 기호(-, !, ? 등)는 안 돼요.';
    }
    if (n === 'main') return 'main은 프로그램 시작 버튼의 약속된 이름이라 다른 이름으로 쓸 수 없어요.';
    if (KEYWORDS[n] || VALUES[n]) return `${n}${josa(n, '은/는')} C 문법 단어라 이름으로 쓸 수 없어요. 컴퓨터가 문법인지 이름인지 헷갈려요.`;
    if (TOOLS[n]) return `${n}${josa(n, '은/는')} 이미 있는 도구 이름이에요. 이 이름을 쓰면 원래 ${n} 기능을 못 쓰게 돼요.`;
    return null;
  }

  /* ====================== 6. 예제 ====================== */

  const examples = [
    {
      title: '① Hello World',
      code: [
        '#include <stdio.h>',
        '',
        'int main(void)',
        '{',
        '    int year = 2026;',
        "    char grade = 'A';",
        '',
        '    printf("Hello, World!\\n");',
        '    printf("올해는 %d년, 목표 학점은 %c예요.\\n", year, grade);',
        '    return 0;',
        '}',
      ].join('\n'),
    },
    {
      title: '② 두 수 입력받아 더하기',
      code: [
        '#include <stdio.h>',
        '',
        'int main(void)',
        '{',
        '    int first, second;',
        '    int sum;',
        '',
        '    printf("두 수를 입력하세요: ");',
        '    scanf("%d %d", &first, &second);',
        '',
        '    sum = first + second;',
        '    printf("%d + %d = %d\\n", first, second, sum);',
        '    return 0;',
        '}',
      ].join('\n'),
    },
    {
      title: '③ 구구단',
      code: [
        '#include <stdio.h>',
        '',
        'int main(void)',
        '{',
        '    int dan;',
        '',
        '    printf("몇 단을 볼까요? ");',
        '    scanf("%d", &dan);',
        '',
        '    for (int i = 1; i <= 9; i++) {',
        '        printf("%d x %d = %d\\n", dan, i, dan * i);',
        '    }',
        '    return 0;',
        '}',
      ].join('\n'),
    },
    {
      title: '④ 제곱 함수 만들기',
      code: [
        '#include <stdio.h>',
        '',
        '// 숫자 하나를 받아서 제곱을 돌려주는 함수',
        'int square(int number)',
        '{',
        '    int result = number * number;',
        '    return result;',
        '}',
        '',
        'int main(void)',
        '{',
        '    int input_value = 7;',
        '    int answer = square(input_value);',
        '',
        '    printf("%d의 제곱은 %d예요.\\n", input_value, answer);',
        '    return 0;',
        '}',
      ].join('\n'),
    },
  ];

  B.registerLanguage({
    id: 'c',
    label: 'C',
    fileExt: '.c',
    lexer: {
      lineComment: '//',
      blockComment: ['/*', '*/'],
      tripleQuotes: false,
      stringPrefixes: false,
      preprocessor: true,
      continuationBrackets: '([',
    },
    truthWord: '참(0이 아님)',
    commentNote: '📝 <b>메모</b>: // 뒤나 /* */ 사이의 글은 사람을 위한 메모예요. 컴퓨터는 이 부분을 읽지 않고 넘어가요.',
    placeholderRe: PH_RE,
    placeholderInfo: { d: '정수', i: '정수', u: '0 이상 정수', f: '소수', F: '소수', e: '소수(지수 표기)', g: '소수', c: '글자 하나', s: '문자열(글자 여러 개)', x: '16진수', X: '16진수', o: '8진수', p: '주소' },
    nameRule: '영어, 숫자, _ (숫자로 시작은 안 돼요, 한글 ✗)',
    dict: { keywords: KEYWORDS, directives: DIRECTIVES, headers: HEADERS, tools: TOOLS, values: VALUES, ops: OPS, special: { main: MAIN_INFO } },
    typoWords: [...Object.keys(KEYWORDS), ...Object.keys(TOOLS), 'main'],
    // 이 코드가 C처럼 보이는 신호 (언어 잘못 골랐을 때 알려주기용)
    detect: [
      { re: /^[ \t]*#[ \t]*(?:include|define)\b/gm, w: 5, max: 1 },
      { re: /\b(?:int|void)[ \t]+main[ \t]*\(/g, w: 5, max: 1 },
      { re: /\b(?:printf|scanf|puts|getchar|malloc|strlen|strcpy)[ \t]*\(/g, w: 3, max: 2 },
      { re: /;[ \t]*(?:\/\/.*)?$/gm, w: 1, max: 4 },
      { re: /^[ \t]*[{}][ \t]*;?[ \t]*$|\)[ \t]*\{[ \t]*$/gm, w: 1, max: 3 },
      { re: /^[ \t]*(?:unsigned[ \t]+|const[ \t]+)?(?:int|char|float|double|long|short|void)[ \t]+\**[A-Za-z_]\w*[ \t]*(?:=|;|,|\[|\()/gm, w: 2, max: 3 },
      { re: /\/\/|\/\*/g, w: 1, max: 1 },
    ],
    classify,
    explain,
    check,
    info,
    validateName,
    examples,
  });
})(typeof window !== 'undefined' ? window : globalThis);

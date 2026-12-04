/* ==========================================================
 * 백지탈출 — languages/dict-cpp.js
 * 📚 C++ 사전 (확장 예정 · 기본 단어만)
 *   C++ 코드 읽기 엔진(languages/cpp.js)이 아직 없어서 뜻·비유를 여기에 직접 적어요.
 *   나중에 cpp.js 를 만들면 같은 설명을 그쪽 단어 카드로 옮기면 돼요.
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;

  B.registerDict('cpp', {
    note: 'C++은 확장 예정이라 기본 단어만 있어요. C 문법(if·for·int·;·{ } …)은 대부분 그대로 써요 — C 사전을 같이 보세요.',
    entries: [
      { word: '#include', kind: 'syntax', group: '공구함', concept: 'import',
        mean: '공구함(헤더)을 가져와요. C++ 공구함은 iostream, string, vector 처럼 이름 끝에 .h 가 없어요.', analogy: '🧰 요리 시작 전에 공구함 꺼내오기.',
        shape: '#include <{T:공구함}>', example: '#include <iostream>', related: ['iostream', 'using'], aliases: ['가져오기', '공구함', '헤더'] },
      { word: 'auto', kind: 'syntax', group: '자료형', concept: 'var',
        mean: '상자 종류를 컴퓨터가 값을 보고 알아서 정하게 해요.', analogy: '🏷️ "알아서 딱지 붙여 주세요".',
        shape: 'auto {N:이름} = {V:값};', example: 'auto score = 90;   // int 가 돼요', related: ['int', 'std::string'], aliases: ['자동', '종류 자동', 'var'] },
      { word: 'bool', kind: 'syntax', group: '자료형', concept: 'bool',
        mean: '참(true)/거짓(false)을 담는 상자 종류예요. C와 달리 공구함 없이 바로 써요.', analogy: '⭕❌ O/X 상자.',
        shape: 'bool {N:이름} = {V:true};', example: 'bool passed = true;', related: ['if'], aliases: ['참거짓', 'true', 'false'] },
      { word: 'class', kind: 'syntax', group: '틀(클래스)', concept: 'class',
        mean: '클래스(틀)를 만들어요. 같은 모양의 객체를 여러 개 찍어낼 수 있어요.', analogy: '🐟 붕어빵 틀이에요.',
        shape: 'class {N:틀 이름} {\npublic:\n    …\n};', example: 'class Dog {\npublic:\n    void bark() { std::cout << "멍멍"; }\n};',
        caution: '닫는 } 뒤에 ; 를 꼭 찍어요.', related: ['new'], aliases: ['클래스', '틀', '객체'] },
      { word: 'delete', kind: 'syntax', group: '메모리', concept: 'free',
        mean: 'new 로 빌린 메모리를 돌려줘요. (C의 free)', analogy: '🏠 창고 반납.',
        shape: 'delete {N:주소 상자};', example: 'int *p = new int(5);\ndelete p;', related: ['new'], aliases: ['메모리 반납', '해제', 'free'] },
      { word: 'int main()', kind: 'syntax', group: '프로그램 시작', concept: 'main', match: ['main'], sortAs: 'main',
        mean: '프로그램이 시작하는 곳이에요. 컴퓨터는 실행하면 main을 제일 먼저 찾아요. C++은 괄호 안 void 를 생략해요.', analogy: '▶️ 프로그램 시작 버튼.',
        shape: 'int main()\n{\n    …\n    return 0;\n}', example: 'int main()\n{\n    std::cout << "시작!" << std::endl;\n    return 0;\n}', related: ['#include'], aliases: ['메인', '시작점', '시작'] },
      { word: 'namespace', kind: 'syntax', group: '이름 묶음', concept: 'namespace',
        mean: '이름이 겹치지 않게 이름들을 묶어 두는 동네 이름이에요. 표준 도구들은 std 동네에 있어요.', analogy: '🏘️ "std 동네의 cout".',
        shape: 'namespace {N:동네 이름} { … }', example: 'namespace game {\n    int score = 0;\n}', related: ['std::', 'using'], aliases: ['이름공간', '동네', 'std'] },
      { word: 'new', kind: 'syntax', group: '메모리', concept: 'new',
        mean: '메모리를 빌려서 새 값(객체)을 만들어요. 다 쓰면 delete 로 돌려줘요. (C의 malloc)', analogy: '🏠 창고 빌리기.',
        shape: '{T:종류} *{N:이름} = new {T:종류}({V:값});', example: 'int *p = new int(5);', related: ['delete', 'class'], aliases: ['메모리', '빌리기', '동적 할당', 'malloc'] },
      { word: 'using', kind: 'syntax', group: '이름 묶음', concept: 'fromImport',
        mean: '"앞으로 std:: 를 생략할게요"처럼 동네 이름을 줄여 쓰겠다고 알려요.', analogy: '🏷️ 긴 주소 대신 별명 쓰기.',
        shape: 'using namespace {T:std};', example: 'using namespace std;\ncout << "안녕" << endl;',
        caution: '편하지만, 큰 프로그램에서는 이름이 겹칠 수 있어서 std:: 를 직접 쓰는 걸 권해요.', related: ['namespace', 'std::'], aliases: ['줄여 쓰기', 'using namespace std'] },

      { word: 'std::cin', kind: 'tool', group: '입출력', concept: 'input', match: ['cin'], sortAs: 'cin',
        mean: '키보드로 입력한 값을 받아서 >> 화살표 쪽 상자에 넣어요. (C의 scanf)', analogy: '🪟 질문하고 대답을 기다리는 창구예요.',
        shape: 'std::cin >> {N:상자 이름};', example: 'int age;\nstd::cin >> age;', caution: 'scanf와 달리 & 를 붙이지 않아요.', related: ['>>', 'std::cout'], aliases: ['입력', '키보드', 'scanf', 'input'] },
      { word: 'std::cout', kind: 'tool', group: '입출력', concept: 'print', match: ['cout'], sortAs: 'cout',
        mean: '<< 화살표로 밀어 넣은 내용을 화면에 보여줘요. (C의 printf)', analogy: '📢 화면에 글자를 보여주는 확성기예요.',
        shape: 'std::cout << {V:보여줄 것} << std::endl;', example: 'int score = 90;\nstd::cout << "점수: " << score << std::endl;',
        caution: '#include <iostream> 이 필요해요. 줄을 바꾸려면 std::endl 이나 "\\n".', related: ['<<', 'std::endl', 'std::cin', 'iostream'], aliases: ['출력', '화면', 'printf', 'print'] },
      { word: 'std::endl', kind: 'tool', group: '입출력', concept: 'newline', match: ['endl'], sortAs: 'endl',
        mean: '줄을 바꾸고, 지금까지 모은 출력을 화면에 바로 내보내요.', analogy: '↩️ 엔터 키.',
        shape: 'std::cout << {V:내용} << std::endl;', example: 'std::cout << "안녕" << std::endl;', related: ['std::cout'], aliases: ['줄바꿈', '엔터', '\\n'] },
      { word: 'iostream', kind: 'tool', group: '공구함', concept: 'import',
        mean: '화면 출력(cout)·키보드 입력(cin) 도구가 든 공구함이에요. (C의 stdio.h)', analogy: '🧰 cout, cin 이 들어 있는 공구함.',
        shape: '#include <iostream>', example: '#include <iostream>', related: ['#include', 'std::cout', 'std::cin'], aliases: ['공구함', '헤더', '입출력', 'stdio'] },
      { word: 'push_back', kind: 'tool', group: '묶음', concept: 'append',
        mean: 'vector 맨 뒤에 칸을 하나 늘려서 값을 넣어요. (Python의 append)', analogy: '🚃 기차 맨 뒤에 칸 붙이기.',
        shape: '{N:벡터}.push_back({V:값});', example: 'std::vector<int> scores = {90, 75};\nscores.push_back(82);', related: ['std::vector', 'size'], aliases: ['추가', '넣기', 'append'] },
      { word: 'size', kind: 'tool', group: '묶음', concept: 'len',
        mean: 'vector나 string 이 몇 칸(몇 글자)인지 알려줘요.', analogy: '📏 줄자.',
        shape: '{N:벡터}.size()', example: 'std::vector<int> scores = {90, 75, 82};\nstd::cout << scores.size();', related: ['std::vector', 'push_back'], aliases: ['길이', '개수', 'len', 'length'] },
      { word: 'std::string', kind: 'tool', group: '자료형', concept: 'string', match: ['string'], sortAs: 'string',
        mean: '글자 여러 개(문자열)를 담는 상자 종류예요. C의 char 배열과 달리 = 로 넣고 + 로 이어 붙이고 == 로 비교할 수 있어요.', analogy: '🔤 길이가 늘어나는 글자 상자.',
        shape: 'std::string {N:이름} = "{V:글자}";', example: 'std::string name = "철수";\nstd::cout << name + "님" << std::endl;',
        caution: '#include <string> 이 필요해요.', related: ['std::cout', 'size'], aliases: ['문자열', '글자', 'string'] },
      { word: 'std::vector', kind: 'tool', group: '묶음', concept: 'list', match: ['vector'], sortAs: 'vector',
        mean: '칸 수를 늘렸다 줄였다 할 수 있는 배열이에요. (Python의 리스트와 비슷)', analogy: '🚃 칸을 붙였다 뗐다 하는 기차.',
        shape: 'std::vector<{T:종류}> {N:이름} = {{V:값들}};', example: 'std::vector<int> scores = {90, 75, 82};\nstd::cout << scores[0];',
        caution: '#include <vector> 가 필요해요. 칸 번호는 0번부터.', related: ['push_back', 'size'], aliases: ['벡터', '배열', '리스트', '묶음'] },

      { word: '<<', kind: 'symbol', group: '입출력', concept: 'print',
        mean: 'cout 쪽으로 내용을 밀어 넣는 화살표예요. 여러 개를 이어서 쓸 수 있어요.', analogy: '📥 확성기 입에 글자 밀어 넣기.',
        shape: 'std::cout << {V:A} << {V:B};', example: 'std::cout << "점수: " << 90 << std::endl;', related: ['std::cout', '>>'], aliases: ['출력 화살표', '밀어 넣기'] },
      { word: '>>', kind: 'symbol', group: '입출력', concept: 'input',
        mean: 'cin 에서 받은 값을 오른쪽 상자로 보내는 화살표예요.', analogy: '📤 창구에서 받은 대답을 상자로.',
        shape: 'std::cin >> {N:상자};', example: 'int age;\nstd::cin >> age;', related: ['std::cin', '<<'], aliases: ['입력 화살표'] },
      { word: 'std::', kind: 'symbol', group: '이름 묶음', concept: 'namespace', match: ['std', '::'],
        mean: '"std(표준) 동네의"라는 뜻이에요. std::cout 은 "표준 동네의 cout" 이에요.', analogy: '🏘️ 동네 이름 + 집 이름.',
        shape: 'std::{T:도구}', example: 'std::cout << "안녕";', related: ['namespace', 'using'], aliases: ['표준', '이름공간', '::', '스코프'] },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================
 * 백지탈출 — languages/dictionary.js
 * 📚 언어 사전(라이트 버전) 데이터: "같은 기능, 다른 언어"
 *
 * 항목 하나의 모양
 *   {
 *     id:       'print'                 고유 이름 (영어)
 *     cat:      'io'                    분류 (아래 cats 의 id)
 *     name:     '화면에 출력'            기능 이름
 *     icon, analogy                     앱에서 쓰던 비유 한 줄
 *     keywords: ['출력', 'print', …]    검색어들 (한글·코드 모두)
 *     diff:     [{ text, langs }]       차이 포인트. langs = 그 문장과 관련된 언어들
 *               → 화면에는 고른 두 언어 중 하나라도 관련된 문장만 보여줘요 (하나도 없으면 전체)
 *     code: {                           언어별 코드 — 언어를 늘리면 여기 칸만 하나 늘리면 돼요
 *       python: '코드' 또는 { code, note, full }
 *         code: 화면에 보여줄 짧은 코드 (1~4줄)
 *         note: 그 언어만의 짧은 설명 (그 언어에 없는 개념이면 note만 있어도 돼요)
 *         full: [📖 이 코드 읽어보기]로 보낼 '실행되는 전체 코드' (없으면 자동으로 만들어요)
 *     },
 *     setup: { python: 'score = 90', … }   읽어보기로 보낼 때 맨 앞에 붙일 준비 줄 (선택)
 *     links: { python: ['print'], c: ['printf'] }  코드 읽기 카드에서 [📚 다른 언어로는?]을 띄울 단어
 *   }
 *
 * 코드 속 \n 은 글자 그대로 보여야 해서 String.raw 로 적었어요.
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji || (global.Baekji = {});
  const R = String.raw;
  const ALL = ['python', 'c', 'cpp', 'csharp'];
  /** 차이 포인트 한 줄: 어떤 언어와 관련된 문장인지 함께 적어요 */
  const d = (text, langs) => ({ text, langs });

  /** 사전에 나오는 언어 칸. 하이라이트 엔진(languages/*.js)이 있는 언어는 자동으로 색 구분돼요. */
  const langs = [
    { id: 'python', label: 'Python' },
    { id: 'c', label: 'C' },
    { id: 'cpp', label: 'C++', preview: true },
    { id: 'csharp', label: 'C#', preview: true },
  ];

  const cats = [
    { id: 'basic', label: '기본' },
    { id: 'io', label: '입출력' },
    { id: 'flow', label: '조건·반복' },
    { id: 'func', label: '함수' },
    { id: 'group', label: '묶음(리스트·배열)' },
  ];

  const items = [
    /* ===================== 기본 ===================== */
    {
      id: 'comment', cat: 'basic', name: '주석(메모)', icon: '📝',
      analogy: '코드 옆에 붙인 포스트잇 메모예요. 컴퓨터는 안 읽어요.',
      keywords: ['주석', '메모', '코멘트', 'comment', '#', '//', '/*', '*/', '설명'],
      diff: [
        d('Python은 # 뒤가 메모예요. 여러 줄 메모 기호가 없어서 줄마다 # 을 붙여요.', ['python']),
        d('C·C++·C#은 // 뒤가 한 줄 메모, /* 와 */ 사이가 여러 줄 메모예요.', ['c', 'cpp', 'csharp']),
      ],
      code: {
        python: R`# 점수를 저장해요
# 여러 줄이면 줄마다 # 을 붙여요
score = 90`,
        c: R`// 점수를 저장해요
/* 여러 줄 메모는
   이렇게 감싸요 */
int score = 90;`,
        cpp: R`// 점수를 저장해요
/* 여러 줄 메모는
   이렇게 감싸요 */
int score = 90;`,
        csharp: R`// 점수를 저장해요
/* 여러 줄 메모는
   이렇게 감싸요 */
int score = 90;`,
      },
      links: { python: [], c: [] }, // 메모(주석)는 종류만 보고 자동으로 연결해요
    },
    {
      id: 'variable', cat: 'basic', name: '변수 만들기', icon: '📦',
      analogy: '이름표 붙은 상자예요. = 는 "오른쪽 값을 왼쪽 상자에 넣어라"예요.',
      keywords: ['변수', '상자', '이름표', '대입', '넣기', '=', 'variable', '값 바꾸기'],
      diff: [
        d('Python은 값을 넣는 순간 상자가 생기고, 종류는 알아서 정해져요. 문장 끝에 ; 도 없어요.', ['python']),
        d('C·C++·C#은 상자를 만들 때 종류(int)를 먼저 적고, 문장 끝에 ; 를 찍어요.', ['c', 'cpp', 'csharp']),
        d('C++은 auto score = 90; 처럼 종류를 알아서 정하게 할 수도 있어요.', ['cpp']),
        d('C#은 var score = 90; 처럼 종류를 알아서 정하게 할 수도 있어요.', ['csharp']),
      ],
      code: {
        python: R`score = 90
score = score + 5`,
        c: R`int score = 90;
score = score + 5;`,
        cpp: R`int score = 90;
score = score + 5;`,
        csharp: R`int score = 90;
score = score + 5;`,
      },
      links: { python: ['='], c: ['='] },
    },
    {
      id: 'types', cat: 'basic', name: '자료형(정수·실수·글자·참거짓)', icon: '🏷️',
      analogy: '상자에 붙인 종류 딱지예요. 정수 상자, 소수 상자, 글자 상자, 참거짓 스위치.',
      keywords: ['자료형', '타입', '종류', '정수', '실수', '소수', '글자', '문자열', '참거짓', '불', 'int', 'float', 'double', 'str', 'string', 'char', 'bool', 'true', 'false'],
      diff: [
        d('Python은 종류를 적지 않아요. 참거짓은 Python만 True·False처럼 대문자로 시작해요.', ['python']),
        d('C에는 글자 묶음 종류(string)가 없어서 char 배열(char name[])을 써요.', ['c']),
        d('C의 bool·true는 #include <stdbool.h>를 가져와야 써요.', ['c']),
        d('C++은 std::string, C#은 string으로 글자 묶음을 바로 만들어요.', ['cpp', 'csharp']),
        d('실수는 Python은 float 하나, C 계열은 보통 double을 써요.', ALL),
      ],
      code: {
        python: R`score = 90        # 정수 int
avg = 87.5        # 실수 float
name = "철수"     # 글자 str
passed = True     # 참거짓 bool`,
        c: {
          code: R`int score = 90;
double avg = 87.5;
char name[] = "철수";
bool passed = true;`,
          note: 'bool·true는 #include <stdbool.h> 공구함을 가져와야 써요.',
        },
        cpp: R`int score = 90;
double avg = 87.5;
std::string name = "철수";
bool passed = true;`,
        csharp: R`int score = 90;
double avg = 87.5;
string name = "철수";
bool passed = true;`,
      },
      links: { python: ['True', 'False', 'bool'], c: ['int', 'double', 'float', 'char', 'bool', 'true', 'false', 'long', 'short', 'unsigned'] },
    },
    {
      id: 'convert', cat: 'basic', name: '형 바꾸기(글자→숫자)', icon: '🔄',
      analogy: '종류를 바꿔 주는 변환기예요. "90"(글자)을 넣으면 90(숫자)이 나와요.',
      keywords: ['형변환', '형 바꾸기', '변환', '바꾸기', '글자를 숫자로', '문자를 숫자로', '숫자로', 'int(', 'float(', 'str(', 'atoi', 'atof', 'stoi', 'parse', 'int.parse'],
      diff: [
        d('숫자처럼 보여도 따옴표 안이면 글자예요. 바꾸지 않으면 계산이 안 돼요.', ALL),
        d('Python은 int( )로 감싸면 돼요.', ['python']),
        d('C는 atoi( ) 도구를 써요. #include <stdlib.h>가 필요해요.', ['c']),
        d('C++은 std::stoi( )를 써요.', ['cpp']),
        d('C#은 int.Parse( )를 써요.', ['csharp']),
      ],
      code: {
        python: R`text = "90"
score = int(text)
print(score + 5)`,
        c: {
          code: R`char text[] = "90";
int score = atoi(text);
printf("%d\n", score + 5);`,
          note: 'atoi는 #include <stdlib.h> 공구함에 들어 있어요.',
        },
        cpp: R`std::string text = "90";
int score = std::stoi(text);
std::cout << score + 5 << std::endl;`,
        csharp: R`string text = "90";
int score = int.Parse(text);
Console.WriteLine(score + 5);`,
      },
      links: { python: ['int', 'float', 'str'], c: ['atoi', 'atof', 'atol', 'strtol'] },
    },
    {
      id: 'main', cat: 'basic', name: '프로그램 시작점(main)', icon: '🚪',
      analogy: '프로그램의 현관문이에요. 컴퓨터는 여기로 들어와서 일을 시작해요.',
      keywords: ['main', '메인', '시작점', '시작', '출발', '진입점', '현관문'],
      diff: [
        d('Python은 맨 위 줄이 곧 출발선이라 main이 꼭 필요 없어요.', ['python']),
        d('C·C++·C#은 main에서 출발해요.', ['c', 'cpp', 'csharp']),
        d('C·C++의 return 0; 은 "문제없이 끝났어요"라는 신호예요.', ['c', 'cpp']),
        d('C#의 Main은 대문자 M이고 class 안에 들어가요.', ['csharp']),
      ],
      code: {
        python: {
          code: R`print("시작!")`,
          note: 'Python은 main이 꼭 필요 없어요. 맨 위 줄부터 바로 실행돼요.',
        },
        c: R`int main(void)
{
    printf("시작!\n");
    return 0;
}`,
        cpp: R`int main()
{
    std::cout << "시작!" << std::endl;
    return 0;
}`,
        csharp: {
          code: R`static void Main()
{
    Console.WriteLine("시작!");
}`,
          note: 'C#의 Main은 class 안에 들어가요. (최신 C#은 Main 없이 맨 위부터 써도 돼요)',
        },
      },
      links: { python: [], c: ['main'] },
    },
    {
      id: 'import', cat: 'basic', name: '공구함 가져오기(import·#include·using)', icon: '🧰',
      analogy: '쓰기 전에 공구함을 꺼내 오는 거예요. 도구는 공구함 안에 들어 있어요.',
      keywords: ['import', 'include', '#include', 'using', 'from', '공구함', '모듈', '라이브러리', '헤더', '가져오기', 'stdio', 'math'],
      diff: [
        d('Python은 import로 공구함(모듈)을 가져와요.', ['python']),
        d('C·C++은 #include < >로 공구함(헤더)을 가져와요. 이 줄 끝에는 ; 를 안 찍어요.', ['c', 'cpp']),
        d('C의 printf도 stdio.h 공구함 안에 들어 있는 도구예요.', ['c']),
        d('C++은 C와 공구함 이름이 달라요. (math.h → cmath, 출력은 iostream)', ['cpp']),
        d('C#은 using으로 가져오고, System 공구함 안에 Console·Math가 들어 있어요.', ['csharp']),
      ],
      code: {
        python: R`import math

print(math.sqrt(16))`,
        c: R`#include <stdio.h>
#include <math.h>

printf("%.1f\n", sqrt(16));`,
        cpp: R`#include <iostream>
#include <cmath>

std::cout << std::sqrt(16) << std::endl;`,
        csharp: R`using System;

Console.WriteLine(Math.Sqrt(16));`,
      },
      links: { python: ['import', 'from'], c: ['#include'] },
    },

    /* ===================== 입출력 ===================== */
    {
      id: 'print', cat: 'io', name: '화면에 출력', icon: '📢',
      analogy: '확성기예요. 괄호 안의 내용을 화면에 크게 말해 줘요.',
      keywords: ['출력', '화면', '보여주기', '확성기', 'print', 'printf', 'puts', 'cout', 'std::cout', 'console.writeline', 'writeline', 'console'],
      diff: [
        d('Python print는 끝에 줄바꿈을 알아서 넣어요.', ['python']),
        d('C printf는 줄바꿈 \\n 을 직접 써야 해요. 안 쓰면 다음 출력이 같은 줄에 붙어요.', ['c']),
        d('C++은 << 화살표로 내용을 cout 쪽에 밀어 넣고, std::endl로 줄을 바꿔요.', ['cpp']),
        d('C# WriteLine은 줄바꿈을 알아서 넣어요. 줄을 안 바꾸려면 Console.Write를 써요.', ['csharp']),
      ],
      code: {
        python: R`print("안녕하세요")`,
        c: R`printf("안녕하세요\n");`,
        cpp: R`std::cout << "안녕하세요" << std::endl;`,
        csharp: R`Console.WriteLine("안녕하세요");`,
      },
      links: { python: ['print'], c: ['printf', 'puts', 'putchar'] },
    },
    {
      id: 'format', cat: 'io', name: '값 넣어서 출력(포맷)', icon: '🧾',
      analogy: '빈칸이 있는 안내문이에요. 빈칸 자리에 상자 값을 끼워 넣어요.',
      keywords: ['포맷', '형식', '서식', '빈칸', '값 넣어서', 'f-string', 'f문자열', 'format', '%d', '%f', '%s', '{}', '$"', 'print', 'printf', 'cout', 'writeline'],
      diff: [
        d('Python은 f"…{score}…"처럼 { } 빈칸 안에 상자 이름을 바로 써요.', ['python']),
        d('C는 %d(정수)·%f(실수)·%s(글자) 빈칸을 두고, 채울 값은 뒤에 쉼표로 순서대로 적어요.', ['c']),
        d('C++은 빈칸 없이 << 로 글자와 값을 차례로 이어 붙여요.', ['cpp']),
        d('C#은 $"…{score}…"로, Python f-string과 거의 같아요.', ['csharp']),
      ],
      code: {
        python: R`score = 90
print(f"점수: {score}점")`,
        c: R`int score = 90;
printf("점수: %d점\n", score);`,
        cpp: R`int score = 90;
std::cout << "점수: " << score << "점" << std::endl;`,
        csharp: R`int score = 90;
Console.WriteLine($"점수: {score}점");`,
      },
      links: { python: ['format'], c: ['sprintf'] },
    },
    {
      id: 'input', cat: 'io', name: '키보드 입력 받기', icon: '🪟',
      analogy: '질문하고 대답을 기다리는 창구예요. 사용자가 치고 Enter를 누를 때까지 기다려요.',
      keywords: ['입력', '키보드', '받기', '입력받기', 'input', 'scanf', 'cin', 'std::cin', 'readline', 'console.readline'],
      diff: [
        d('Python input은 늘 글자로 받아요. 숫자가 필요하면 int( )로 바꿔요. 질문 글자도 괄호 안에 같이 써요.', ['python']),
        d('C scanf는 %d로 숫자를 바로 받지만, 받을 상자의 주소(&score)를 꼭 줘야 해요.', ['c']),
        d('C++ cin >> 은 & 없이 상자 이름만 쓰면 돼요.', ['cpp']),
        d('C# ReadLine도 글자로 받아서 int.Parse( )로 바꿔요.', ['csharp']),
        d('C·C++·C#은 질문 글자를 출력으로 따로 보여 줘요.', ['c', 'cpp', 'csharp']),
      ],
      code: {
        python: R`score = int(input("점수: "))
print(score)`,
        c: R`int score;
printf("점수: ");
scanf("%d", &score);`,
        cpp: R`int score;
std::cout << "점수: ";
std::cin >> score;`,
        csharp: R`Console.Write("점수: ");
int score = int.Parse(Console.ReadLine());`,
      },
      links: { python: ['input'], c: ['scanf', 'getchar', 'fgets', 'gets'] },
    },

    /* ===================== 조건·반복 ===================== */
    {
      id: 'compare', cat: 'flow', name: '비교와 논리(==, and/&&, not/!)', icon: '⚖️',
      analogy: '저울로 재 보고(비교), "그리고·또는·아니다"로 묶는 거예요. 결과는 참 또는 거짓.',
      keywords: ['비교', '논리', '같다', '다르다', '크다', '작다', '그리고', '또는', '아니다', '참거짓', '==', '!=', '>=', '<=', 'and', 'or', 'not', '&&', '||', '!'],
      diff: [
        d('같은지 비교는 모두 == 예요. = 하나는 "상자에 넣기"라서 전혀 다른 뜻이에요.', ALL),
        d('Python은 and·or·not 영어 단어를 써요.', ['python']),
        d('C·C++·C#은 && · || · ! 기호를 써요.', ['c', 'cpp', 'csharp']),
        d('출력 결과가 달라요: Python·C#은 True False, C·C++은 1 0 으로 보여요.', ALL),
      ],
      code: {
        python: R`score = 90
ok = score >= 60 and score != 100
print(ok, not ok)`,
        c: {
          code: R`int score = 90;
bool ok = score >= 60 && score != 100;
printf("%d %d\n", ok, !ok);`,
          note: 'bool·true는 #include <stdbool.h>가 필요해요.',
        },
        cpp: R`int score = 90;
bool ok = score >= 60 && score != 100;
std::cout << ok << " " << !ok << std::endl;`,
        csharp: R`int score = 90;
bool ok = score >= 60 && score != 100;
Console.WriteLine($"{ok} {!ok}");`,
      },
      links: { python: ['and', 'or', 'not', '==', '!=', 'is'], c: ['&&', '||', '!', '==', '!='] },
    },
    {
      id: 'if', cat: 'flow', name: '조건문(if-else)', icon: '🪧',
      analogy: '갈림길 표지판이에요. 조건이 참이면 이쪽 길, 아니면 저쪽 길로 가요.',
      keywords: ['조건', '조건문', '만약', '갈림길', '분기', 'if', 'else', 'elif', 'else if', '아니면'],
      diff: [
        d('Python은 조건 뒤에 콜론(:)을 찍고, 들여쓰기로 묶어요. "아니면 만약"은 elif예요.', ['python']),
        d('C·C++·C#은 조건을 ( )로 감싸고 { }로 묶어요. "아니면 만약"은 else if예요.', ['c', 'cpp', 'csharp']),
      ],
      setup: { python: 'score = 90', c: 'int score = 90;' },
      code: {
        python: R`if score >= 60:
    print("합격")
else:
    print("불합격")`,
        c: R`if (score >= 60) {
    printf("합격\n");
} else {
    printf("불합격\n");
}`,
        cpp: R`if (score >= 60) {
    std::cout << "합격" << std::endl;
} else {
    std::cout << "불합격" << std::endl;
}`,
        csharp: R`if (score >= 60) {
    Console.WriteLine("합격");
} else {
    Console.WriteLine("불합격");
}`,
      },
      links: { python: ['if', 'elif', 'else'], c: ['if', 'else', 'switch'] },
    },
    {
      id: 'for', cat: 'flow', name: '정해진 횟수 반복(for)', icon: '🎫',
      analogy: '번호표를 차례로 뽑으며 반복해요. 0번, 1번, 2번… 정해진 만큼만.',
      keywords: ['반복', '반복문', '횟수', '몇 번', '루프', 'loop', 'for', 'range', 'foreach', 'i++'],
      diff: [
        d('Python의 range(3)은 0·1·2 번호표를 차례로 뽑아 줘요.', ['python']),
        d('C·C++·C#은 ( 시작 ; 계속할 조건 ; 한 번 돌 때마다 ) 세 칸을 직접 적어요.', ['c', 'cpp', 'csharp']),
        d('C#에는 묶음을 차례로 도는 foreach도 있어요. (Python의 for … in 과 비슷해요)', ['csharp']),
        d('C++에도 for (int x : scores)처럼 묶음을 차례로 도는 방법이 있어요.', ['cpp']),
      ],
      code: {
        python: R`for i in range(3):
    print(i)`,
        c: R`for (int i = 0; i < 3; i++) {
    printf("%d\n", i);
}`,
        cpp: R`for (int i = 0; i < 3; i++) {
    std::cout << i << std::endl;
}`,
        csharp: R`for (int i = 0; i < 3; i++) {
    Console.WriteLine(i);
}`,
      },
      links: { python: ['for', 'range'], c: ['for'] },
    },
    {
      id: 'while', cat: 'flow', name: '조건 반복(while)', icon: '🔁',
      analogy: '"배고픈 동안 계속 먹기"예요. 조건이 참인 동안 계속 돌아요.',
      keywords: ['반복', '반복문', '조건 반복', '동안', '무한', '무한 반복', '루프', 'loop', 'while', 'do while'],
      diff: [
        d('반복 안에서 상자 값을 바꾸지 않으면 조건이 영원히 참이라 끝나지 않아요(무한 반복).', ALL),
        d('Python에는 ++·-- 가 없어서 count -= 1 로 써요.', ['python']),
        d('C·C++·C#은 조건을 ( )로 감싸고, count-- 로 1 줄여요.', ['c', 'cpp', 'csharp']),
      ],
      code: {
        python: R`count = 3
while count > 0:
    print(count)
    count -= 1`,
        c: R`int count = 3;
while (count > 0) {
    printf("%d\n", count);
    count--;
}`,
        cpp: R`int count = 3;
while (count > 0) {
    std::cout << count << std::endl;
    count--;
}`,
        csharp: R`int count = 3;
while (count > 0) {
    Console.WriteLine(count);
    count--;
}`,
      },
      links: { python: ['while'], c: ['while', 'do'] },
    },
    {
      id: 'break', cat: 'flow', name: '반복 탈출(break)', icon: '🚨',
      analogy: '반복의 비상구예요. break를 만나면 그 자리에서 반복을 빠져나가요.',
      keywords: ['탈출', '멈추기', '그만', '빠져나가기', '비상구', '반복', 'break', 'continue', '건너뛰기'],
      diff: [
        d('break는 네 언어 모두 같은 단어예요. 가장 가까운 반복 하나만 빠져나가요.', ALL),
        d('continue는 "이번 차례만 건너뛰고 다음 차례로"예요.', ALL),
        d('C 계열은 if (i == 3) break; 처럼 한 줄로 쓰기도 해요.', ['c', 'cpp', 'csharp']),
      ],
      code: {
        python: R`for i in range(10):
    if i == 3:
        break
    print(i)`,
        c: R`for (int i = 0; i < 10; i++) {
    if (i == 3) break;
    printf("%d\n", i);
}`,
        cpp: R`for (int i = 0; i < 10; i++) {
    if (i == 3) break;
    std::cout << i << std::endl;
}`,
        csharp: R`for (int i = 0; i < 10; i++) {
    if (i == 3) break;
    Console.WriteLine(i);
}`,
      },
      links: { python: ['break', 'continue'], c: ['break', 'continue'] },
    },

    /* ===================== 함수 ===================== */
    {
      id: 'function', cat: 'func', name: '함수 만들기', icon: '📇',
      analogy: '레시피 카드예요. 한 번 적어 두면 이름만 불러서 몇 번이고 다시 써요.',
      keywords: ['함수', '레시피', '정의', '만들기', '부르기', '호출', '메서드', 'function', 'def', 'void', 'method'],
      diff: [
        d('Python은 def로 시작하고, 받을 재료(name)의 종류는 안 적어요.', ['python']),
        d('C·C++·C#은 돌려줄 결과의 종류를 이름 앞에 적어요. void = "돌려줄 것 없음".', ['c', 'cpp', 'csharp']),
        d('C·C++은 레시피를 main 밖에 적고, main 안에서 불러요.', ['c', 'cpp']),
        d('C#은 레시피(메서드)를 class 안에 static으로 적고, 이름을 대문자로 시작해요.', ['csharp']),
      ],
      code: {
        python: {
          code: R`def greet(name):
    print(f"{name}님 안녕하세요")

greet("철수")`,
        },
        c: {
          code: R`void greet(char name[])
{
    printf("%s님 안녕하세요\n", name);
}`,
          note: '부를 때는 main 안에서 greet("철수"); 처럼 써요.',
          full: R`#include <stdio.h>

void greet(char name[])
{
    printf("%s님 안녕하세요\n", name);
}

int main(void)
{
    greet("철수");
    return 0;
}`,
        },
        cpp: {
          code: R`void greet(std::string name)
{
    std::cout << name << "님 안녕하세요" << std::endl;
}`,
          full: R`#include <iostream>
#include <string>

void greet(std::string name)
{
    std::cout << name << "님 안녕하세요" << std::endl;
}

int main()
{
    greet("철수");
    return 0;
}`,
        },
        csharp: {
          code: R`static void Greet(string name)
{
    Console.WriteLine($"{name}님 안녕하세요");
}`,
          note: 'C#은 레시피(메서드) 이름을 대문자로 시작하는 습관이 있어요.',
          full: R`using System;

class Program
{
    static void Greet(string name)
    {
        Console.WriteLine($"{name}님 안녕하세요");
    }

    static void Main()
    {
        Greet("철수");
    }
}`,
        },
      },
      links: { python: ['def', 'lambda'], c: ['void'] },
    },
    {
      id: 'return', cat: 'func', name: '결과 돌려주기(return)', icon: '🍱',
      analogy: '완성된 요리를 내주는 거예요. return 뒤의 값이 레시피를 부른 자리로 돌아가요.',
      keywords: ['return', '리턴', '돌려주기', '반환', '결과', '반환값'],
      diff: [
        d('return은 네 언어 모두 같은 단어예요. return을 만나면 레시피는 거기서 끝나요.', ALL),
        d('Python은 종류를 적지 않고, return a, b 처럼 여러 값을 한꺼번에 돌려줄 수도 있어요.', ['python']),
        d('C·C++·C#은 돌려줄 값의 종류(int)를 레시피 이름 앞에 미리 적어요.', ['c', 'cpp', 'csharp']),
      ],
      code: {
        python: R`def add(a, b):
    return a + b

print(add(90, 5))`,
        c: {
          code: R`int add(int a, int b)
{
    return a + b;
}`,
          note: '부를 때: printf("%d\n", add(90, 5));',
          full: R`#include <stdio.h>

int add(int a, int b)
{
    return a + b;
}

int main(void)
{
    printf("%d\n", add(90, 5));
    return 0;
}`,
        },
        cpp: {
          code: R`int add(int a, int b)
{
    return a + b;
}`,
          full: R`#include <iostream>

int add(int a, int b)
{
    return a + b;
}

int main()
{
    std::cout << add(90, 5) << std::endl;
    return 0;
}`,
        },
        csharp: {
          code: R`static int Add(int a, int b)
{
    return a + b;
}`,
          full: R`using System;

class Program
{
    static int Add(int a, int b)
    {
        return a + b;
    }

    static void Main()
    {
        Console.WriteLine(Add(90, 5));
    }
}`,
        },
      },
      links: { python: ['return'], c: ['return'] },
    },

    /* ===================== 묶음(리스트·배열) ===================== */
    {
      id: 'list', cat: 'group', name: '리스트·배열 만들기', icon: '🚃',
      analogy: '줄 세운 상자들이에요. 상자 여러 개를 한 이름으로 묶어 차례로 세워요.',
      keywords: ['리스트', '배열', '묶음', '여러 개', '줄 세운 상자', 'list', 'array', 'vector', '[]', '{}', 'append'],
      diff: [
        d('Python 리스트는 [ ]로 만들고, append로 칸을 늘릴 수 있어요.', ['python']),
        d('C 배열은 { }로 만들고, 처음 정한 칸 수를 바꿀 수 없어요.', ['c']),
        d('C++은 칸을 늘릴 수 있는 vector를 많이 써요. (push_back)', ['cpp']),
        d('C# 배열은 int[ ]로 만들고, 칸을 늘리려면 List<int>를 써요.', ['csharp']),
      ],
      code: {
        python: R`scores = [90, 75, 82]
scores.append(100)`,
        c: {
          code: R`int scores[3] = {90, 75, 82};`,
          note: 'C 배열은 칸을 늘릴 수 없어서, 처음부터 넉넉하게 만들어요.',
        },
        cpp: R`std::vector<int> scores = {90, 75, 82};
scores.push_back(100);`,
        csharp: {
          code: R`int[] scores = {90, 75, 82};`,
          note: '칸을 늘리려면 List<int>를 써요.',
        },
      },
      links: { python: ['list', 'append', 'insert', 'pop'], c: [] },
    },
    {
      id: 'len', cat: 'group', name: '길이 구하기', icon: '📏',
      analogy: '줄 세운 상자가 모두 몇 칸인지 세는 거예요.',
      keywords: ['길이', '개수', '몇 칸', '몇 개', '크기', 'len', 'length', 'size', 'sizeof', 'strlen', 'count'],
      diff: [
        d('Python은 len( ) 하나면 돼요.', ['python']),
        d('C 배열에는 길이를 알려 주는 도구가 없어서 "전체 크기 ÷ 한 칸 크기"(sizeof)로 계산해요. 글자 길이는 strlen( )이에요.', ['c']),
        d('C++ vector는 .size( )로 알아요.', ['cpp']),
        d('C# 배열은 .Length로 알아요.', ['csharp']),
      ],
      code: {
        python: R`scores = [90, 75, 82]
print(len(scores))`,
        c: R`int scores[3] = {90, 75, 82};
int n = sizeof(scores) / sizeof(scores[0]);
printf("%d\n", n);`,
        cpp: R`std::vector<int> scores = {90, 75, 82};
std::cout << scores.size() << std::endl;`,
        csharp: R`int[] scores = {90, 75, 82};
Console.WriteLine(scores.Length);`,
      },
      links: { python: ['len'], c: ['sizeof', 'strlen'] },
    },
    {
      id: 'index', cat: 'group', name: '칸 번호로 꺼내기(0번부터)', icon: '🔢',
      analogy: '칸 번호는 0번부터 세요. 3칸이면 0·1·2번이에요.',
      keywords: ['인덱스', '칸 번호', '번호', '꺼내기', '첫 번째', '마지막', 'index', '[0]', '[i]', '0번'],
      diff: [
        d('네 언어 모두 칸 번호는 0번부터예요. 3칸이면 0·1·2번.', ALL),
        d('Python은 없는 번호를 부르면 IndexError로 멈춰요. scores[-1]로 마지막 칸을 꺼낼 수도 있어요.', ['python']),
        d('C·C++은 없는 번호를 불러도 멈추지 않고 엉뚱한 값이 나올 수 있어서 더 조심해야 해요.', ['c', 'cpp']),
        d('C#은 없는 번호를 부르면 IndexOutOfRangeException으로 멈춰요.', ['csharp']),
      ],
      code: {
        python: R`scores = [90, 75, 82]
print(scores[0])
print(scores[-1])`,
        c: R`int scores[3] = {90, 75, 82};
printf("%d\n", scores[0]);
printf("%d\n", scores[2]);`,
        cpp: R`std::vector<int> scores = {90, 75, 82};
std::cout << scores[0] << std::endl;
std::cout << scores[2] << std::endl;`,
        csharp: R`int[] scores = {90, 75, 82};
Console.WriteLine(scores[0]);
Console.WriteLine(scores[2]);`,
      },
      links: { python: [], c: [] },
    },
  ];

  /* ---------- 도우미 ---------- */
  const byId = new Map(items.map((it) => [it.id, it]));

  /** 칸 하나를 { code, note, full } 모양으로 맞춰요 */
  function cell(item, langId) {
    const v = item.code[langId];
    if (v == null) return null;
    return typeof v === 'string' ? { code: v, note: '', full: '' } : { code: v.code || '', note: v.note || '', full: v.full || '' };
  }

  /** C 코드에 필요한 #include 줄들 (이미 있는 건 빼고) */
  function cIncludes(code, have) {
    const heads = (have || []).slice();
    const need = [['stdio.h', /./], ['stdlib.h', /\b(atoi|atof|atol|malloc|free|rand)\b/], ['stdbool.h', /\b(bool|true|false)\b/], ['string.h', /\b(strlen|strcpy|strcmp)\b/], ['math.h', /\b(sqrt|pow|fabs)\b/]];
    need.forEach(([h, re]) => { if (re.test(code) && !heads.some((x) => x.includes(h))) heads.push(`#include <${h}>`); });
    const order = need.map((n) => n[0]);
    return heads.sort((a, b) => order.findIndex((h) => a.includes(h)) - order.findIndex((h) => b.includes(h)));
  }

  /** C 짧은 코드 → 실행되는 전체 코드 (#include 는 맨 위로, 나머지는 main 안으로) */
  function wrapC(code, setup) {
    const lines = code.split('\n');
    const have = lines.filter((l) => /^\s*#/.test(l)).map((l) => l.trim());
    const body = lines.filter((l) => !/^\s*#/.test(l));
    while (body.length && !body[0].trim()) body.shift();
    const all = (setup ? setup + '\n' : '') + body.join('\n');
    if (/\bmain\s*\(/.test(all)) return `${cIncludes(all, have).join('\n')}\n\n${all}`;
    const inner = all.split('\n').map((l) => (l.trim() ? '    ' + l : '')).join('\n');
    return `${cIncludes(all, have).join('\n')}\n\nint main(void)\n{\n${inner}\n    return 0;\n}`;
  }

  /** [📖 이 코드 읽어보기]로 보낼 코드 */
  function fullCode(item, langId) {
    const c = cell(item, langId);
    if (!c || !c.code) return '';
    if (c.full) return c.full;
    const setup = item.setup && item.setup[langId];
    if (langId === 'c') return wrapC(c.code, setup);
    return (setup ? setup + '\n' : '') + c.code;
  }

  // 코드 읽기 카드 → 사전 항목 찾기 (언어별)
  const linkIndex = {};
  items.forEach((it) => Object.keys(it.links || {}).forEach((lg) => {
    linkIndex[lg] = linkIndex[lg] || new Map();
    it.links[lg].forEach((w) => { if (!linkIndex[lg].has(w)) linkIndex[lg].set(w, it.id); });
  }));
  /** 단어(토큰) → 사전 항목. 메모(주석)는 종류만 보고 연결해요. */
  function find(langId, tok) {
    if (!tok) return null;
    if (tok.cat === 'comment' && tok.role !== 'docstring') return byId.get('comment');
    if (tok.type === 'header') return byId.get('import'); // <stdio.h> 같은 공구함 이름
    const word = tok.type === 'directive' ? tok.word : tok.text;
    if (tok.cat === 'name') return null; // 내가 지은 이름은 사전에 없어요
    const id = linkIndex[langId] && linkIndex[langId].get(word);
    return id ? byId.get(id) : null;
  }

  /** 고른 언어들과 관련된 차이 포인트만. 하나도 없으면 전체. */
  function diffFor(item, langIds) {
    const all = item.diff || [];
    if (!langIds || !langIds.length) return all;
    const hit = all.filter((x) => x.langs.some((l) => langIds.includes(l)));
    return hit.length ? hit : all;
  }

  B.dictionary = { langs, cats, items, byId, cell, fullCode, wrapC, find, diffFor };
})(typeof window !== 'undefined' ? window : globalThis);

export const developerEnglishCards = Object.freeze([
  { id:'parameter', word:'parameter', meaning:'함수 정의에서 입력값을 받을 이름', plainEnglish:'a name in a function definition that receives a value', question:'double 함수에서 parameter는 어디일까?', example:'function double(value) {\n  return value * 2;\n}\ndouble(3);', choices:[['value: 함수 정의에서 입력을 받는 이름',true],['3: 함수를 부를 때 넣는 값',false],['2: 반환 결과를 만드는 숫자',false]], contrast:'argument는 호출할 때 실제로 넣는 값이에요.' },
  { id:'argument', word:'argument', meaning:'함수를 호출할 때 넣는 값', plainEnglish:'a value supplied when a function is called', question:'double(3)에서 argument는 어디일까?', example:'function double(value) {\n  return value * 2;\n}\ndouble(3);', choices:[['3: 호출할 때 넣는 값',true],['value: 함수 정의에서 입력을 받는 이름',false],['double: 함수의 이름',false]], contrast:'parameter는 함수 정의에 적은 입력 이름(value)이에요.' },
  { id:'return', word:'return', meaning:'함수의 결과를 호출한 곳으로 돌려주는 일', plainEnglish:'to send a function result back to its caller', question:'함수가 호출한 곳에 6을 돌려주는 코드는?', example:'function double(value) {\n  return value * 2;\n}', choices:[['return value * 2',true],['console.log(value * 2)',false],['value = value * 2',false]], contrast:'console.log는 보여 주고, return은 함수의 결과로 돌려줘요.' },
  { id:'callback', word:'callback', meaning:'다른 함수에 전달해 그 함수가 부르게 하는 함수', plainEnglish:'a function passed to other code to be called by it', question:'map에 전달한 화살표 함수는 무엇일까?', example:'const doubled = [2, 3].map(value => value * 2);', choices:[['map이 부르도록 전달한 함수',true],['배열의 첫 번째 값',false],['map이 반환한 배열',false]], contrast:'callback은 비동기라는 뜻이 아니에요. map은 callback을 바로, 동기적으로 부릅니다.' },
  { id:'scope', word:'scope', meaning:'이름을 사용할 수 있는 코드의 범위', plainEnglish:'the part of code where a name can be accessed', question:'여기서 secret을 사용할 수 있는 곳은?', example:'function makeMessage() {\n  const secret = "hi";\n  return secret;\n}\n// 이 바깥에서는 secret을 쓸 수 없음', choices:[['makeMessage 함수 안',true],['프로그램의 모든 곳',false],['함수를 호출한 다음 줄부터',false]], contrast:'scope는 변수가 전역인지 아닌지만 가리키는 말이 아니라 이름이 보이는 범위예요.' },
  { id:'property', word:'property', meaning:'객체에 이름과 함께 들어 있는 값', plainEnglish:'a named value stored on an object', question:'user 객체의 property는 무엇일까?', example:'const user = { name: "Jin" };\nuser.name;', choices:[['name',true],['user',false],['"Jin"만',false]], contrast:'name은 property 이름이고 "Jin"은 그 property의 값이에요.' },
  { id:'method', word:'method', meaning:'객체에 속한 함수', plainEnglish:'a function that belongs to an object', question:'배열의 method는 무엇일까?', example:'const items = [];\nitems.push("book");', choices:[['push',true],['items',false],['"book"',false]], contrast:'property는 객체 안의 이름 붙은 값 전체를 말하고 method는 그 값이 함수인 경우예요.' },
  { id:'reference', word:'reference', meaning:'객체 값을 가리키는 연결', plainEnglish:'a link that lets a variable refer to an object value', question:'alias를 바꿨을 때 original에도 보이는 이유는?', example:'const original = { score: 1 };\nconst alias = original;\nalias.score = 2;', choices:[['두 이름이 같은 객체를 가리킴',true],['객체가 자동으로 복제됨',false],['score가 전역 변수가 됨',false]], contrast:'객체를 변수에 대입했다고 내용 전체가 자동 복사되는 것은 아니에요.' },
  { id:'component', word:'component', meaning:'화면의 한 부분을 만드는 재사용 가능한 함수', plainEnglish:'a reusable function that describes part of a user interface', question:'Greeting은 어떤 역할일까?', example:'function Greeting({ name }) {\n  return <h1>Hello, {name}</h1>;\n}', choices:[['화면 일부를 만드는 component',true],['Greeting에 전달한 값',false],['화면 갱신을 기억하는 state',false]], contrast:'React component 이름은 보통 대문자로 시작해요.' },
  { id:'props', word:'props', meaning:'부모 component가 자식에게 전달하는 값', plainEnglish:'values passed from a parent component to a child', question:'Greeting이 전달받는 props는 무엇일까?', example:'function Greeting({ name }) {\n  return <h1>Hello, {name}</h1>;\n}\n<Greeting name="Jin" />', choices:[['name="Jin"으로 전달된 값',true],['Greeting이 반환하는 JSX',false],['화면의 현재 state',false]], contrast:'props는 매개변수처럼 component에 전달되는 입력이고, children도 props의 한 종류예요.' },
  { id:'state', word:'state', meaning:'component가 화면 사이에 기억하는 값', plainEnglish:'data a component remembers between renders', question:'버튼을 다시 그리게 하는 값은?', example:'const [count, setCount] = useState(0);', choices:[['state인 count',true],['일반 상수만',false],['component의 이름',false]], contrast:'state를 바꾸는 setter를 쓰면 React가 새 값으로 화면을 다시 그려요.' },
  { id:'children', word:'children', meaning:'component의 여는 태그와 닫는 태그 사이에 넣은 내용', plainEnglish:'content nested between a component’s opening and closing tags', question:'Card의 children은 무엇일까?', example:'<Card>여기에 넣은 내용</Card>', choices:[['여기에 넣은 내용',true],['Card 함수 이름',false],['Card가 받는 모든 props',false]], contrast:'function Card({ children })에서 children은 props에서 꺼낸 중첩 내용이에요.' },
  { id:'type', word:'type', meaning:'값이 어떤 모양이어야 하는지 알려 주는 약속', plainEnglish:'a description of the values a piece of code can use', question:'이 annotation이 말해 주는 것은?', example:'const age: number = 20;', choices:[['age에 number 값을 넣는다는 약속',true],['age를 실행할 때 숫자로 변환함',false],['age를 함수로 호출함',false]], contrast:'TypeScript 타입은 값을 실행 중 변환하지 않아요.' },
  { id:'inference', word:'type inference', meaning:'초깃값이나 문맥에서 타입을 알아내는 것', plainEnglish:'the compiler figuring out a type from the code around it', question:'타입 표기가 없어도 active의 타입을 아는 이유는?', example:'const active = true;', choices:[['초깃값 true로부터 boolean을 추론',true],['모든 값의 타입은 string이라서',false],['active가 함수라서',false]], contrast:'추론할 수 있는 곳마다 타입을 반복해서 적을 필요는 없어요.' },
  { id:'union', word:'union type', meaning:'정해 둔 여러 타입 중 하나가 될 수 있는 타입', plainEnglish:'a type that can be one of several allowed types', question:'이 값에 들어올 수 있는 것은?', example:'let id: string | number;', choices:[['string 또는 number',true],['string과 number를 동시에',false],['어떤 값이든 제한 없이',false]], contrast:'|는 두 타입을 동시에 가진다는 뜻이 아니라 둘 중 하나를 허용해요.' },
  { id:'generic', word:'generic', meaning:'여러 타입에 재사용할 수 있게 타입을 입력처럼 받는 방식', plainEnglish:'a reusable piece of code that works with a type supplied later', question:'여기서 T의 역할은?', example:'function identity<T>(value: T): T {\n  return value;\n}', choices:[['호출할 때 정해지는 타입 자리표시자',true],['항상 text를 뜻하는 예약어',false],['함수 실행 결과의 실제 값',false]], contrast:'identity(3)은 숫자를 받고 숫자를 돌려줘요. T는 그 타입을 이어 줍니다.' },
]);
const localDay = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = () => localDay(new Date());
const plusDays = count => { const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + count); return localDay(date); };
export function createDeveloperEnglish(storage, namespace = 'js-edu') {
  const key = `${namespace}:developer-english:v1`;
  let state = { version: 1, cards: {} };
  try { const value = JSON.parse(storage?.getItem(key) || 'null'); if (value?.version === 1 && value.cards && typeof value.cards === 'object') state = value; } catch { /* Start with a fresh local deck if the saved data is unavailable. */ }
  let queue = [], index = 0, correct = 0, answered = false;
  const save = () => { try { storage?.setItem(key, JSON.stringify(state)); } catch { /* The practice still works for this session without storage. */ } };
  return {
    start() {
      const date = today();
      const due = developerEnglishCards.filter(card => !state.cards[card.id] || state.cards[card.id].due <= date);
      queue = due.slice(0, 5); index = 0; correct = 0; answered = false;
      return { total: queue.length, card: queue[0] || null };
    },
    current() { return queue[index] || null; },
    get index() { return index; },
    get total() { return queue.length; },
    get correct() { return correct; },
    get answered() { return answered; },
    answer(optionIndex) {
      const card = queue[index]; if (!card || answered) return { correct: false, card };
      const ok = card.choices[optionIndex]?.[1] === true; answered = true; if (ok) correct++;
      const previous = state.cards[card.id] || { streak: 0 };
      const streak = ok ? previous.streak + 1 : 0;
      const interval = ok ? [1, 3, 7, 14][Math.min(streak - 1, 3)] : 1;
      state.cards[card.id] = { streak, due: plusDays(interval), seen: (previous.seen || 0) + 1, last: today() }; save();
      return { correct: ok, card, optionIndex };
    },
    next() { if (!answered) return false; index++; answered = false; return true; },
    score() { return { correct, total: queue.length }; },
  };
}

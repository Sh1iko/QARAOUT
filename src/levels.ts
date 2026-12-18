import {tr} from './i18n.ts'

export const TILE = 48
export type Point = { x:number, y:number }
export type Difficulty = 0 | 1 | 2
export const modes = [
  {
    get name(){return tr('Жеңіл','Легко','Easy')},
    get info(){return tr('1 дрон · Ұсталсаң, соңғы нүктеден жалғастырасың.', '1 дрон · Возврат к контрольной точке.', '1 drone · Retry from the last checkpoint.')},
    patrol:45, hunt:84, range:180, memory:2.8, charge:.7
  },
  {
    get name(){return tr('Қалыпты','Средне','Normal')},
    get info(){return tr('2 дрон · Жүгірген дыбысыңды естиді.', '2 дрона · Слышат, когда ты бежишь.', '2 drones · They hear you run.')},
    patrol:55, hunt:115, range:212, memory:4, charge:1
  },
  {
    get name(){return tr('Қиын','Сложно','Hard')},
    get info(){return tr('3 дрон · Ұсталсаң, деңгейді қайта бастайсың.', '3 дрона · Если поймают, начнёшь заново.', '3 drones · Get caught and restart the sector.')},
    patrol:67, hunt:139, range:241, memory:5.6, charge:1.55
  }
]

const control=(kk:string,ru:string,en:string)=>[tr('Диспетчер','Диспетчер','Control'),tr(kk,ru,en)]
const technician=(kk:string,ru:string,en:string)=>['{name}',tr(kk,ru,en)]

// P = start, X = exit, 123 = terminals, D = door, ~ = noisy floor,
// + = battery, * = optional log, abc = drone starting points.
export const levels = [
  {
    get name(){return tr('Генератор залы','Зал генераторов','Generator Hall')},
    get mission(){return tr('Үш генераторды іске қос','Запусти три генератора','Start all three generators')},
    get objective(){return Array<string>(3).fill(tr('Генераторды қос','Запусти генератор','Start generator'))},
    get reports(){return [
      tr('Жарық жанды. Қалған екі блокты тап.', 'Свет есть. Найди ещё два генератора.', 'Lights are on. Find the other two generators.'),
      tr('Орталық есік ашылды. Дронға жақындама.', 'Центральная дверь открыта. Держись подальше от дрона.', 'Central door open. Stay clear of the drone.'),
      tr('Қуат қалпына келді. Шлюзге бар!', 'Питание восстановлено. Беги к шлюзу!', 'Power restored. Get to the airlock!')
    ]},
    get intro(){return [
      control(
        '{name}, естіп тұрсың ба? Генераторлар тоқтап қалды. Үш блокты іске қосып, шлюзге жет.',
        '{name}, слышишь меня? Генераторы встали. Запусти все три и доберись до шлюза.',
        '{name}, do you copy? The generators are down. Restart all three and get to the airlock.'
      ),
      technician(
        'Байланыс бар. Дәлізде бірдеңе қозғалып жүр…',
        'Слышу. В коридоре что-то движется…',
        'Copy. Something’s moving in the corridor…'
      ),
      control(
        'Күзет дроны. Қызыл сәуледен аулақ жүр. Темір тордың үстінде жүгірсең, ол дыбысқа келеді.',
        'Это патрульный дрон. Не попадай под красный луч. Побежишь по решётке — он прилетит на шум.',
        'Patrol drone. Stay out of the red beam. Run across a metal grate and it’ll follow the sound.'
      )
    ]},
    map:[
      "###########################",
      "#......#.......#..........#",
      "#..1...#...+...#......3...#",
      "#......#..........###.....#",
      "###..#####...####.###...###",
      "#.........c..#............#",
      "#..##..~.....D...~....a...#",
      "#..##....##..#.....##.....#",
      "#........##..####..##....X#",
      "#....##.................###",
      "#....##..####..~..####....#",
      "#........#.....b...#......#",
      "#..P.....#..##.....#..*...#",
      "#....+...#..##..2.........#",
      "#......................+..#",
      "###########################"
    ],
    routes:[[[23,3],[16,3],[16,6],[24,6]], [[15,14],[10,11],[15,9]], [[3,5],[4,9],[9,5]]]
  },
  {
    get name(){return tr('Реактор зертханасы','Лаборатория реактора','Reactor Lab')},
    get mission(){return tr('Реакторды суыт та, жазбаны ал','Охлади реактор и забери запись','Cool the reactor and retrieve the recording')},
    get objective(){return [
      tr('Сорғыны қос','Включи насос','Start the pump'),
      tr('Қысымды түсір','Сбрось давление','Release pressure'),
      tr('Жазбаны ал','Забери запись','Get the recording')
    ]},
    get reports(){return [
      tr('Сорғы іске қосылды. Солтүстіктегі клапанды аш.', 'Насос работает. Открой клапан на севере.', 'Pump online. Open the valve to the north.'),
      tr('Қысым түсті. Архив есігі ашық.', 'Давление упало. Архив открыт.', 'Pressure down. The archive is open.'),
      tr('Апат жазбасы алынды. Мұнараға көтеріл.', 'Запись аварии у тебя. Поднимайся на вышку.', 'Incident recording secured. Head up to the tower.')
    ]},
    get intro(){return [
      control(
        '{name}, реактор қатты қызып тұр. Алдымен сорғыны іске қос. Содан кейін қысымды түсір.',
        '{name}, реактор перегревается. Сначала включи насос, потом сбрось давление.',
        '{name}, the reactor is overheating. Start the pump, then release the pressure.'
      ),
      technician(
        'Бу дәлізді жауып жатыр. Жазба қайда?',
        'Коридор заволокло паром. Где запись?',
        'The corridor’s filling with steam. Where’s the recording?'
      ),
      control(
        'Архивте. Қысым түскенде оның есігі ашылады. Картаны тексер.',
        'В архиве. Когда давление упадёт, дверь откроется. Сверься с картой.',
        'In the archive. The door will open when the pressure drops. Check your map.'
      )
    ]},
    map:[
      "###########################",
      "#.......#........#........#",
      "#.P.....#..2.....#...3....#",
      "#...##..#....##..#........#",
      "#...##..#....##..####D#####",
      "#.......~..a.....~........#",
      "###..###...#######...##...#",
      "#.....+#...#######...##...#",
      "#..##..#...#######......b.#",
      "#..##..#...#######..###...#",
      "#......~.............#....#",
      "#...c...##..###...~..#..X.#",
      "##..##..##..###..#...######",
      "#...##...........#....+...#",
      "#.1.....~..##....###..##..#",
      "#..........##..........*..#",
      "###########################"
    ],
    routes:[[[14,5],[10,8],[10,2]], [[24,5],[18,5],[18,10],[25,10]], [[2,11],[2,14],[7,14],[7,11]]]
  },
  {
    get name(){return tr('Байланыс мұнарасы','Вышка связи','Comms Tower')},
    get mission(){return tr('Антеннаны баптап, сигнал жібер','Настрой антенну и передай сигнал','Align the antenna and send the signal')},
    get objective(){return [
      tr('Релені қос','Включи реле','Activate relay'),
      tr('Антеннаны бағытта','Направь антенну','Align antenna'),
      tr('Сигнал жібер','Передай сигнал','Send signal')
    ]},
    get reports(){return [
      tr('Реле қосылды. Екінші терминалға бар.', 'Реле включено. Иди ко второму терминалу.', 'Relay online. Head to the second terminal.'),
      tr('Жиілік табылды. Енді хабар жібер.', 'Частота найдена. Передай сигнал.', 'Frequency locked. Send the signal.'),
      tr('Сигнал кетті! Дрондар осы жаққа келе жатыр. Шлюзге жүгір!', 'Сигнал ушёл! Дроны летят сюда. Беги к шлюзу!', 'Signal sent! Drones inbound. Run to the airlock!')
    ]},
    get intro(){return [
      control(
        '{name}, соңғы сектордасың. Релені қосып, антеннаны бағытта. Содан соң апат сигналын жібер.',
        '{name}, ты в последнем секторе. Включи реле, направь антенну и передай сигнал бедствия.',
        '{name}, you’re in the last sector. Activate the relay, align the antenna and send a distress signal.'
      ),
      technician(
        'Сигналды дрондар да ести ме?',
        'Дроны тоже засекут сигнал?',
        'Will the drones pick up the signal too?'
      ),
      control(
        'Иә. Алдымен шлюзге баратын жолды қарап ал. Сигналдан кейін бірден қозғал.',
        'Да. Сначала наметь путь к шлюзу. Как отправишь сигнал, сразу беги.',
        'Yes. Plan your route to the airlock first. The second you transmit, run.'
      )
    ]},
    map:[
      "#############################",
      "#.........#.......#.........#",
      "#..1..##..#..3....#..##..2..#",
      "#.....##..#..##...#..##.....#",
      "#..#......#..##...#......#..#",
      "#..###..~....D....~....###..#",
      "#.......##...#.....##.......#",
      "#####...##...#..a..##...#####",
      "#............#..............#",
      "#..##..###...###..###..###..#",
      "#..##...b.........#....###..#",
      "#......##..~..##..#..~...c..#",
      "#...+..##.....##..#.........#",
      "###..######.......#####..####",
      "#......*..#..P....#.......+.#",
      "#.........#.......#....X....#",
      "#############################"
    ],
    routes:[[[16,3],[11,2],[12,6],[16,8]],[[5,10],[6,5],[10,5],[10,10]],[[24,8],[22,5],[26,5],[26,11]]]
  }
]
export const center = (x:number, y:number):Point => ({x:(x+.5)*TILE, y:(y+.5)*TILE})
export const dist = (a:Point, b:Point) => Math.hypot(b.x-a.x,b.y-a.y)
export const toward = (a:Point,b:Point) => Math.atan2(b.y-a.y,b.x-a.x)
export const angleDiff = (a:number,b:number) => Math.atan2(Math.sin(a-b),Math.cos(a-b))

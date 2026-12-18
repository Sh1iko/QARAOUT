export type Language = 'kk'|'ru'|'en'
export let language:Language='kk'
export function setLanguage(choice:string|null){
  language=choice==='ru'||choice==='en'?choice:'kk'
}
export function tr(kk:string,ru:string,en:string){
  return language==='en'?en:language==='ru'?ru:kk
}

// Each row is Kazakh, Russian, English. Missing translations fail the build.
export const labels={
  language:['Тіл','Язык','Language'],
  station:['Арқа-07','Арка-07','Arqa-07'],
  complex:['Энергокешен','Энергокомплекс','Power complex'],
  tagline:['Тірі қалу операциясы','Операция «Выживание»','Operation Survival'],
  name:['Техниктің аты','Имя техника','Technician name'],
  namePrompt:['Атыңды жаз','Введи имя','Enter your name'],
  nameRequired:['Техниктің атын жаз.','Введи имя техника.','Enter the technician’s name.'],
  difficulty:['Қиындық деңгейі','Сложность','Difficulty'],
  start:['Ойынды бастау','Начать игру','Start game'],
  continue:['Жалғастыру','Продолжить','Continue'],
  choose:['Секторды таңдау','Выбор сектора','Select sector'],
  locked:['Жабық','Закрыто','Locked'],
  sound:['Дыбыс','Звук','Sound'],
  fullscreen:['Толық экран','Полный экран','Full screen'],
  controls:['Басқару','Управление','Controls'],
  about:['Ойын туралы','Об игре','About'],
  back:['Артқа','Назад','Back'],
  story:[
    'Энергокешендегі апаттан кейін байланыс үзілді. Қараңғы дәлізде жалғыз қалған техникке диспетчер рациямен жол сілтейді. Үш сектордан өтіп, сыртқа көмек сигналын жібер.',
    'Авария на станции оборвала связь с внешним миром. Ты один в тёмных коридорах. Диспетчер по рации поможет пройти три сектора и отправить сигнал бедствия.',
    'An accident has cut the station off from the outside world. You’re alone in the dark with only a radio link to Control. Get through all three sectors and send a distress signal.'
  ],
  saves:[
    'Жетондар, киімдер және ашылған секторлар осы құрылғыда техниктің атымен сақталады.',
    'Жетоны, куртки и открытые секторы сохраняются на этом устройстве под именем техника.',
    'Your tokens, jackets and unlocked sectors are saved on this device under your technician’s name.'
  ],
  music:['Мәзір әуені','Музыка в меню','Menu music'],
  fonts:['Қаріптер','Шрифты','Fonts'],
  guide:['Нұсқаулық','Инструкция','Field guide'],
  walk:['Жүру','Движение','Move'],
  mouse:['Тінтуір','Мышь','Mouse'],
  aim:['Шамды бағыттау','Направить фонарь','Aim flashlight'],
  sprintKey:['Shift немесе тінтуірдің оң батырмасы','Shift или правая кнопка мыши','Shift or right mouse button'],
  sprintHelp:['Жүріп келе жатып басып ұстасаң, жүгіресің','Удерживай при движении, чтобы бежать','Hold while moving to sprint'],
  interact:['Әрекет ету','Взаимодействие','Interact'],
  switchLight:['Шамды қосу / өшіру','Вкл. / выкл. фонарь','Toggle flashlight'],
  throwBeacon:['Дыбыс маягын лақтыру','Бросить звуковой маяк','Throw sound beacon'],
  replaceCell:['Батареяны ауыстыру','Заменить батарею','Replace battery'],
  map:['Карта','Карта','Map'],
  pause:['Кідірту','Пауза','Pause'],
  dialogue:['Диалогты жалғастыру','Продолжить диалог','Advance dialogue'],
  tips:[
    'Картадағы сары нысанаға жақындап, <b>E</b> бас. Қызыл сәуледен қашып, қабырғаның артына жасырын. Батарея мен журналды үстінен өтіп ал.',
    'Подойди к жёлтой отметке на карте и нажми <b>E</b>. Прячься от красного луча за стенами. Чтобы подобрать батарею или журнал, пройди по ним.',
    'Approach the yellow marker on the map and press <b>E</b>. Stay out of the red beam by hiding behind walls. Walk over batteries and logs to pick them up.'
  ],
  ok:['Түсінікті','Понятно','Got it'],
  gear:['Жабдық','Снаряжение','Equipment'],
  shop:['Дүкен','Магазин','Shop'],
  shopHint:[
    'Сектордан өткенде жетон аласың. Журнал үшін қосымша 15 жетон беріледі.',
    'Проходи секторы и получай жетоны. Найди журнал, чтобы получить ещё 15 жетонов.',
    'Complete a sector to earn tokens. Find its log for 15 extra tokens.'
  ],
  cell:['Қосалқы батарея','Запасная батарея','Spare battery'],
  cellInfo:['Шам қуатын толтырады','Заряжает фонарь','Recharges your flashlight'],
  beacon:['Дыбыс маягы','Звуковой маяк','Sound beacon'],
  beaconInfo:['Дронды басқа жаққа шақырады','Отвлекает дрон','Lures drones away'],
  jacket:['Техниктің күртешесі','Куртка техника','Technician jacket'],
  selected:['Таңдалды','Надето','Equipped'],
  equip:['Кию','Надеть','Equip'],
  noBattery:['Қосалқы батарея жоқ.','Нет запасной батареи.','No spare batteries.'],
  noBeacon:['Маяк жоқ. Дүкеннен алуға болады.','Нет маяков. Купи их в магазине.','No beacons left. Get more at the shop.'],
  next:['Келесі','Далее','Next'],
  begin:['Миссияны бастау','Начать миссию','Start mission'],
  touchHint:[
    'Сол жақтағы шеңбермен қозғал. Картадағы сары белгіні ізде.',
    'Двигайся с помощью джойстика слева. Ищи жёлтую отметку на карте.',
    'Move with the left joystick. Look for the yellow marker on the map.'
  ],
  controlsHint:[
    'WASD · жүру   /   Shift немесе оң батырма · жүгіру   /   E · әрекет   /   M · карта',
    'WASD · ходьба   /   Shift или ПКМ · бег   /   E · действие   /   M · карта',
    'WASD · move   /   Shift or right mouse · sprint   /   E · interact   /   M · map'
  ],
  sector:['Сектор','Сектор','Sector'],
  paused:['Үзіліс','Пауза','Paused'],
  resume:['Ойынды жалғастыру','Продолжить игру','Resume game'],
  menu:['Басты мәзір','Главное меню','Main menu'],
  lost:['Байланыс үзілді','Связь потеряна','Signal lost'],
  caught:['Дрон сені ұстады','Дрон тебя поймал','Drone caught you'],
  easyRetry:['Соңғы бақылау нүктесінен жалғастыр.','Продолжи с последней контрольной точки.','Resume from the last checkpoint.'],
  normalRetry:['Бастапқы нүктеге ораласың. Орындалған тапсырмалар сақталды.','Ты вернёшься к началу сектора. Выполненные задачи сохранены.','You’ll return to the start of the sector. Completed objectives are saved.'],
  hardRetry:['Осы секторды қайта өту керек.','Пройди этот сектор заново.','Restart this sector from the beginning.'],
  evade:['Қуғын кезінде бұрыштан бұрылып, дронның көру аймағынан шық.','Во время погони сверни за угол, чтобы дрон потерял тебя из виду.','During a chase, turn a corner to break the drone’s line of sight.'],
  retry:['Қайта сынау','Ещё раз','Try again'],
  received:['Сигнал қабылданды!','Сигнал принят!','Signal received!'],
  completed:['Сектор аяқталды','Сектор пройден','Sector complete'],
  time:['Уақыт','Время','Time'],
  log:['Журнал','Журнал','Log'],
  found:['Табылды','Найден','Found'],
  missing:['Табылмады','Не найден','Not found'],
  reward:['Барлық сыйақы','Награда','Total reward'],
  nextSector:['Келесі сектор','Следующий сектор','Next sector'],
  rescue:[
    ', даусыңды естідік. Құтқару тобы жолда. Станциядан шықтың!',
    ', мы тебя слышим! Ты за пределами станции. Спасатели уже в пути.',
    ', we hear you! You made it out of the station. The rescue team is on its way.'
  ],
  airlock:[', шлюз ашылды. Келесі бағыт — ',', шлюз открыт. Дальше — ', ', the airlock is open. Next stop — '],
  world:['Станцияның ойын алаңы','Игровое поле станции','Station play area'],
  openMap:['Картаны ашу','Открыть карту','Open map'],
  closeMap:['Картаны жабу','Закрыть карту','Close map'],
  mapTitle:['Сектор картасы','Карта сектора','Sector map'],
  you:['Сен','Ты','You'],
  target:['Нысана','Цель','Objective'],
  drone:['Дрон','Дрон','Drone'],
  exit:['Шлюз','Шлюз','Airlock'],
  close:['Жабу','Закрыть','Close'],
  off:['Сөнді','Выкл.','Off'],
  lamp:['Шам','Фонарь','Light'],
  lampOff:['Шам өшірулі','Фонарь выкл.','Light off'],
  lure:['Маяк','Маяк','Beacon'],
  power:['Қуат','Заряд','Battery'],
  run:['Жүгіру','Бег','Sprint'],
  chase:['Қуғын!','Погоня!','Chase!'],
  watch:['Сақ бол!','Осторожно!','Watch out!']
} as const satisfies Record<string,readonly [string,string,string]>

export type Label=keyof typeof labels
export function t(key:Label):string{
  const [kk,ru,en]=labels[key]
  return tr(kk,ru,en)
}

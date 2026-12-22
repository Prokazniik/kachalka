/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Exercise } from '../types';
// Illustrations: RepDB (https://repdb.co). The licence requires the visible link in the app footer.
import legCurlSeated from '@repdb/exercises/images/flat/seated-leg-curl-peak.webp';
import legCurl from '@repdb/exercises/images/flat/leg-curl-peak.webp';
import legExtension from '@repdb/exercises/images/flat/leg-extension-peak.webp';
import hyperextension from '@repdb/exercises/images/flat/back-extension-peak.webp';
import hackSquat from '@repdb/exercises/images/flat/hack-squat-peak.webp';
import bulgarianSquat from '@repdb/exercises/images/flat/bulgarian-split-squat-peak.webp';
import lunge from '@repdb/exercises/images/flat/lunge-peak.webp';
import squat from '@repdb/exercises/images/flat/squat-peak.webp';
import legPress from '@repdb/exercises/images/flat/leg-press-start.webp';
import hipThrust from '@repdb/exercises/images/flat/hip-thrust-peak.webp';
import calfRaise from '@repdb/exercises/images/flat/standing-calf-raise-peak.webp';
import hipAbduction from '@repdb/exercises/images/flat/hip-abduction-peak.webp';
import hipAdduction from '@repdb/exercises/images/flat/hip-adduction-peak.webp';
import romanianDeadlift from '@repdb/exercises/images/flat/romanian-deadlift-peak.webp';
import deadlift from '@repdb/exercises/images/flat/deadlift-start.webp';
import inclineDbPress from '@repdb/exercises/images/flat/incline-db-press-peak.webp';
import inclineBenchPress from '@repdb/exercises/images/flat/incline-bench-press-peak.webp';
import closeGripBench from '@repdb/exercises/images/flat/close-grip-bench-press-peak.webp';
import shoulderPressMachine from '@repdb/exercises/images/flat/machine-shoulder-press-peak.webp';
import seatedBarbellPress from '@repdb/exercises/images/flat/seated-barbell-overhead-press-peak.webp';
import dbShoulderPress from '@repdb/exercises/images/flat/dumbbell-shoulder-press-peak.webp';
import dbBenchPress from '@repdb/exercises/images/flat/db-bench-press-start.webp';
import chestMachine from '@repdb/exercises/images/flat/chest-press-machine-peak.webp';
import benchPress from '@repdb/exercises/images/flat/bench-press-start.webp';
import dips from '@repdb/exercises/images/flat/dips-peak.webp';
import pushUp from '@repdb/exercises/images/flat/push-up-peak.webp';
import reverseFlyMachine from '@repdb/exercises/images/flat/machine-reverse-fly-peak.webp';
import rearDeltFly from '@repdb/exercises/images/flat/rear-delt-fly-peak.webp';
import pecDeck from '@repdb/exercises/images/flat/machine-chest-fly-peak.webp';
import cableFly from '@repdb/exercises/images/flat/cable-fly-peak.webp';
import dbFly from '@repdb/exercises/images/flat/db-fly-peak.webp';
import frontRaise from '@repdb/exercises/images/flat/dumbbell-front-raise-peak.webp';
import lateralRaise from '@repdb/exercises/images/flat/lateral-raise-peak.webp';
import shrug from '@repdb/exercises/images/flat/shrug-peak.webp';
import uprightRow from '@repdb/exercises/images/flat/upright-row-peak.webp';
import facePull from '@repdb/exercises/images/flat/face-pull-peak.webp';
import straightArmPulldown from '@repdb/exercises/images/flat/straight-arm-pulldown-peak.webp';
import seatedRow from '@repdb/exercises/images/flat/seated-cable-row-peak.webp';
import tricepOverhead from '@repdb/exercises/images/flat/overhead-tricep-extension-peak.webp';
import skullCrusher from '@repdb/exercises/images/flat/skull-crusher-peak.webp';
import tricepPushdown from '@repdb/exercises/images/flat/tricep-pushdown-peak.webp';
import latPulldown from '@repdb/exercises/images/flat/lat-pulldown-peak.webp';
import pullUp from '@repdb/exercises/images/flat/pull-up-peak.webp';
import tbarRow from '@repdb/exercises/images/flat/t-bar-row-peak.webp';
import dbRow from '@repdb/exercises/images/flat/single-arm-db-row-peak.webp';
import barbellRow from '@repdb/exercises/images/flat/barbell-row-peak.webp';
import preacherCurl from '@repdb/exercises/images/flat/preacher-curl-peak.webp';
import hammerCurl from '@repdb/exercises/images/flat/hammer-curl-peak.webp';
import cableCurl from '@repdb/exercises/images/flat/cable-curl-peak.webp';
import ezCurl from '@repdb/exercises/images/flat/ez-bar-curl-peak.webp';
import dbCurl from '@repdb/exercises/images/flat/bicep-curl-peak.webp';
import barbellCurl from '@repdb/exercises/images/flat/barbell-curl-peak.webp';
import legRaise from '@repdb/exercises/images/flat/hanging-leg-raise-peak.webp';
import russianTwist from '@repdb/exercises/images/flat/russian-twist-peak.webp';
import cableCrunch from '@repdb/exercises/images/flat/cable-crunch-peak.webp';
import plank from '@repdb/exercises/images/flat/plank-main.webp';
import crunches from '@repdb/exercises/images/flat/crunches-peak.webp';

export const MUSCLE_GROUPS = ['Грудь', 'Спина', 'Ноги', 'Плечи', 'Руки', 'Пресс'] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export interface CatalogItem {
  key: string;
  group: MuscleGroup;
  name: string;
  description: string;
  weight: number;
  reps: number;
  sets: number;
  image: string;
  match: RegExp; // tested against the lower-cased exercise name with ё replaced by е
}

// Order matters: an exercise gets the first item whose `match` fits, so specific entries go first.
export const CATALOG: CatalogItem[] = [
  { key: 'leg_curl_seated', group: 'Ноги', name: 'Сгибание ног сидя', description: 'Задняя поверхность бедра. Спина прижата, сгибай ноги до конца, вверх отпускай плавно.', weight: 40, reps: 12, sets: 4, image: legCurlSeated, match: /(сгибан.*ног|бицепс.*бедр).*сидя/ },
  { key: 'leg_curl', group: 'Ноги', name: 'Бицепс бедра лёжа', description: 'Задняя поверхность бедра. Таз прижат к скамье, тяни валик к ягодицам без рывков.', weight: 40, reps: 12, sets: 4, image: legCurl, match: /бицепс[а-я]* бедр|сгибан[а-я]* (ног|голен)|leg curl/ },
  { key: 'leg_extension', group: 'Ноги', name: 'Разгибание ног', description: 'Передняя поверхность бедра. Выпрями ноги, задержись на секунду вверху, опускай медленно.', weight: 40, reps: 12, sets: 4, image: legExtension, match: /разгибан[а-я]* (ног|голен)|leg extension/ },
  { key: 'hyperextension', group: 'Спина', name: 'Гиперэкстензия', description: 'Поясница и ягодицы. Поднимайся до прямой линии корпуса, не переразгибай спину.', weight: 0, reps: 15, sets: 4, image: hyperextension, match: /гиперэкст|разгибан[а-я]* (спин|корпус)/ },
  { key: 'hack_squat', group: 'Ноги', name: 'Гакк-присед', description: 'Квадрицепс. Спина и таз прижаты к платформе, колени идут по линии носков.', weight: 60, reps: 12, sets: 4, image: hackSquat, match: /гак+|присед.*тренаж/ },
  { key: 'bulgarian_squat', group: 'Ноги', name: 'Болгарские выпады', description: 'Бёдра и ягодицы. Задняя нога на скамье, опускайся вертикально вниз.', weight: 10, reps: 10, sets: 4, image: bulgarianSquat, match: /болгар/ },
  { key: 'lunge', group: 'Ноги', name: 'Выпады', description: 'Бёдра и ягодицы. Широкий шаг, корпус ровный, колено задней ноги почти касается пола.', weight: 10, reps: 12, sets: 4, image: lunge, match: /выпад/ },
  { key: 'squat', group: 'Ноги', name: 'Приседания со штангой', description: 'Ноги и ягодицы. Спина ровная, таз назад, колени в сторону носков.', weight: 60, reps: 10, sets: 4, image: squat, match: /присед/ },
  { key: 'leg_press', group: 'Ноги', name: 'Жим ногами', description: 'Ноги целиком. Поясница прижата, колени вверху до конца не выпрямляй.', weight: 120, reps: 12, sets: 4, image: legPress, match: /жим[а-я]* ног|платформ|leg press/ },
  { key: 'hip_thrust', group: 'Ноги', name: 'Ягодичный мост', description: 'Ягодицы. Лопатки на скамье, поднимай таз до прямой линии и сожми ягодицы вверху.', weight: 60, reps: 12, sets: 4, image: hipThrust, match: /ягодич|мост/ },
  { key: 'calf_raise', group: 'Ноги', name: 'Подъём на носки', description: 'Икры. Полная амплитуда: растяни пятку вниз, поднимись максимально высоко.', weight: 50, reps: 15, sets: 4, image: calfRaise, match: /носк|икр|голен/ },
  { key: 'hip_abduction', group: 'Ноги', name: 'Разведение ног', description: 'Внешняя часть бедра и ягодицы. Разводи колени плавно, не бросай вес обратно.', weight: 40, reps: 15, sets: 4, image: hipAbduction, match: /(разведен|отведен)[а-я]* (ног|бедр)/ },
  { key: 'hip_adduction', group: 'Ноги', name: 'Сведение ног', description: 'Внутренняя часть бедра. Своди колени плавно, с паузой в конце.', weight: 40, reps: 15, sets: 4, image: hipAdduction, match: /(сведен|приведен)[а-я]* (ног|бедр)/ },
  { key: 'romanian_deadlift', group: 'Ноги', name: 'Румынская тяга', description: 'Задняя поверхность бедра. Таз назад, штанга скользит вдоль ног, спина прямая.', weight: 50, reps: 10, sets: 4, image: romanianDeadlift, match: /румын|мертв/ },
  { key: 'deadlift', group: 'Спина', name: 'Становая тяга', description: 'Спина и ноги. Штанга близко к голени, спина прямая, вставай за счёт ног.', weight: 70, reps: 8, sets: 4, image: deadlift, match: /станов|deadlift/ },
  { key: 'tricep_overhead', group: 'Руки', name: 'Французский жим стоя', description: 'Трицепс. Локти смотрят вверх и неподвижны, опускай гантель за голову.', weight: 12, reps: 12, sets: 4, image: tricepOverhead, match: /француз.*(сто|сид)|из.за голов.*триц|триц.*из.за голов/ },
  { key: 'skull_crusher', group: 'Руки', name: 'Французский жим лёжа', description: 'Трицепс. Локти неподвижны, опускай вес ко лбу.', weight: 20, reps: 12, sets: 4, image: skullCrusher, match: /француз/ },
  { key: 'incline_db_press', group: 'Грудь', name: 'Жим гантелей на наклонной', description: 'Верх груди. Скамья около 30°, опускай гантели к верху груди.', weight: 18, reps: 12, sets: 4, image: inclineDbPress, match: /(жим.*гантел.*накл|накл.*жим.*гантел|жим.*накл.*гантел)/ },
  { key: 'incline_bench_press', group: 'Грудь', name: 'Жим штанги на наклонной', description: 'Верх груди. Лопатки сведены, гриф опускай к верхней части груди.', weight: 40, reps: 10, sets: 4, image: inclineBenchPress, match: /жим.*накл|накл.*жим/ },
  { key: 'close_grip_bench', group: 'Руки', name: 'Жим узким хватом', description: 'Трицепс. Хват на ширине плеч, локти вдоль корпуса.', weight: 40, reps: 10, sets: 4, image: closeGripBench, match: /жим.*узк|узк.*жим/ },
  { key: 'shoulder_press_machine', group: 'Плечи', name: 'Жим на плечи в тренажёре', description: 'Плечи. Спина прижата, выжимай вверх без полного выпрямления локтей.', weight: 30, reps: 12, sets: 4, image: shoulderPressMachine, match: /(жим.*плеч|плеч.*жим).*тренаж/ },
  { key: 'seated_barbell_press', group: 'Плечи', name: 'Жим штанги сидя', description: 'Плечи. Пресс напряжён, поясницу не прогибай, штанга идёт строго вверх.', weight: 30, reps: 10, sets: 4, image: seatedBarbellPress, match: /жим.*штанг.*(сидя|стоя|голов|плеч)|армейск/ },
  { key: 'db_shoulder_press', group: 'Плечи', name: 'Жим гантелей вверх', description: 'Плечи. Локти чуть впереди корпуса, поднимай гантели над головой.', weight: 14, reps: 12, sets: 4, image: dbShoulderPress, match: /жим.*гантел.*(сидя|стоя|голов|плеч|вверх)|жим.*(плеч|арнольд|голов|сидя)/ },
  { key: 'db_bench_press', group: 'Грудь', name: 'Жим гантелей лёжа', description: 'Грудь и трицепс. Опускай гантели до уровня груди, локти под углом 45°.', weight: 20, reps: 12, sets: 4, image: dbBenchPress, match: /жим[а-я]* гантел/ },
  { key: 'chest_machine', group: 'Грудь', name: 'Жим в тренажёре', description: 'Грудь. Лопатки сведены и прижаты, рукояти на уровне середины груди.', weight: 40, reps: 12, sets: 4, image: chestMachine, match: /жим.*(тренаж|хаммер|хамер|от груди)/ },
  { key: 'bench_press', group: 'Грудь', name: 'Жим штанги лёжа', description: 'Грудь и трицепс. Лопатки сведены, ноги в пол, гриф касается низа груди.', weight: 50, reps: 10, sets: 4, image: benchPress, match: /жим.*(штанг|леж)|^жим$|bench/ },
  { key: 'dips', group: 'Грудь', name: 'Брусья', description: 'Грудь и трицепс. Опускайся до угла 90° в локтях, корпус чуть вперёд.', weight: 0, reps: 12, sets: 4, image: dips, match: /брус|отжим.*брус/ },
  { key: 'push_up', group: 'Грудь', name: 'Отжимания', description: 'Грудь и трицепс. Тело как доска, опускайся грудью почти до пола.', weight: 0, reps: 15, sets: 4, image: pushUp, match: /отжим/ },
  { key: 'reverse_fly_machine', group: 'Плечи', name: 'Обратная бабочка', description: 'Задние дельты. Лицом к спинке, разводи руки назад, плечи не поднимай.', weight: 25, reps: 15, sets: 4, image: reverseFlyMachine, match: /обратн.*бабоч|(задн[а-я]* дельт|обратн[а-я]* развод).*тренаж/ },
  { key: 'rear_delt_fly', group: 'Плечи', name: 'Разведение в наклоне', description: 'Задние дельты. Наклон с прямой спиной, локти чуть согнуты, разводи в стороны.', weight: 7, reps: 15, sets: 4, image: rearDeltFly, match: /развед[а-я]*.*накл|отвед[а-я]*.*накл|мах[а-я]*.*накл|задн[а-я]* дельт/ },
  { key: 'pec_deck', group: 'Грудь', name: 'Бабочка', description: 'Грудь. Своди руки перед собой по дуге, плечи опущены.', weight: 35, reps: 12, sets: 4, image: pecDeck, match: /бабоч|пек.?дек|свед[а-я]*.*тренаж/ },
  { key: 'cable_fly', group: 'Грудь', name: 'Сведение в кроссовере', description: 'Грудь. Локти чуть согнуты, своди рукояти перед собой с паузой.', weight: 12, reps: 15, sets: 4, image: cableFly, match: /крос+овер|свед[а-я]* рук/ },
  { key: 'db_fly', group: 'Грудь', name: 'Разводка гантелей лёжа', description: 'Грудь. Локти чуть согнуты, разводи по дуге до растяжения груди.', weight: 10, reps: 12, sets: 4, image: dbFly, match: /развод[а-я]*.*(леж|груд)|развед[а-я]*.*(леж|груд)|^развод[а-я]*( гантел[а-я]*)?$/ },
  { key: 'front_raise', group: 'Плечи', name: 'Подъём гантелей перед собой', description: 'Передние дельты. Поднимай до уровня плеч без раскачки.', weight: 7, reps: 12, sets: 4, image: frontRaise, match: /перед собой|фронтальн/ },
  { key: 'lateral_raise', group: 'Плечи', name: 'Отведение гантелей в стороны', description: 'Средние дельты. Веди локтями, поднимай до уровня плеч без раскачки.', weight: 7, reps: 12, sets: 4, image: lateralRaise, match: /в сторон|(отвед|развед|мах)[а-я]*.*гантел|^мах|средн[а-я]* дельт/ },
  { key: 'shrug', group: 'Спина', name: 'Шраги', description: 'Трапеция. Поднимай плечи строго вверх, не вращай ими.', weight: 40, reps: 15, sets: 4, image: shrug, match: /шраг|трапец/ },
  { key: 'upright_row', group: 'Плечи', name: 'Тяга к подбородку', description: 'Плечи и трапеция. Веди локти вверх, штанга близко к телу.', weight: 20, reps: 12, sets: 4, image: uprightRow, match: /подбород|протяж/ },
  { key: 'face_pull', group: 'Плечи', name: 'Тяга к лицу', description: 'Задние дельты. Тяни канат ко лбу, разводя кисти в стороны.', weight: 15, reps: 15, sets: 4, image: facePull, match: /к лицу|лиц[а-я]*$|face/ },
  { key: 'straight_arm_pulldown', group: 'Спина', name: 'Пуловер в блоке', description: 'Широчайшие. Прямыми руками веди рукоять к бёдрам, корпус неподвижен.', weight: 25, reps: 12, sets: 4, image: straightArmPulldown, match: /пул+овер|прям[а-я]* рук/ },
  { key: 'seated_row', group: 'Спина', name: 'Тяга блока горизонтальная', description: 'Середина спины. Тяни к поясу, своди лопатки, не откидывайся назад.', weight: 45, reps: 12, sets: 4, image: seatedRow, match: /горизонт|тяг[а-я]*.*(блок|троса).*(пояс|сидя|живот)|нижн[а-я]* блок/ },
  { key: 'tricep_pushdown', group: 'Руки', name: 'Трицепс на блоке', description: 'Трицепс. Локти прижаты к корпусу, разгибай руки до конца.', weight: 25, reps: 12, sets: 4, image: tricepPushdown, match: /триц|разгибан[а-я]* рук/ },
  { key: 'lat_pulldown', group: 'Спина', name: 'Тяга блока вертикальная', description: 'Широчайшие. Тяни к верху груди, веди локти вниз, без раскачки корпусом.', weight: 50, reps: 12, sets: 4, image: latPulldown, match: /вертик|верхн[а-я]* блок|тяг[а-я]*.*(к груди|за голов)|тяг[а-я]* блок/ },
  { key: 'pull_up', group: 'Спина', name: 'Подтягивания', description: 'Широчайшие и бицепс. Начинай с лопаток, тянись грудью к перекладине.', weight: 0, reps: 8, sets: 4, image: pullUp, match: /подтяг|гравитрон|турник/ },
  { key: 'tbar_row', group: 'Спина', name: 'Тяга Т-грифа', description: 'Толщина спины. Наклон с прямой спиной, тяни к животу.', weight: 30, reps: 12, sets: 4, image: tbarRow, match: /[тt].?(гриф|образн|bar)/ },
  { key: 'db_row', group: 'Спина', name: 'Тяга гантели в наклоне', description: 'Широчайшие. Опора на скамью, тяни гантель к поясу.', weight: 20, reps: 12, sets: 4, image: dbRow, match: /тяг[а-я]*.*гантел/ },
  { key: 'barbell_row', group: 'Спина', name: 'Тяга штанги в наклоне', description: 'Толщина спины. Спина прямая, тяни штангу к поясу.', weight: 40, reps: 10, sets: 4, image: barbellRow, match: /тяг[а-я]*.*(штанг|накл)/ },
  { key: 'preacher_curl', group: 'Руки', name: 'Бицепс на скамье Скотта', description: 'Бицепс. Руки плотно на подставке, внизу не выпрямляй до щелчка.', weight: 20, reps: 12, sets: 4, image: preacherCurl, match: /скот+|парт/ },
  { key: 'hammer_curl', group: 'Руки', name: 'Молотки', description: 'Бицепс и предплечье. Ладони друг к другу, локти прижаты.', weight: 12, reps: 12, sets: 4, image: hammerCurl, match: /молот/ },
  { key: 'cable_curl', group: 'Руки', name: 'Бицепс на блоке', description: 'Бицепс. Локти на месте, сгибай плавно и держи натяжение троса.', weight: 20, reps: 12, sets: 4, image: cableCurl, match: /бицепс.*(блок|кросс)/ },
  { key: 'ez_curl', group: 'Руки', name: 'Бицепс EZ', description: 'Бицепс с изогнутым грифом. Локти прижаты, корпус не раскачивай.', weight: 20, reps: 12, sets: 4, image: ezCurl, match: /(^|\s)(ez|ез|изогн[а-я]*)|z.?гриф/ },
  { key: 'db_curl', group: 'Руки', name: 'Бицепс с гантелями', description: 'Бицепс. Разворачивай ладони вверх, опускай медленно.', weight: 10, reps: 12, sets: 4, image: dbCurl, match: /(бицепс|сгибан).*гантел/ },
  { key: 'barbell_curl', group: 'Руки', name: 'Бицепс со штангой', description: 'Бицепс. Локти прижаты, корпус не раскачивай.', weight: 25, reps: 10, sets: 4, image: barbellCurl, match: /бицепс|сгибан[а-я]* рук/ },
  { key: 'leg_raise', group: 'Пресс', name: 'Подъём ног в висе', description: 'Низ пресса. Поднимай ноги за счёт пресса, без раскачки.', weight: 0, reps: 12, sets: 4, image: legRaise, match: /под(ъ|ь)ем[а-я]* (ног|колен)/ },
  { key: 'russian_twist', group: 'Пресс', name: 'Русские скручивания', description: 'Косые мышцы. Поворачивай корпус, а не только руки.', weight: 5, reps: 20, sets: 3, image: russianTwist, match: /русск|косы/ },
  { key: 'cable_crunch', group: 'Пресс', name: 'Скручивания на блоке', description: 'Пресс. Скругляй спину, тяни локти к бёдрам.', weight: 25, reps: 15, sets: 4, image: cableCrunch, match: /(скруч|пресс|молитв).*блок|молитв/ },
  { key: 'plank', group: 'Пресс', name: 'Планка', description: 'Пресс и корпус. Тело прямое, живот подтянут. В повторы пиши секунды.', weight: 0, reps: 60, sets: 3, image: plank, match: /планк/ },
  { key: 'crunches', group: 'Пресс', name: 'Скручивания', description: 'Пресс. Отрывай лопатки от пола, поясница прижата.', weight: 0, reps: 20, sets: 4, image: crunches, match: /скруч|пресс/ },
];

const LIBRARY_ID_PREFIX = 'ex_lib_';

// The Exercises sheet has no picture or description columns, so both are looked up by id or name.
export function findCatalogItem(exercise: { id?: string; name: string }): CatalogItem | undefined {
  if (exercise.id?.startsWith(LIBRARY_ID_PREFIX)) {
    const key = exercise.id.slice(LIBRARY_ID_PREFIX.length);
    const byId = CATALOG.find(item => item.key === key);
    if (byId) return byId;
  }
  const name = String(exercise.name).toLowerCase().replace(/ё/g, 'е').trim();
  return CATALOG.find(item => item.match.test(name));
}

const toExercise = (item: CatalogItem): Exercise => ({
  id: LIBRARY_ID_PREFIX + item.key,
  name: item.name,
  defaultWeight: item.weight,
  defaultReps: item.reps,
  defaultSets: item.sets,
  unit: 'кг',
});

export const LIBRARY_EXERCISES: Exercise[] = CATALOG.map(toExercise);

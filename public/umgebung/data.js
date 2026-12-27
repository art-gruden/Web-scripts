/* Усі джерела й плани розділу «Deutsch jeden Tag».
   Додати джерело: скопіюйте один рядок r({...}) у потрібній групі.
   id  унікальне коротке ім'я   n  назва   lv рівні: 'B1','B2','B2+'   k  тип
   d   опис   h  що робити   a  посилання [[напис, адреса]]   v  відео [[заголовок, адреса]] */
const yt = id => 'https://www.youtube.com/watch?v=' + id;
const ch = h => ['Канал на YouTube', 'https://www.youtube.com/@' + h];
const pod = (id, name) => [['Apple Podcasts', 'https://podcasts.apple.com/podcast/id' + id], ['Знайти в Spotify', 'https://open.spotify.com/search/' + encodeURIComponent(name)]];
const app = (id, name) => [['App Store', 'https://apps.apple.com/app/id' + id], ['Google Play', 'https://play.google.com/store/search?c=apps&q=' + encodeURIComponent(name)]];
const film = (id, name) => [['Де дивитися', 'https://www.justwatch.com/de/Suche?q=' + encodeURIComponent(name)], ['Трейлер', yt(id)]];

const PAGES = [
  ['index.html', 'Мій день', 'План на сьогодні: 15, 30 або 60 хвилин.'],
  ['youtube.html', 'YouTube', 'Канали для вивчення мови й канали, які дивляться самі німці. До більшості є відео, з якого почати.'],
  ['podcasts.html', 'Подкасти й аудіо', 'Повільні новини, розмови, подкасти для B2+ і безкоштовні аудіокниги.'],
  ['lesen.html', 'Читання', 'Новини простою мовою, статті з вправами, словник, книжки.'],
  ['filme-musik.html', 'Фільми й музика', 'Фільми за рівнем, безкоштовні медіатеки, пісні зі зрозумілим текстом.'],
  ['apps-spiele.html', 'Застосунки та ігри', 'Картки, граматика, розмова з носіями, ігри на одного й для компанії.'],
  ['beruf-pruefung.html', 'Робота й іспит', 'Офіційні Modelltests DTB B2 з аудіо, курс vhs B2 Beruf, відео про роботу.'],
  ['sprechen-schreiben.html', 'Говорити й писати', 'Випадкова тема з таймером: дві хвилини за, дві проти. Десять хвилин письма.'],
  ['alltagsdeutsch.html', 'Жива мова', 'Скорочення в мовленні, частки, ідіоми, чати, фальшиві друзі.']
];

const CATALOG = {
youtube: [
 { t:'Вчити німецьку', s:'Говорять до вас: чітко, з поясненнями', c:'--c-hoeren', r:[
  {id:'easygerman', n:'Easy German', lv:['B1','B2'], k:'Живі розмови', d:'Команда розпитує перехожих на вулиці. Люди перебивають, сміються, ковтають закінчення, тобто говорять як у житті. Субтитри одразу німецькою та англійською.',
   h:'Перші дві хвилини без субтитрів, потім з німецькими, потім знову без них. Англійський рядок закрийте смужкою паперу.', a:[ch('EasyGerman')],
   v:[['Munich, What Are You Doing Today?', yt('sw1QmNncWz4')],['A Daytrip to Greifswald in Slow German', yt('xwR7OV-obJ8')]]},
  {id:'marija', n:'Deutsch mit Marija', lv:['B1','B2'], k:'Іспити', d:'Канал цілком німецькою. Марія розбирає письмо, усну частину й формати Goethe, telc і TestDaF, строго й з гумором.',
   h:'Поставте відео на паузу після запитання й дайте свою відповідь уголос, лише тоді слухайте далі.', a:[ch('DeutschmitMarija')],
   v:[['Kannst du 1 Min spontan sprechen? | Deutsch B2', yt('k2YuIJmJ-dw')],['Sinn und Unsinn der Sprachniveaus A1 … C1', yt('qe2lp2DraNw')]]},
  {id:'benjamin', n:'Deutsch mit Benjamin', lv:['B1','B2'], k:'Вимова', d:'Спокійні пояснення про звуки, наголос і паузи. Є вправи на повторення за диктором (Shadowing).',
   h:'Одне відео на тиждень, але тричі. Запишіть себе на телефон на початку й наприкінці тижня.', a:[ch('DeutschMitBenjamin')],
   v:[['Aussprache von L und R – mit Shadowing', yt('Ss5LRsy9LYk')],['Wie man „sagen“ auf Deutsch ausspricht', yt('GbRHRak2GSY')]]},
  {id:'derdeutschlehrer', n:'Benjamin – Der Deutschlehrer', lv:['B1','B2'], k:'Лексика й іспит', d:'Інший Бенджамін: граматика, лексика та підготовка до іспитів, зокрема окреме відео про слова для B2 Beruf.',
   h:'Випишіть лише ті слова, яких не знаєте, і додайте їх у «Фрази тижня».', a:[ch('BenjaminDerDeutschlehrer')],
   v:[['B2-Beruf | Diesen Wortschatz musst du für die Prüfung kennen', yt('d7uVNcddfwE')],['Wer diesen Wortschatz kennt, hat B2-Niveau', yt('IhI32aiPQgQ')],['Hören B1 B2 | Benjamin spricht über sich', yt('2wA6wQCxy_I')]]},
  {id:'dwyt', n:'Deutsch lernen mit der DW', lv:['B1','B2'], k:'Серіали й уроки', d:'Канал Deutsche Welle: серіал Nicos Weg, серія Deutsch im Job про професії, новини з німецькими субтитрами.',
   h:'Дивіться плейлистом, як серіал: одна серія на день.', a:[ch('dwlearngerman')],
   v:[['Плейлист: Deutsch im Job – Profis gesucht (B1)', 'https://www.youtube.com/playlist?list=PLs7zUO7VPyJ4fu2GhmBhsgeC57FT1nUdH'],['Kurz und leicht, новини з субтитрами', yt('EQp2sLL84Jo')]]},
  {id:'rieke', n:'Deutsch mit Rieke', lv:['B2+'], k:'Лексика', d:'Для тих, хто вже на B2 і хоче звучати природніше: різниця між близькими словами, стиль письма, розмовні вирази.',
   h:'Беріть одне слово з відео й складіть із ним три власні речення.', a:[ch('deutschmitrieke')]},
  {id:'yourteacher', n:'YourGermanTeacher', lv:['B1'], k:'Граматика', d:'Короткі відео про пари дієслів і типові помилки. Рівень написано на обкладинці. Пояснення англійською.',
   h:'Коли щойно помилилися в якійсь темі, знайдіть її на каналі.', a:[ch('YourGermanTeacher')]},
  {id:'fuereuch', n:'Deutsch für Euch', lv:['B1'], k:'Граматика', d:'Граматика з гумором і порівняння Німеччини зі США. Частина відео англійською.',
   h:'Добре підходить, коли підручник не пояснив зрозуміло.', a:[ch('DeutschFuerEuch')]}
 ]},
 { t:'Дивитися як німці', s:'Звичайні канали для німецької аудиторії', c:'--c-lesen', r:[
  {id:'mrwissen', n:'MrWissen2go', lv:['B2','B2+'], k:'Політика й суспільство', d:'Мірко Дротшман пояснює новини чітко й без поспіху. Часто розкладає тему на «за» та «проти», а це готовий матеріал для Forumsbeitrag.',
   h:'Випишіть один аргумент за й один проти. Перекажіть обидва вголос.', a:[ch('MrWissen2go')],
   v:[['Böllern verbieten? Das spricht dafür – und das dagegen!', yt('bGD7uLrwyLw')]]},
  {id:'kurzgesagt', n:'Dinge Erklärt – Kurzgesagt', lv:['B2'], k:'Наука', d:'Анімація про космос, тіло й техніку. Дикторська вимова дуже чиста, є субтитри.',
   h:'Ті самі ролики є англійською. Складну тему подивіться спершу там, а потім німецькою.', a:[ch('KurzgesagtDE')],
   v:[['Das Fett Problem', yt('1agiqlf3YIk')],['Das wahnsinnigste Bauprojekt der Geschichte', yt('VAk-uyM8c0U')]]},
  {id:'maus', n:'Die Maus', lv:['B1'], k:'Як це зроблено', d:'Дитяча передача WDR про те, як роблять рейки, морозиво чи дріжджі. Речення короткі, а Passiv і технічні слова чути в кожному випуску.',
   h:'Подивіться й опишіть процес у п’яти реченнях: Zuerst wird … Danach wird …', a:[ch('diemaus')],
   v:[['Wie werden Bahnschienen hergestellt?', yt('u-dpI05SlUw')],['Wie wird Eis am Stiel gemacht?', yt('f2og3VIeytE')]]},
  {id:'quarks', n:'Quarks', lv:['B2'], k:'Побут і наука', d:'Погода, здоров’я, їжа, енергія. Відповіді на запитання, які ставлять собі всі.',
   h:'Перед переглядом скажіть уголос, що самі думаєте про тему. Потім порівняйте.', a:[ch('Quarks')],
   v:[['Polarwirbel-Kollaps: Kommt der Eis-Winter?', yt('SjCDHgrSOcY')]]},
  {id:'terraxplore', n:'Terra Xplore', lv:['B2'], k:'Психологія', d:'Леон Віндшайд розповідає, чому ми боїмося, сумуємо за минулим і змінюємося.',
   h:'Гарні теми для Smalltalk. Візьміть одну думку на наступну розмову.', a:[ch('TerraXplore')],
   v:[['Wieso lieben wir Nostalgie?', yt('Gp61FBfceSU')]]},
  {id:'100sek', n:'100SekundenPhysik', lv:['B2'], k:'Фізика', d:'Дуже короткі відео з малюнками. Темп швидкий.',
   h:'Перший раз на швидкості 0,75, другий на звичайній.', a:[ch('100SekundenPhysik')],
   v:[['Die absurde Methode, die Verlust zu Gewinn macht', yt('pPo4tOFs1jw')]]},
  {id:'studyflix', n:'Studyflix', lv:['B2','B2+'], k:'Економіка й техніка', d:'Пояснення для студентів і Azubis: бухгалтерія, економіка, техніка. Багато слів, які трапляються і на роботі.',
   h:'Оберіть тему, яку знаєте зі своєї професії. Зміст знайомий, увага йде на мову.', a:[ch('studyflix')],
   v:[['Soll und Haben', yt('hAuYK7khwOs')]]},
  {id:'schmidt', n:'Lehrerschmidt', lv:['B1'], k:'Математика', d:'Директор школи пояснює дроби й відсотки повільно й дуже спокійно.',
   h:'Повторюйте числа вголос: на них у Hören найлегше втратити бал.', a:[ch('lehrerschmidt')],
   v:[['Bruchrechnen – ganz einfach erklärt', yt('2MvyITxrU-g')]]}
 ]}
],

podcasts: [
 { t:'Повільно й чітко', s:'З цього починають день', c:'--c-hoeren', r:[
  {id:'lgn', n:'Langsam gesprochene Nachrichten', lv:['B2'], k:'Новини DW, у будні', d:'Справжні новини, прочитані повільно. На сайті лежить повний текст.',
   h:'Прослухайте без тексту, прочитайте, прослухайте ще раз. На одну новину йде вісім хвилин.', a:[['Сайт DW','https://learngerman.dw.com/de/langsam-gesprochene-nachrichten/s-60040332'],...pod(282930329,'Langsam Gesprochene Nachrichten')]},
  {id:'slowgerman', n:'Slow German', lv:['B1','B2'], k:'Життя в Німеччині', d:'Аннік Рубенс із Мюнхена розповідає про свята, звички й правила. Спокійний темп, до випусків є тексти.',
   h:'Перекажіть випуск за одну хвилину, не дивлячись у текст.', a:pod(1085828103,'Slow German')},
  {id:'topthemapod', n:'Top-Thema mit Vokabeln', lv:['B1'], k:'DW', d:'Коротка історія на актуальну тему зі словничком.',
   h:'Слухайте в дорозі, а вдома зробіть вправи до цього ж тексту.', a:[['Сайт DW','https://learngerman.dw.com/de/top-thema/s-55861562'],...pod(282932005,'Top-Thema mit Vokabeln')]},
  {id:'nleichtpod', n:'Nachrichtenleicht', lv:['B1'], k:'Einfache Sprache', d:'Deutschlandfunk переказує новини короткими реченнями. Складні слова пояснюють одразу.',
   h:'Почніть звідси, якщо новини DW поки зашвидкі.', a:[['Сайт','https://www.nachrichtenleicht.de/'],...pod(1456279684,'Nachrichtenleicht')]},
  {id:'tseinfach', n:'tagesschau in Einfacher Sprache', lv:['B1'], k:'Новини у будні', d:'Головні події дня без канцеляриту, є відео й аудіо.',
   h:'Подивіться ввечері тут, а потім ту саму тему у звичайній tagesschau.', a:[['Відео','https://www.tagesschau.de/multimedia/sendung/tagesschau_in_einfacher_sprache'],...pod(1751870805,'tagesschau in Einfacher Sprache')]}
 ]},
 { t:'Розмови для тих, хто вчить мову', s:'Говорять у нормальному темпі, але пам’ятають про вас', c:'--c-sprechen', r:[
  {id:'easypod', n:'Easy German Podcast', lv:['B1','B2'], k:'Розмова', d:'Карі й Мануель говорять про життя, мову й те, що їх дратує. Незнайомі слова пояснюють по ходу.',
   h:'Запишіть одну фразу з випуску. За рік це понад сто живих фраз.', a:pod(1482297423,'Easy German')},
  {id:'14min', n:'14 Minuten', lv:['B1','B2'], k:'Щоденна порція', d:'Патрік і Ян роблять короткі випуски для Fortgeschrittene. Рівно на дорогу до роботи.',
   h:'Зв’яжіть подкаст із маршрутом: сіли в транспорт, увімкнули.', a:pod(1622000957,'14 Minuten Deutsch')},
  {id:'adg', n:'Auf Deutsch gesagt!', lv:['B2'], k:'Вирази й гості', d:'Робін розбирає сталі вирази й запрошує гостей. Багато природної розмовної мови.',
   h:'Візьміть один вираз і вживіть його того ж дня в розмові або повідомленні.', a:pod(1455018378,'Auf Deutsch gesagt')},
  {id:'geplapper', n:'Deutsches Geplapper', lv:['B2','B2+'], k:'Діалоги', d:'Розмови з жартами й сленгом, без адаптації.',
   h:'Не зупиняйте. Мета лише одна: зрозуміти, про що йдеться.', a:pod(1561952829,'Deutsches Geplapper')},
  {id:'expertly', n:'ExpertlyGerman', lv:['B1'], k:'Повторення вголос', d:'Короткі уроки, у яких ви повторюєте за диктором.',
   h:'Слухайте там, де можна говорити вголос: на прогулянці чи в авто.', a:pod(1523869822,'ExpertlyGerman')},
  {id:'dpod', n:'Deutsch Podcast', lv:['B1','B2'], k:'Слова й побут', d:'Дві ведучі обговорюють слова та буденні теми за кавою.',
   h:'Добре йде під приготування їжі.', a:pod(1515008420,'Deutsch Podcast Deutsch lernen')},
  {id:'uplevel', n:'Uplevel Your German', lv:['B1','B2'], k:'Плато середнього рівня', d:'Для тих, хто застряг між B1 і B2 і не бачить руху.',
   h:'Оберіть випуск за своєю слабкою темою, а не за датою.', a:pod(1719601201,'Uplevel Your German')},
  {id:'alltagsdeutsch', n:'Alltagsdeutsch', lv:['B2','B2+'], k:'Репортажі DW', d:'Як німці працюють, їдять і сперечаються. Репортажі з живими голосами.',
   h:'Слухайте, як різні люди говорять про одне й те саме.', a:pod(282933246,'Alltagsdeutsch DW')}
 ]},
 { t:'Без знижок на рівень', s:'Для B2 і вище. Половини розуміння на початку достатньо', c:'--c-lesen', r:[
  {id:'wasjetzt', n:'Was jetzt?', lv:['B2+'], k:'Новини DIE ZEIT', d:'Короткі випуски вранці та ввечері.',
   h:'Після того як прочитали новини простою мовою: тему ви вже знаєте.', a:pod(1279335230,'Was jetzt? ZEIT')},
  {id:'gadg', n:'Geschichten aus der Geschichte', lv:['B2+'], k:'Історія', d:'Два історики по черзі розповідають один одному випадки з минулого. Живий діалог і багато Präteritum та Perfekt.',
   h:'Добре підходить для довгої дороги чи прибирання.', a:pod(1044844618,'Geschichten aus der Geschichte')},
  {id:'lage', n:'Lage der Nation', lv:['B2+'], k:'Політика, щотижня', d:'Розбір політичного тижня в Німеччині. Довгі випуски, зате поділені на теми.',
   h:'Слухайте один розділ, а не весь випуск.', a:pod(1092957894,'Lage der Nation')}
 ]},
 { t:'Аудіокниги й радіоп’єси', s:'Чверть години на день', c:'--c-schreiben', r:[
  {id:'vorleser', n:'vorleser.net', lv:['B2'], k:'Безкоштовні аудіокниги', d:'Близько 800 безкоштовних записів із професійними дикторами: класика, казки, детективи. Є тексти на чверть години.',
   h:'Почніть із короткого. Дослухана казка дає більше, ніж покинутий роман.', a:[['Відкрити сайт','https://www.vorleser.net/']]},
  {id:'ardsounds', n:'ARD Sounds', lv:['B2','B2+'], k:'Радіо й Hörspiele', d:'Подкасти, радіоп’єси й детективи громадського радіо. Раніше називалося ARD Audiothek.',
   h:'Шукайте за словами Hörspiel, Krimi, Hörbuch.', a:app(1224607890,'ARD Sounds')},
  {id:'librivox', n:'LibriVox', lv:['B2'], k:'Книги без авторських прав', d:'Старі книжки читають добровольці, файли можна завантажити. Мова місцями застаріла, голоси різні.',
   h:'У каталозі оберіть Language, потім German.', a:[['Відкрити каталог','https://librivox.org/']]},
  {id:'hbprinz', n:'Der kleine Prinz', lv:['B1'], k:'Перша аудіокнига', d:'Коротка, а сюжет ви вже знаєте, тож уся увага йде на мову.',
   h:'Розділ із текстом перед очима, потім той самий розділ на прогулянці.', a:[['Apple Books','https://books.apple.com/audiobook/id1425676361']]},
  {id:'hbgrimm', n:'Märchen der Brüder Grimm', lv:['B1'], k:'Казки', d:'Фрази повторюються, тому запам’ятовуються самі. Гарне тренування Präteritum.',
   h:'Одна казка на тиждень, перекажіть її в Perfekt.', a:[['Apple Books','https://books.apple.com/audiobook/id1714629055']]},
  {id:'hbmomo', n:'Momo', lv:['B1','B2'], k:'Міхаель Енде', d:'Дівчинка проти сірих панів, які крадуть у людей час.',
   h:'Наступна після «Маленького принца».', a:[['Apple Books','https://books.apple.com/audiobook/id1500529583']]},
  {id:'hbpotter', n:'Harry Potter und der Stein der Weisen', lv:['B2'], k:'Дж. К. Ролінґ', d:'Довга історія, яку легко слухати, бо події відомі наперед.',
   h:'Слухайте ту частину, яку найкраще пам’ятаєте.', a:[['Apple Books','https://books.apple.com/audiobook/id1442189567']]}
 ]}
],

lesen: [
 { t:'Новини й статті', s:'Один текст на день', c:'--c-lesen', r:[
  {id:'nleicht', n:'nachrichtenleicht.de', lv:['B1'], k:'Новини простою мовою', d:'Короткі речення, один факт у рядку, власний словник Wörter-Buch. Тексти для дорослих, їх можна й прослухати.',
   h:'Зробіть сайт стартовою сторінкою браузера. У нього є й канал у WhatsApp.', a:[['Відкрити сайт','https://www.nachrichtenleicht.de/']]},
  {id:'topthema', n:'Top-Thema', lv:['B1'], k:'DW: текст, аудіо, вправи', d:'Статті про суспільство, науку й німецькі звички з вправами на слова та граматику.',
   h:'Одна стаття на тиждень: прочитали, прослухали, розв’язали.', a:[['Відкрити Top-Thema','https://learngerman.dw.com/de/top-thema/s-55861562']]},
  {id:'klexikon', n:'Klexikon', lv:['B1'], k:'Енциклопедія', d:'Понад 3500 статей, написаних для школярів. Нормальні слова, короткі речення, без реклами.',
   h:'Читайте про те, що любите: техніку, фотографію, космос.', a:[['Відкрити Klexikon','https://klexikon.zum.de/']]},
  {id:'linguar', n:'Lingua.com', lv:['B1','B2'], k:'Тексти й аудіо із запитаннями', d:'Прочитали або прослухали, відповіли, одразу бачите помилки. Безкоштовна лише частина архіву.',
   h:'Розв’язуйте з таймером: формат нагадує іспит.', a:[['Читання','https://lingua.com/german/reading/'],['Аудіювання','https://lingua.com/german/listening/']]},
  {id:'dfd', n:'Deutsch für dich', lv:['B1','B2'], k:'Goethe-Institut', d:'Понад 270 безкоштовних вправ на читання, слухання, лексику й граматику, з поділом за рівнями.',
   h:'Відфільтруйте B1 або B2 і беріть одну вправу на вечір.', a:[['Відкрити вправи','https://www.goethe.de/prj/dfd/de/home.cfm'],['Усі матеріали Goethe','https://www.goethe.de/de/spr/ueb.html']]}
 ]},
 { t:'Словник і вправи', s:'Коли слово зупинило', c:'--c-schreiben', r:[
  {id:'dwds', n:'DWDS', lv:['B1','B2'], k:'Тлумачний словник', d:'Значення, артикль, множина, вимова й приклади з газет і книжок. Пояснення німецькою.',
   h:'Спершу прочитайте німецьке пояснення, і лише потім шукайте переклад.', a:[['Відкрити DWDS','https://www.dwds.de/'],['Список слів B1','https://www.dwds.de/lemma/wortschatz-goethe-zertifikat/B1']]},
  {id:'schubert', n:'Schubert-Verlag', lv:['B1','B2'], k:'Онлайн-вправи', d:'Сотні завдань до розділів підручника Erkundungen: відмінювання, модальні дієслова, слова за темами. Сайт старий, зате все працює.',
   h:'Оберіть тему, у якій помилилися сьогодні.', a:[['Вправи B2','https://www.schubert-verlag.de/aufgaben/uebungen_b2/b2_erkund_uebungen_index.htm'],['Усі рівні','https://www.schubert-verlag.de/aufgaben/index.htm']]}
 ]},
 { t:'Книжки', s:'Дві сторінки на день, і за три місяці книжка прочитана', c:'--c-sprechen', r:[
  {id:'bprinz', n:'Der kleine Prinz', lv:['B1'], k:'Сент-Екзюпері', d:'Тонка, з короткими фразами й знайомим сюжетом. Найкраща перша книжка.',
   h:'Підкреслюйте олівцем, словник відкривайте лише в кінці сторінки.', a:[['Apple Books','https://books.apple.com/book/id909867268']]},
  {id:'bshort', n:'Short Stories in German', lv:['B1'], k:'Оллі Річардс', d:'Історії для тих, хто вчить мову, з підсумком і запитаннями. Пояснення англійською.',
   h:'Якщо «Маленький принц» поки важкий.', a:[['Apple Books','https://books.apple.com/book/id1335609505']]},
  {id:'btschick', n:'Tschick', lv:['B1','B2'], k:'Вольфганг Геррндорф', d:'Два підлітки, вкрадена «Нива» й літо. Живий сленг, багато діалогів. Є і фільм.',
   h:'Спочатку розділ книжки, потім та сама сцена у фільмі.', a:[['Apple Books','https://books.apple.com/book/id419816131']]},
  {id:'bkaenguru', n:'Die Känguru-Chroniken', lv:['B2'], k:'Марк-Уве Клінг', d:'Автор живе з кенгуру-комуністом. Розділи дуже короткі, гумор побутовий і політичний.',
   h:'Один розділ, доки закипає чайник.', a:[['Apple Books','https://books.apple.com/book/id432500798']]},
  {id:'bvorleser', n:'Der Vorleser', lv:['B2'], k:'Бернгард Шлінк', d:'Історія про провину й мовчання після війни. Мова проста й точна, тема важка.',
   h:'Добра книжка для розмови в Sprechclub.', a:[['Apple Books','https://books.apple.com/book/id539970549']]},
  {id:'bwesten', n:'Im Westen nichts Neues', lv:['B2'], k:'Еріх Марія Ремарк', d:'Перша світова очима вчорашніх школярів. Короткі речення, важкий зміст про війну.',
   h:'Беріть, лише якщо зараз готові до такої теми.', a:[['Apple Books','https://books.apple.com/book/id825335295']]}
 ]}
],

'filme-musik': [
 { t:'Фільми для B1', s:'Німецькі субтитри, решта мов вимкнена', c:'--c-hoeren', r:[
  {id:'flenin', n:'Good Bye, Lenin!', lv:['B1'], k:'2003', d:'Син приховує від мами, що НДР більше немає. Смішно, щемко й багато берлінського побуту.', h:'Після фільму поясніть у трьох реченнях, чому він обманював.', a:film('bznjeEx98uM','Good Bye Lenin')},
  {id:'flola', n:'Lola rennt', lv:['B1'], k:'1998', d:'Одна й та сама історія тричі, щоразу з іншим кінцем. Слів мало, багато повторів.', h:'Потренуйте Konjunktiv II: Was wäre passiert, wenn …?', a:film('uXelB5g5WGU','Lola rennt')},
  {id:'fgoehte', n:'Fack ju Göhte', lv:['B1','B2'], k:'2013', d:'Злодій випадково стає вчителем. Шкільний сленг у кожній репліці.', h:'Записуйте сленг, але не вживайте його з начальником.', a:film('Gya42LVSU4k','Fack ju Göhte')},
  {id:'falmanya', n:'Almanya – Willkommen in Deutschland', lv:['B1'], k:'2011', d:'Турецька родина отримує німецькі паспорти. Тепла комедія про те, як приживаються в новій країні.', h:'Що з цього знайоме вам? Дві хвилини вголос.', a:film('1symyME8TdE','Almanya Willkommen in Deutschland')},
  {id:'ftuerkisch', n:'Türkisch für Anfänger', lv:['B1'], k:'Серіал і фільм', d:'Німкеня й турок стають однією родиною. Школа, сварки, кохання й буденна мова.', h:'Серія на вечір зручніша, ніж цілий фільм.', a:film('bhPZqBj5SfU','Türkisch für Anfänger')}
 ]},
 { t:'Фільми для B2', s:'Більше суперечок і довші діалоги', c:'--c-lesen', r:[
  {id:'ftschick', n:'Tschick', lv:['B2'], k:'2016', d:'Екранізація роману: двоє підлітків тікають на вкраденій «Ниві».', h:'Поєднайте з книжкою зі сторінки «Читання».', a:film('l_kEfmsJxTw','Tschick')},
  {id:'fwelle', n:'Die Welle', lv:['B2'], k:'2008', d:'Учитель проводить експеримент про диктатуру, і той виходить з-під контролю. Багато аргументів і дискусій.', h:'Захистіть учителя дві хвилини, потім звинуватьте його.', a:film('qkztDM5ukbw','Die Welle')},
  {id:'fleben', n:'Das Leben der Anderen', lv:['B2'], k:'2006', d:'Офіцер Штазі прослуховує чужу квартиру. Тихий фільм із чіткою мовою.', h:'Зверніть увагу на офіційний стиль: він близький до листів з установ.', a:film('J3DsLPq884M','Das Leben der Anderen')}
 ]},
 { t:'Де дивитися безкоштовно', s:'Частину відео показують лише в Німеччині', c:'--c-schreiben', r:[
  {id:'ard', n:'ARD Mediathek', lv:['B1','B2'], k:'Медіатека', d:'Tatort, серіали, документальні фільми. Майже скрізь є субтитри.', h:'Увімкніть «UT» (Untertitel) і шукайте за темою, яка вам цікава.', a:[['Відкрити','https://www.ardmediathek.de/'],...app(981496660,'ARD Mediathek')]},
  {id:'zdf', n:'ZDF', lv:['B1','B2'], k:'Медіатека', d:'Детективи, серіали й дитячі новини logo!, які чудово підходять для B1.', h:'Почніть із logo!: ті самі новини, але пояснюють дітям.', a:[['Відкрити','https://www.zdf.de/'],...app(437025413,'ZDF')]},
  {id:'arte', n:'ARTE', lv:['B2'], k:'Документальні фільми', d:'Кіно, концерти й документалістика про Європу. Стане в пригоді й тим, хто любить фотографію та подорожі.', h:'Обирайте фільми на 25–30 хвилин.', a:[['Відкрити','https://www.arte.tv/de/'],...app(405028510,'ARTE Mediathek')]}
 ]},
 { t:'Пісні', s:'Одна на тиждень: послухати, прочитати текст, заспівати приспів', c:'--c-sprechen', r:[
  {id:'sluft', n:'Nena: 99 Luftballons', lv:['B1'], k:'1983', d:'Довга розповідь про минуле.', h:'Знайдіть усі дієслова в Präteritum.', a:[['Слухати',yt('Fpu5a0Bl8eY')]]},
  {id:'sgiesinger', n:'Max Giesinger: 80 Millionen', lv:['B1'], k:'2016', d:'Як двоє знайшлися серед вісімдесяти мільйонів.', h:'Перекажіть зміст двома реченнями.', a:[['Слухати',yt('uC08L4xxjNM')]]},
  {id:'soft', n:'AnnenMayKantereit: Oft gefragt', lv:['B1'], k:'2015', d:'Пісня для батька. Прості слова, хрипкий голос.', h:'Добра для перших спроб записати текст на слух.', a:[['Слухати',yt('TxZMfufRJfo')]]},
  {id:'smensch', n:'Herbert Grönemeyer: Mensch', lv:['B1'], k:'2002', d:'Її знає вся країна. Вимова нечітка, тож тренування справжнє.', h:'Спершу слухайте, потім читайте текст.', a:[['Слухати',yt('kWbN3-6o3WQ')]]},
  {id:'saufuns', n:'Andreas Bourani: Auf uns', lv:['B1'], k:'2014', d:'Тост за своїх людей.', h:'Зверніть увагу на auf + Akkusativ у тостах: Auf euch! Auf die Freundschaft!', a:[['Слухати',yt('k9EYjn5f_nE')]]},
  {id:'stage', n:'Die Toten Hosen: Tage wie diese', lv:['B1'], k:'2012', d:'Стадіонний гімн, який співають хором.', h:'Приспів легко вивчити за вечір.', a:[['Слухати',yt('j09hpp3AxIE')]]},
  {id:'shaus', n:'Peter Fox: Haus am See', lv:['B1','B2'], k:'2008', d:'Мрія про дім біля озера. Берлінська вимова.', h:'Ловіть проковтнуті закінчення.', a:[['Слухати',yt('YN2YT23x6J0')]]},
  {id:'schoere', n:'Mark Forster: Chöre', lv:['B1'], k:'2016', d:'Бадьора й проста.', h:'Послухайте, як ставлять запитання з warum і wovor.', a:[['Слухати',yt('1il3RFk5Okw')]]},
  {id:'swelt', n:'Tim Bendzko: Nur noch kurz die Welt retten', lv:['B1'], k:'2011', d:'Про людину, яка завжди зайнята. Лексика офісу й пошти.', h:'Складіть власну відмовку в тому ж стилі.', a:[['Слухати',yt('4BAKb2p450Q')]]},
  {id:'sdenkmal', n:'Wir sind Helden: Denkmal', lv:['B2'], k:'2003', d:'Кохання, пам’ятник і бажання його зруйнувати.', h:'Поясніть метафору своїми словами.', a:[['Слухати',yt('aC872j2-PDw')]]},
  {id:'lingoclip', n:'LingoClip', lv:['B1','B2'], k:'Застосунок', d:'Грає пісня, а ви вставляєте пропущені слова. Помилилися, рядок повториться.', h:'П’ятнична вправа замість підручника.', a:app(1192698323,'LingoClip')}
 ]}
],

'apps-spiele': [
 { t:'Слова й граматика', s:'По одному застосунку на задачу', c:'--c-schreiben', r:[
  {id:'vocab', n:'Наш тренажер /vocab', lv:['B1','B2'], k:'На цьому сайті', d:'Словник B1–B2 з інтервальним повторенням. Прогрес окремий на кожному пристрої.', h:'Щодня 5–10 хвилин, краще в той самий час.', a:[['Відкрити /vocab','/vocab']]},
  {id:'grammatisch', n:'Grammatisch', lv:['B1','B2'], k:'Граматика', d:'Тисячі коротких вправ, розкладених за темами й рівнями. Помилки пояснює одразу.', h:'Одна тема на тиждень. Для B2 є також наші <a href="../grammatik-aktiv/index.html">тренажери Grammatik aktiv</a>.', a:app(1163927830,'Grammatisch Deutsch lernen')},
  {id:'derdiedas', n:'Der Die Das', lv:['B1'], k:'Артиклі', d:'Рід, множина й відмінювання тисяч іменників. Працює без інтернету.', h:'Відкривайте щоразу, коли сумніваєтеся в артиклі.', a:app(548055880,'Der Die Das Nomen')},
  {id:'anki', n:'Anki', lv:['B1','B2'], k:'Картки', d:'Найгнучкіша програма для власних карток. На комп’ютері й Android безкоштовна, на iPhone платна.', h:'Потрібна, якщо хочете картки зі звуком і картинками. Для самих слів вистачить /vocab.', a:[['Завантажити','https://apps.ankiweb.net/'],['Колода Goethe B1 (рос.)','https://ankiweb.net/shared/info/583700008']]},
  {id:'clozemaster', n:'Clozemaster', lv:['B1','B2'], k:'Слова в реченні', d:'Речення з пропуском, куди треба вставити слово. Близько до Sprachbausteine.', h:'Двадцять речень на день.', a:app(1149199075,'Clozemaster')},
  {id:'readle', n:'Readle', lv:['B1','B2'], k:'Короткі історії', d:'Тексти з озвученням за рівнями: натиснули на слово, отримали переклад. Частина платна.', h:'Замість стрічки соцмереж у черзі.', a:app(1483552317,'Readle')},
  {id:'lingq', n:'LingQ', lv:['B2'], k:'Власні тексти', d:'Додаєте будь-яку статтю чи відео, незнайомі слова підсвічуються. Безкоштовна версія обмежена.', h:'Спробуйте з робочим текстом за своєю професією.', a:app(379385811,'LingQ')}
 ]},
 { t:'Говорити з людьми', s:'Те, чого не дасть жодна картка', c:'--c-sprechen', r:[
  {id:'seedlang', n:'Seedlang', lv:['B1','B2'], k:'Мовлення', d:'Зроблено разом з Easy German: живі люди вимовляють фразу, ви записуєте себе й порівнюєте.', h:'П’ять фраз уголос щоранку.', a:app(1521550965,'Seedlang')},
  {id:'tandem', n:'Tandem', lv:['B1','B2'], k:'Мовний обмін', d:'Ви допомагаєте з українською чи російською, вам допомагають з німецькою.', h:'Одразу домовтеся про тему й час: 15 хвилин німецькою, 15 вашою.', a:app(959001619,'Tandem Sprachaustausch')},
  {id:'hellotalk', n:'HelloTalk', lv:['B1','B2'], k:'Чат із виправленнями', d:'Носії мови виправляють помилки прямо в повідомленні.', h:'Опублікуйте свій десятихвилинний текст і попросіть виправити.', a:app(557130558,'HelloTalk')}
 ]},
 { t:'Ігри', s:'Для днів, коли вчитися не хочеться', c:'--c-hoeren', r:[
  {id:'voortle', n:'Voortle', lv:['B1','B2'], k:'На одного', d:'Німецький Wordle: п’ять літер, шість спроб.', h:'Одна гра до ранкової кави.', a:app(1606691646,'Voortle')},
  {id:'4bilder', n:'4 Bilder 1 Wort', lv:['B1'], k:'На одного', d:'Чотири картинки, одне спільне слово. Мозок шукає його одразу німецькою.', h:'Назвіть слово разом з артиклем.', a:app(595098366,'4 Bilder 1 Wort')},
  {id:'kreuz', n:'Kreuzworträtsel Pur', lv:['B2'], k:'На одного', d:'Справжні кросворди для німців. Багато синонімів.', h:'Не знаєте відповідь, подивіться її й запишіть синонім.', a:app(1217364250,'Kreuzworträtsel Pur')},
  {id:'skribbl', n:'skribbl.io', lv:['B1','B2'], k:'Компанія, у браузері', d:'Один малює, решта вгадує. У своїй кімнаті можна додати власні слова.', h:'Оберіть мову German і вставте слова тижня.', a:[['Грати','https://skribbl.io/']]},
  {id:'codenames', n:'Codenames', lv:['B2'], k:'Компанія, у браузері', d:'Одне слово-підказка на кілька карток. Тренує асоціації й пояснення.', h:'Гарна гра для Sprechclub, найкраще від чотирьох гравців.', a:[['Грати онлайн','https://www.codenamesgame.com/play-online']]},
  {id:'slf', n:'Stadt Land Fluss', lv:['B1'], k:'Компанія', d:'Місто, країна, річка на одну літеру. Гра, яку німці знають з дитинства.', h:'Досить паперу й ручки. Додайте колонки Beruf і Ausrede.', a:app(687877464,'Stadt Land Fluss')},
  {id:'geoguessr', n:'GeoGuessr', lv:['B1','B2'], k:'На одного', d:'Вгадуєте місце за вулицею. Частково безкоштовна.', h:'Оберіть карту Німеччини й читайте вивіски вголос.', a:app(1049876497,'GeoGuessr')}
 ]}
],

'beruf-pruefung': [
 { t:'Офіційні пробні тести DTB B2', s:'Безкоштовно, від тих, хто робить іспит', c:'--accent', r:[
  {id:'bamf', n:'BAMF: Modelltest DTB B2', lv:['B2'], k:'PDF і аудіо', d:'Übungstest 1, він же офіційний Modelltest: завдання в PDF і окремі аудіо до всіх частин Hören.', h:'Зробіть за годинником і без телефона. Це ваша точка відліку.', a:[['Відкрити сторінку','https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Berufsbezsprachf-ESF-BAMF/BSK-Konzepte/b2-modelltest-bsk.html?nn=282388']]},
  {id:'telc2', n:'telc: Übungstest 2', lv:['B2'], k:'PDF', d:'Другий варіант у форматі справжнього іспиту.', h:'Залиште на останні два тижні перед іспитом.', a:[['Завантажити PDF','https://shop.telc.net/media/catalog/product/file/5/0/5015-b00-020101_bib.pdf'],['Сторінка іспиту','https://www.telc.net/sprachpruefungen/deutsch/dtb-deutsch-test-fuer-den-beruf/deutsch-test-fuer-den-beruf-b2/']]},
  {id:'eb500', n:'Einfach besser! 500: Übungstest', lv:['B2'], k:'PDF', d:'Ще один повний тест DTB B2, з підручника telc.', h:'Добре розбити на частини: одна частина Lesen за вечір.', a:[['Завантажити PDF','https://cdn.telc.net/fileadmin/user_upload/Downloads_Verlag/Einfach_besser_100_400_500/Zwischentests_Uebungstests/Einfach_besser_500_Uebungstest_Deutsch_Test_fuer_den_Beruf_B2.pdf'],['Усі матеріали telc','https://www.telc.net/lehrmaterialien/downloadbereich/']]},
  {id:'unsere', n:'Тренажери на цьому сайті', lv:['B2'], k:'Автоперевірка', d:'Повні варіанти з таймером і підрахунком балів, Sprachbausteine, Hören з треками.', h:'Одна частина на день замість цілого тесту раз на місяць.', a:[['Усі частини','../telc_B2_Beruf_Trainer.html'],['Тест 160201','../telc_B2_Test_160201.html'],['Sprachbausteine','../Sprachbausteine_Teil1_Trainer.html']]}
 ]},
 { t:'Курси й вправи для роботи', s:'Безкоштовно, можна вчитися самостійно', c:'--c-schreiben', r:[
  {id:'vhs', n:'vhs-Lernportal: B2-Deutschkurs Beruf', lv:['B2'], k:'Повний курс', d:'Курс народних університетів для тих, хто має B1: спілкування на роботі, Weiterbildung, Bewerbung. Є сценарії й тести, а також застосунок.', h:'Одна Lerneinheit на день. Потрібна безкоштовна реєстрація.', a:[['B2 Beruf','https://b2-beruf.vhs-lernportal.de/'],['A2–B1 Beruf','https://a2-b1-beruf.vhs-lernportal.de/']]},
  {id:'goethejob', n:'Goethe: Deutsch am Arbeitsplatz', lv:['B1','B2'], k:'Вправи', d:'Розмови з колегами, телефон, листи клієнтам, Sie чи du, документи для Bewerbung.', h:'Почніть із ситуації, яка чекає на вас цього тижня.', a:[['Загальні вправи','https://www.goethe.de/de/spr/ueb/daa/all.html'],['Arbeit & Beruf','https://www.goethe.de/ins/de/de/kur/ueb/aub.html']]},
  {id:'nicosweg', n:'Nicos Weg B1', lv:['B1'], k:'Серіал DW', d:'Третя частина серіалу: пошук роботи, консультація, пунктуальність, планування часу. Після кожної серії є вправи.', h:'Подивіться кілька серій поспіль, а вправи зробіть до найскладнішої.', a:[['Відкрити курс','https://learngerman.dw.com/de/nicos-weg/c-36519718']]}
 ]},
 { t:'Відео про роботу', s:'Фрази, які можна вжити завтра', c:'--c-sprechen', r:[
  {id:'dwjob', n:'DW: Deutsch im Job', lv:['B1'], k:'Плейлист', d:'Серія про професії: інструменти, колеги, безпека на робочому місці.', h:'Оберіть галузь, близьку до вашої.', a:[['Плейлист','https://www.youtube.com/playlist?list=PLs7zUO7VPyJ4fu2GhmBhsgeC57FT1nUdH']], v:[['Bauhandwerk 1/7 | Einstieg', yt('dNjK6EeJBT4')]]},
  {id:'pausen', n:'Фрази для пауз на нараді', lv:['B1','B2'], k:'Deutsch mit Benjamin', d:'Чотири речення, які дають час подумати й не мовчати.', h:'Вивчіть два з них. Вони рятують і в Sprechen Teil 3.', a:[['Дивитися',yt('y-CCdP5D9Ok')]]},
  {id:'praes', n:'Презентація перед колегами', lv:['B2'], k:'Лексика', d:'Слова й Redemittel для професійної доповіді.', h:'Випишіть десять фраз і вставте їх у свою Präsentation для Teil 1.', a:[['Дивитися',yt('ZDNA4pu8JP4')],['Redemittel B1–C1',yt('nIfh_HjaAaw')]]},
  {id:'telcpraes', n:'telc B2: Präsentation', lv:['B2'], k:'Dein Sprachcoach', d:'Структура, фрази й час для усної частини telc Deutsch B2. Це загальний B2, не DTB, але принцип той самий.', h:'Порівняйте зі структурою DTB Teil 1.', a:[['Дивитися',yt('MEG1ppOhksM')]]},
  {id:'hoer25', n:'B2 Hören: тести з розв’язками', lv:['B2'], k:'Deutsch Mit Anna', d:'Плейлист для тренування Hören у форматах telc і DTB.', h:'Слухайте один раз, як на іспиті, і лише потім перевіряйте.', a:[['Плейлист','https://www.youtube.com/playlist?list=PLQbMVdEsgag23JJIruFKR18Z0B8PupDyo']]}
 ]}
]
};

/* План: day[0] = понеділок. x: 1 = входить у 15 хв, 2 = +15, 3 = +30.  s: 0 ранок, 1 дорога, 2 перерва, 3 вечір */
const VOC = ['Слова в /vocab', '/vocab', 'Спершу картки на повторення, потім нові'];
const WEEK = [
 { n:'Новини', t:[
  {x:1,s:0,m:8, t:['Langsam gesprochene Nachrichten','podcasts.html#lgn','Одна новина: послухати, прочитати, ще раз послухати']},
  {x:1,s:3,m:7, t:VOC},
  {x:2,s:1,m:15,t:['14 Minuten','podcasts.html#14min','Один випуск у дорозі']},
  {x:3,s:2,m:10,t:['nachrichtenleicht','lesen.html#nleicht','Прочитати одну новину й переказати трьома реченнями']},
  {x:3,s:3,m:20,t:['Easy German у три заходи','youtube.html#easygerman','Без субтитрів, з німецькими, знову без']} ]},
 { n:'Говорити', t:[
  {x:1,s:0,m:5, t:['П’ять рядків живої мови','alltagsdeutsch.html','Прочитати вголос, двічі']},
  {x:1,s:3,m:10,t:VOC},
  {x:2,s:1,m:15,t:['Auf Deutsch gesagt!','podcasts.html#adg','Забрати один вираз і вжити його сьогодні']},
  {x:3,s:2,m:10,t:['Вимова з Benjamin','youtube.html#benjamin','Повторювати за диктором, записати себе']},
  {x:3,s:3,m:20,t:['Чотири хвилини вголос','sprechen-schreiben.html#sprechen','Чотири теми поспіль: дві хвилини за, дві проти']} ]},
 { n:'Читати', t:[
  {x:1,s:0,m:8, t:['tagesschau in Einfacher Sprache','podcasts.html#tseinfach','Випуск до кави']},
  {x:1,s:3,m:7, t:VOC},
  {x:2,s:2,m:15,t:['Top-Thema','lesen.html#topthema','Прочитати й прослухати одну статтю']},
  {x:3,s:1,m:15,t:['Easy German Podcast','podcasts.html#easypod','Частина випуску, одна фраза в список']},
  {x:3,s:3,m:15,t:['Вправи до Top-Thema','lesen.html#topthema','До тієї самої статті']} ]},
 { n:'Робота', t:[
  {x:1,s:0,m:8, t:['Slow German','podcasts.html#slowgerman','Перша половина випуску']},
  {x:1,s:3,m:7, t:VOC},
  {x:2,s:2,m:15,t:['vhs B2 Beruf','beruf-pruefung.html#vhs','Одна Lerneinheit']},
  {x:3,s:1,m:15,t:['Deutsches Geplapper','podcasts.html#geplapper','Не зупиняти, ловити тему']},
  {x:3,s:3,m:15,t:['Sprachbausteine','../Sprachbausteine_Teil1_Trainer.html','Одна серія в екзаменаційному режимі']} ]},
 { n:'Писати', t:[
  {x:1,s:0,m:5, t:['Пісня тижня','filme-musik.html#sluft','Послухати й заспівати приспів']},
  {x:1,s:3,m:10,t:VOC},
  {x:2,s:3,m:15,t:['Десять хвилин письма','sprechen-schreiben.html#schreiben','І п’ять хвилин на перевірку дієслів']},
  {x:3,s:1,m:10,t:['Was jetzt?','podcasts.html#wasjetzt','Один короткий випуск, половини досить']},
  {x:3,s:2,m:20,t:['MrWissen2go','youtube.html#mrwissen','Аргумент за й аргумент проти письмово']} ]},
 { n:'Кіно', t:[
  {x:1,s:0,m:8, t:['Відео для цікавості','youtube.html#kurzgesagt','Kurzgesagt, Quarks або Die Maus']},
  {x:1,s:2,m:7, t:VOC},
  {x:2,s:2,m:15,t:['Фрази тижня в /vocab','#phrases','Скопіювати список, імпортувати, повторити вголос']},
  {x:3,s:3,m:30,t:['Фільм із німецькими субтитрами','filme-musik.html','Перші тридцять хвилин, решта за бажанням']} ]},
 { n:'Спокійно', t:[
  {x:1,s:0,m:10,t:['Подкаст для душі','podcasts.html','Будь-який, аби подобався']},
  {x:1,s:3,m:5, t:['Коротко в /vocab','/vocab','Лише повторення, без нових слів']},
  {x:2,s:3,m:15,t:['Тиждень уголос','sprechen-schreiben.html#sprechen','Розкажіть, що було за тиждень. Perfekt і зв’язки dann, deshalb, trotzdem']},
  {x:3,s:1,m:15,t:['Аудіокнига на прогулянці','podcasts.html#vorleser','Розділ або одна казка']},
  {x:3,s:2,m:15,t:['Книжка','lesen.html#bprinz','Дві-три сторінки з олівцем']} ]}
];

const SETUP = [
 ['Перемкнути телефон на німецьку','Меню ви й так знаєте напам’ять, а слова побачите десятки разів на день.'],
 ['Увімкнути на YouTube німецькі субтитри','І підписатися на три канали, не більше.'],
 ['Зробити окремий профіль або плейлист «Deutsch»','Тоді YouTube сам почне пропонувати німецькі відео.'],
 ['Додати два подкасти в застосунок','Один повільний, один розмовний, з автозавантаженням.'],
 ['Поставити nachrichtenleicht.de стартовою сторінкою','Перша вкладка дня одразу німецькою.'],
 ['Винести /vocab на головний екран','На місце застосунку, який відкриваєте не думаючи.'],
 ['Перемкнути навігатор і серіали на німецьку','Голос у картах, аудіо та субтитри у стримінгу.'],
 ['Записатися до міської бібліотеки','Зазвичай разом із квитком дають доступ до Onleihe: книжки й аудіокниги в телефоні.'],
 ['Домовитися з однією людиною про розмову раз на тиждень','Sprechclub, сусід, колега або партнер у Tandem.']
];

const TALK = { B1:[
 'Sollte man in einer neuen Stadt zuerst eine Wohnung oder zuerst Freunde suchen?','Ist es besser, früh aufzustehen oder lange zu schlafen?','Sollte man Nachbarn persönlich kennen?','Kann man ohne Auto auf dem Land leben?','Einkaufen: im Laden oder online?','Ist es unhöflich, beim Essen aufs Handy zu schauen?','Sollte man im Urlaub arbeiten, wenn der Chef fragt?','Lernt man eine Sprache besser allein oder in der Gruppe?','Braucht eine Familie einen Fernseher?','Sollten Hunde ins Café mitkommen dürfen?','Ist Bargeld noch nötig?','Reisen: geplant oder spontan?'
 ], B2:[
 'Sollte die Vier-Tage-Woche für alle eingeführt werden?','Darf ein Arbeitgeber verlangen, dass man auch abends erreichbar ist?','Sollten Städte Autos aus dem Zentrum verbannen?','Macht künstliche Intelligenz das Sprachenlernen überflüssig?','Sollte ehrenamtliche Arbeit bei der Rente zählen?','Ist es sinnvoll, Kinder schon im Kindergarten zweisprachig zu erziehen?','Sollten Flüge teurer sein als Bahnfahrten?','Darf man Fotos von fremden Menschen auf der Straße machen?','Sollte der öffentliche Nahverkehr kostenlos sein?','Ist ständige Weiterbildung eine Chance oder eine Belastung?','Sollten Firmen das Gehalt aller Mitarbeitenden offenlegen?','Braucht man heute noch gedruckte Bücher?'
 ]};
const WRITE = { B1:[
 'Beschreiben Sie Ihren Weg zur Arbeit oder zum Einkaufen. Was sehen, hören und riechen Sie?','Schreiben Sie einer Freundin, warum Sie gestern nicht gekommen sind.','Mein erster Tag in Deutschland: Was war anders als erwartet?','Der Schlüssel passte nicht mehr ins Schloss. Erzählen Sie weiter.','Beschreiben Sie einen Menschen, ohne Aussehen und Alter zu nennen.','Ein Nachbar hört jeden Abend laut Musik. Schreiben Sie ihm eine freundliche Nachricht.','Was haben Sie diese Woche gelernt, das nichts mit Deutsch zu tun hat?','Erklären Sie ein Gericht aus Ihrer Heimat für jemanden, der nicht kochen kann.'
 ], B2:[
 'Ihr Paket kam beschädigt an, und der Kundendienst antwortet nicht. Beschweren Sie sich höflich, aber bestimmt.','Ihre Firma will die Kaffeeküche abschaffen. Schreiben Sie einen Forumsbeitrag.','Was würden Sie ändern, wenn Sie einen Monat lang Bürgermeister wären?','Fassen Sie ein Video oder einen Podcast von heute für einen Kollegen zusammen.','Schreiben Sie eine Beschwerde an Ihren inneren Schweinehund, im offiziellen Stil.','Ein Kunde wartet seit zwei Wochen auf seine Lieferung. Entschuldigen Sie sich und bieten Sie eine Lösung an.','Die Stadt in hundert Jahren: Schreiben Sie eine Zeitungsmeldung aus der Zukunft.','Pro und Contra: Sollte man Kollegen duzen? Kommen Sie zu einem klaren Schluss.'
 ]};
const FRAME = [
 ['Meinung','Ich bin der Ansicht, dass …','думка'],['Grund','Der wichtigste Grund dafür ist, dass …','причина'],['Beispiel','Das sieht man zum Beispiel daran, dass …','приклад'],['Gegenseite','Natürlich kann man dagegen sagen, dass …','інша сторона'],['Antwort','Trotzdem überwiegen für mich die Vorteile, weil …','відповідь'],['Schluss','Aus diesem Grund sollte man …','висновок']];
const WCHECK = ['У головному реченні дієслово на другому місці','Після weil, dass, wenn, obwohl дієслово в кінці','Іменники з великої літери й мають артикль','Час не стрибає між Präsens і Präteritum','Не більше двох речень поспіль починаються з Ich','Є хоча б три зв’язки: deshalb, trotzdem, außerdem, danach','Прочитано вголос без запинки'];

const TABLES = [
 { t:'Як це звучить насправді', s:'Скорочення в розмові. У листах так не пишуть', h:['Чути','Повна форма','Приклад'], sec:1, r:[
  ['haste','hast du','Haste kurz Zeit?'],['kannste','kannst du','Kannste mir helfen?'],['isses','ist es','Wie spät isses?'],['gibt’s','gibt es','Was gibt’s Neues?'],['aufm','auf dem','Der Schlüssel liegt aufm Tisch.'],['’ne / ’n','eine / ein','Ich brauch ’ne Pause.'],['nix','nichts','Macht nix!'],['ma','mal','Guck ma!'],['ham','haben','Wir ham noch Zeit.'],['nich','nicht','Weiß ich nich.']]},
 { t:'Маленькі слова', s:'Модальні частки: зміст той самий, тон інший', h:['Слово','Що додає','Приклад'], sec:1, r:[
  ['doch','заперечує заперечення: «та ні ж, так!»','Du kommst nicht mit? – Doch!'],['mal','робить прохання м’якшим','Kannst du mal schauen?'],['ja','«ви ж і самі знаєте»','Das ist ja nichts Neues.'],['halt / eben','«так уже є, нічого не вдієш»','Dann warten wir halt.'],['eigentlich','«взагалі-то», часто перед «але»','Eigentlich wollte ich gehen.'],['schon','погодження із сумнівом','Das stimmt schon, aber …'],['bloß','застереження або «лише»','Komm bloß nicht zu spät!'],['denn','живий інтерес у запитанні','Was machst du denn hier?']]},
 { t:'Ідіоми', s:'По одній на тиждень, зате у власному реченні', h:['Вираз','Значення','Приклад'], sec:1, r:[
  ['Das ist mir Wurst.','мені байдуже','Ob rot oder blau, das ist mir Wurst.'],['seinen Senf dazugeben','влізти зі своєю думкою','Er muss immer seinen Senf dazugeben.'],['Tomaten auf den Augen haben','не бачити очевидного','Da steht es doch! Hast du Tomaten auf den Augen?'],['um den heißen Brei herumreden','ходити околяса','Red nicht um den heißen Brei herum.'],['Da haben wir den Salat.','от і маємо','Der Zug ist weg. Da haben wir den Salat.'],['Ich verstehe nur Bahnhof.','нічого не розумію','Bei Steuern verstehe ich nur Bahnhof.'],['die Daumen drücken','тримати кулаки','Ich drücke dir für die Prüfung die Daumen!'],['den inneren Schweinehund überwinden','перемогти власні лінощі','Heute habe ich den inneren Schweinehund überwunden.']]},
 { t:'Повідомлення й чати', s:'Що можна другові, а що керівникові', h:['Скорочення','Повністю','Кому'], sec:1, r:[
  ['LG','Liebe Grüße','друзям і знайомим колегам'],['VG','Viele Grüße','майже всім'],['MfG','Mit freundlichen Grüßen','офіційно, але краще написати повністю'],['kp','kein Plan','лише друзям: «без поняття»'],['vllt','vielleicht','лише в чатах'],['bzw.','beziehungsweise','усюди, і в ділових листах'],['z. B.','zum Beispiel','усюди'],['WE','Wochenende','колегам у чаті: Schönes WE!']]},
 { t:'Фальшиві друзі', s:'Схожі на знайомі слова, але значать інше', h:['Слово','Насправді','А те, що ви мали на увазі'], sec:1, r:[
  ['der Termin','призначена зустріч, запис','термін (поняття): der Begriff; строк: die Frist'],['das Magazin','журнал','магазин: das Geschäft'],['bekommen','отримувати','ставати (англ. become): werden'],['der Artist','цирковий артист','актор: der Schauspieler'],['die Mappe','тека для паперів','мапа: die Landkarte'],['das Gift','отрута','подарунок (англ. gift): das Geschenk'],['der Akademiker','людина з вищою освітою','академік: das Akademiemitglied'],['spenden','жертвувати','витрачати (англ. spend): ausgeben']]},
 { t:'Час і числа', s:'Помилка тут коштує запізнення', h:['Кажуть','Означає','Приклад'], sec:1, r:[
  ['halb acht','7:30, не 8:30','Wir treffen uns um halb acht.'],['Viertel nach drei','15:15 або 3:15','Der Bus fährt um Viertel nach drei.'],['drei viertel vier','15:45, на сході й півдні Німеччини','Ich bin drei viertel vier da.'],['heute in acht Tagen','рівно за тиждень','Der Termin ist heute in acht Tagen.'],['anderthalb','півтора','Die Sitzung dauert anderthalb Stunden.'],['um 10 % / auf 10 %','на 10 % / до 10 %','Der Preis ist um 10 % gestiegen.']]}
];

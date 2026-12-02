export const LANGS = ['uz', 'ar', 'ru', 'en'];
export const LNAME = { uz: 'UZ', ar: 'AR', ru: 'RU', en: 'EN' };
export const rtl = (l) => l === 'ar';

export const MONTHS = {
  uz: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
export const DAYS = {
  uz: ['Du', 'Se', 'Ço', 'Pa', 'Ju', 'Şa', 'Ya'],
  ar: ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};
export const fmtDate = (lang, d) => d.getDate() + ' ' + MONTHS[lang][d.getMonth()] + ' ' + d.getFullYear();

const S = {
  uz: {
    app: 'Eslatma',
    tHome: 'Bosh', tPrayer: 'Namoz', tTasbeh: 'Tasbeh', tTime: 'Vaqt', tZikr: 'Zikr',
    ramLeft: 'Ramazonga qoldi', ramDays: 'kun', ramDay: 'Ramazonning {n}-kuni', ramBless: 'Ramazon oyi muborak!',
    ramStart: 'Boşlanişi (taxminan): {d}', suhoor: 'Saharlik', iftar: 'Iftorlik',
    nextPrayer: 'Keyingi namoz', inHM: '{h} soat {m} daq. qoldi', inM: '{m} daqiqa qoldi',
    goalToday: 'Bugungi maqsad', goTasbeh: 'Tasbehga ötiş', upcoming: 'Yaqin eslatmalar', noUpcoming: 'Hozircha yöq',
    zikrReminders: 'Zikr eslatmalari',
    p_fajr: 'Bomdod', p_sunrise: 'Quyoş', p_dhuhr: 'Peşin', p_asr: 'Asr', p_maghrib: 'Şom', p_isha: 'Xufton',
    city: 'Şahar', myLoc: 'Joylaşuvim (GPS)', method: 'Hisoblaş usuli', hanafi: 'Asr: Hanafiy mazhab',
    prayerNotif: 'Namoz bildirişnomalari', qibla: 'Qibla', showQibla: 'Qibla kompasini oçiş', hideQibla: 'Yopiş',
    qiblaOk: 'Qibla topildi!', qiblaAngle: 'Qibla yönaliş: {n}°', calib: 'Aniqlik past: telefonni 8 şaklida aylantiring',
    qiblaFail: 'Kompas sensori işlamadi', permDenied: 'Ruxsat berilmadi', locFail: 'Joylaşuvni aniqlab bölmadi',
    m_mwl: 'MWL', m_karachi: 'Karaçi', m_egypt: 'Misr', m_umm: 'Umm al-Qura', m_turkey: 'Turkiya',
    round: 'Aylanish', total: 'Jami', today: 'Bugun', goal: 'Kunlik maqsad', cycle: 'Sikl', reset: 'Qayta boşlaş',
    haptics: 'Tebranish', goalDone: 'Maqsad bajarildi. Barakalla!', tapHint: 'Bosing',
    alarms: 'Uyğotgiç', notes: 'Yozuvlar', newAlarm: 'Yangi uyğotgiç', editAlarm: 'Uyğotgiçni tahrirlaş',
    newNote: 'Yangi yozuv', editNote: 'Yozuvni tahrirlaş', label: 'Nom', days: 'Kunlar', everyDay: 'Har kuni',
    once: 'Bir martalik', workdays: 'Ish kunlari', save: 'Saqlaş', del: 'Öçiriş', cancel: 'Bekor qiliş',
    noAlarms: 'Uyğotgiçlar yöq. «+» tugmasini bosing', noNotes: 'Yozuvlar yöq. «+» tugmasini bosing',
    title: 'Sarlavha', text: 'Matn', remindAt: 'Eslatma vaqti', pickDT: 'Sana va vaqtni tanlaş', noRemind: 'Eslatmasiz',
    passed: 'Vaqti ötdi', alarm: 'Uyğotgiç', stop: 'Töxtatiş', snooze5: 'Keyinroq (5 daq)', zikrTitle: 'Zikr vaqti',
    note: 'Yozuv', prayerBody: '{name} namozi vaqti keldi',
    enable: 'Zikr eslatmalarini yoqiş', mode: 'Rejim', mTimes: 'Aniq vaqt', mInterval: 'Interval', mRandom: 'Tasodifiy',
    times: 'Vaqtlar', addTime: 'Vaqt qöşiş', everyMin: 'Har {n} daqiqada', from: 'Boşlanişi', to: 'Tugaşi',
    perDay: 'Kuniga {n} marta', quiet: 'Tungi sukunat', voice: 'Ovoz bilan öqiş', repeat: 'Takrorlaş soni',
    test: 'Sinab köriş', list: 'Zikrlar röyxati', addZikr: 'Öz zikringizni yozing', add: 'Qöşiş',
    exactNeed: 'Aniq vaqtda eslatiş uçun ruxsat kerak', openSet: 'Sozlamalarni oçiş',
    ramAdj: 'Ramazon sanasini tuzatiş (kun)', ttsMiss: 'Telefonda bu til ovozi yöq. Sozlamalar → Til → Matndan nutqqa',
    min: 'daq', times_n: 'marta', evLbl: 'Har qancha vaqtda', cntLbl: 'Kuniga necha marta',
  },
  ar: {
    app: 'Eslatma',
    tHome: 'الرئيسية', tPrayer: 'الصلاة', tTasbeh: 'التسبيح', tTime: 'الوقت', tZikr: 'الذكر',
    ramLeft: 'المتبقي لرمضان', ramDays: 'يوم', ramDay: 'اليوم {n} من رمضان', ramBless: 'رمضان مبارك!',
    ramStart: 'البداية (تقريبًا): {d}', suhoor: 'السحور', iftar: 'الإفطار',
    nextPrayer: 'الصلاة القادمة', inHM: 'بعد {h} ساعة و{m} دقيقة', inM: 'بعد {m} دقيقة',
    goalToday: 'هدف اليوم', goTasbeh: 'اذهب إلى التسبيح', upcoming: 'التذكيرات القادمة', noUpcoming: 'لا يوجد',
    zikrReminders: 'تذكيرات الذكر',
    p_fajr: 'الفجر', p_sunrise: 'الشروق', p_dhuhr: 'الظهر', p_asr: 'العصر', p_maghrib: 'المغرب', p_isha: 'العشاء',
    city: 'المدينة', myLoc: 'موقعي (GPS)', method: 'طريقة الحساب', hanafi: 'العصر: المذهب الحنفي',
    prayerNotif: 'إشعارات الصلاة', qibla: 'القبلة', showQibla: 'فتح بوصلة القبلة', hideQibla: 'إغلاق',
    qiblaOk: 'تم تحديد القبلة!', qiblaAngle: 'اتجاه القبلة: {n}°', calib: 'الدقة منخفضة: حرّك الهاتف على شكل 8',
    qiblaFail: 'تعذّر تشغيل البوصلة', permDenied: 'لم يتم منح الإذن', locFail: 'تعذّر تحديد الموقع',
    m_mwl: 'رابطة العالم', m_karachi: 'كراتشي', m_egypt: 'مصر', m_umm: 'أم القرى', m_turkey: 'تركيا',
    round: 'الدورات', total: 'المجموع', today: 'اليوم', goal: 'الهدف اليومي', cycle: 'الدورة', reset: 'إعادة',
    haptics: 'الاهتزاز', goalDone: 'تحقق الهدف. بارك الله فيك!', tapHint: 'اضغط',
    alarms: 'المنبّه', notes: 'الملاحظات', newAlarm: 'منبّه جديد', editAlarm: 'تعديل المنبّه',
    newNote: 'ملاحظة جديدة', editNote: 'تعديل الملاحظة', label: 'الاسم', days: 'الأيام', everyDay: 'كل يوم',
    once: 'مرة واحدة', workdays: 'أيام العمل', save: 'حفظ', del: 'حذف', cancel: 'إلغاء',
    noAlarms: 'لا توجد منبّهات. اضغط «+»', noNotes: 'لا توجد ملاحظات. اضغط «+»',
    title: 'العنوان', text: 'النص', remindAt: 'وقت التذكير', pickDT: 'اختر التاريخ والوقت', noRemind: 'بدون تذكير',
    passed: 'انتهى الوقت', alarm: 'منبّه', stop: 'إيقاف', snooze5: 'لاحقًا (5 د)', zikrTitle: 'وقت الذكر',
    note: 'ملاحظة', prayerBody: 'حان وقت صلاة {name}',
    enable: 'تفعيل تذكيرات الذكر', mode: 'النمط', mTimes: 'وقت محدد', mInterval: 'فاصل', mRandom: 'عشوائي',
    times: 'الأوقات', addTime: 'إضافة وقت', everyMin: 'كل {n} دقيقة', from: 'من', to: 'إلى',
    perDay: '{n} مرات يوميًا', quiet: 'الهدوء الليلي', voice: 'القراءة بالصوت', repeat: 'عدد التكرار',
    test: 'تجربة', list: 'قائمة الأذكار', addZikr: 'اكتب ذكرك', add: 'إضافة',
    exactNeed: 'يلزم إذن للتذكير في الوقت الدقيق', openSet: 'فتح الإعدادات',
    ramAdj: 'تعديل تاريخ رمضان (يوم)', ttsMiss: 'صوت هذه اللغة غير متوفر على الهاتف. الإعدادات ← اللغة ← تحويل النص إلى كلام',
    min: 'د', times_n: 'مرة', evLbl: 'كل', cntLbl: 'عدد المرات يوميًا',
  },
  ru: {
    app: 'Eslatma',
    tHome: 'Главная', tPrayer: 'Намаз', tTasbeh: 'Тасбих', tTime: 'Время', tZikr: 'Зикр',
    ramLeft: 'До Рамадана', ramDays: 'дн.', ramDay: '{n}-й день Рамадана', ramBless: 'Рамадан Мубарак!',
    ramStart: 'Начало (примерно): {d}', suhoor: 'Сухур', iftar: 'Ифтар',
    nextPrayer: 'Следующий намаз', inHM: 'через {h} ч {m} мин', inM: 'через {m} мин',
    goalToday: 'Цель на сегодня', goTasbeh: 'Перейти к тасбиху', upcoming: 'Ближайшие напоминания', noUpcoming: 'Пока нет',
    zikrReminders: 'Напоминания о зикре',
    p_fajr: 'Фаджр', p_sunrise: 'Восход', p_dhuhr: 'Зухр', p_asr: 'Аср', p_maghrib: 'Магриб', p_isha: 'Иша',
    city: 'Город', myLoc: 'Моё место (GPS)', method: 'Метод расчёта', hanafi: 'Аср: ханафитский мазхаб',
    prayerNotif: 'Уведомления о намазе', qibla: 'Кибла', showQibla: 'Открыть компас киблы', hideQibla: 'Закрыть',
    qiblaOk: 'Кибла найдена!', qiblaAngle: 'Направление киблы: {n}°', calib: 'Низкая точность: покачайте телефон «восьмёркой»',
    qiblaFail: 'Датчик компаса не работает', permDenied: 'Разрешение не выдано', locFail: 'Не удалось определить место',
    m_mwl: 'MWL', m_karachi: 'Карачи', m_egypt: 'Египет', m_umm: 'Умм аль-Кура', m_turkey: 'Турция',
    round: 'Круги', total: 'Всего', today: 'Сегодня', goal: 'Дневная цель', cycle: 'Цикл', reset: 'Сбросить',
    haptics: 'Вибрация', goalDone: 'Цель выполнена. Баракаллах!', tapHint: 'Нажмите',
    alarms: 'Будильник', notes: 'Заметки', newAlarm: 'Новый будильник', editAlarm: 'Изменить будильник',
    newNote: 'Новая заметка', editNote: 'Изменить заметку', label: 'Название', days: 'Дни', everyDay: 'Каждый день',
    once: 'Один раз', workdays: 'Будни', save: 'Сохранить', del: 'Удалить', cancel: 'Отмена',
    noAlarms: 'Будильников нет. Нажмите «+»', noNotes: 'Заметок нет. Нажмите «+»',
    title: 'Заголовок', text: 'Текст', remindAt: 'Время напоминания', pickDT: 'Выбрать дату и время', noRemind: 'Без напоминания',
    passed: 'Время прошло', alarm: 'Будильник', stop: 'Стоп', snooze5: 'Позже (5 мин)', zikrTitle: 'Время зикра',
    note: 'Заметка', prayerBody: 'Время намаза {name}',
    enable: 'Включить напоминания о зикре', mode: 'Режим', mTimes: 'Точное время', mInterval: 'Интервал', mRandom: 'Случайно',
    times: 'Время', addTime: 'Добавить время', everyMin: 'Каждые {n} мин', from: 'С', to: 'До',
    perDay: '{n} раз в день', quiet: 'Ночной покой', voice: 'Чтение вслух', repeat: 'Число повторов',
    test: 'Проверить', list: 'Список зикров', addZikr: 'Напишите свой зикр', add: 'Добавить',
    exactNeed: 'Для точных напоминаний нужно разрешение', openSet: 'Открыть настройки',
    ramAdj: 'Поправка даты Рамадана (дн.)', ttsMiss: 'Голос этого языка не установлен. Настройки → Язык → Синтез речи',
    min: 'мин', times_n: 'раз', evLbl: 'Каждые', cntLbl: 'Раз в день',
  },
  en: {
    app: 'Eslatma',
    tHome: 'Home', tPrayer: 'Prayer', tTasbeh: 'Tasbih', tTime: 'Time', tZikr: 'Zikr',
    ramLeft: 'Until Ramadan', ramDays: 'days', ramDay: 'Ramadan, day {n}', ramBless: 'Ramadan Mubarak!',
    ramStart: 'Starts (approx.): {d}', suhoor: 'Suhoor', iftar: 'Iftar',
    nextPrayer: 'Next prayer', inHM: 'in {h} h {m} min', inM: 'in {m} min',
    goalToday: "Today's goal", goTasbeh: 'Go to tasbih', upcoming: 'Upcoming reminders', noUpcoming: 'Nothing yet',
    zikrReminders: 'Zikr reminders',
    p_fajr: 'Fajr', p_sunrise: 'Sunrise', p_dhuhr: 'Dhuhr', p_asr: 'Asr', p_maghrib: 'Maghrib', p_isha: 'Isha',
    city: 'City', myLoc: 'My location (GPS)', method: 'Calculation method', hanafi: 'Asr: Hanafi school',
    prayerNotif: 'Prayer notifications', qibla: 'Qibla', showQibla: 'Open Qibla compass', hideQibla: 'Close',
    qiblaOk: 'Qibla found!', qiblaAngle: 'Qibla direction: {n}°', calib: 'Low accuracy: move the phone in a figure 8',
    qiblaFail: 'Compass sensor unavailable', permDenied: 'Permission denied', locFail: 'Could not get location',
    m_mwl: 'MWL', m_karachi: 'Karachi', m_egypt: 'Egypt', m_umm: 'Umm al-Qura', m_turkey: 'Turkey',
    round: 'Rounds', total: 'Total', today: 'Today', goal: 'Daily goal', cycle: 'Cycle', reset: 'Reset',
    haptics: 'Vibration', goalDone: 'Goal reached. Barakallah!', tapHint: 'Tap',
    alarms: 'Alarm', notes: 'Notes', newAlarm: 'New alarm', editAlarm: 'Edit alarm',
    newNote: 'New note', editNote: 'Edit note', label: 'Label', days: 'Days', everyDay: 'Every day',
    once: 'Once', workdays: 'Weekdays', save: 'Save', del: 'Delete', cancel: 'Cancel',
    noAlarms: 'No alarms. Tap "+"', noNotes: 'No notes. Tap "+"',
    title: 'Title', text: 'Text', remindAt: 'Reminder time', pickDT: 'Pick date and time', noRemind: 'No reminder',
    passed: 'Time has passed', alarm: 'Alarm', stop: 'Stop', snooze5: 'Snooze (5 min)', zikrTitle: 'Time for zikr',
    note: 'Note', prayerBody: 'It is time for {name} prayer',
    enable: 'Enable zikr reminders', mode: 'Mode', mTimes: 'Exact time', mInterval: 'Interval', mRandom: 'Random',
    times: 'Times', addTime: 'Add time', everyMin: 'Every {n} min', from: 'From', to: 'To',
    perDay: '{n} times a day', quiet: 'Quiet hours', voice: 'Read aloud', repeat: 'Repeat count',
    test: 'Test', list: 'Zikr list', addZikr: 'Write your own zikr', add: 'Add',
    exactNeed: 'Permission needed for exact-time reminders', openSet: 'Open settings',
    ramAdj: 'Ramadan date adjustment (days)', ttsMiss: 'No voice installed for this language. Settings → Language → Text-to-speech',
    min: 'min', times_n: 'times', evLbl: 'Every', cntLbl: 'Times per day',
  },
};

export function tr(lang, key, vars) {
  let s = (S[lang] && S[lang][key]) || S.en[key] || key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

// Zikr: ar = Arabic text, others = translit + meaning
export const DZ = {
  d0: { ar: 'سُبْحَانَ اللَّهِ', uz: 'Subhanallah — Alloh pokdir', ru: 'Субханаллах — Пречист Аллах', en: 'SubhanAllah — Glory be to Allah' },
  d1: { ar: 'الْحَمْدُ لِلَّهِ', uz: 'Alhamdulillah — Hamd Allohga xosdir', ru: 'Альхамдулиллах — Хвала Аллаху', en: 'Alhamdulillah — Praise be to Allah' },
  d2: { ar: 'اللَّهُ أَكْبَرُ', uz: 'Allohu akbar — Alloh buyukdir', ru: 'Аллаху акбар — Аллах велик', en: 'Allahu Akbar — Allah is the Greatest' },
  d3: { ar: 'لَا إِلَهَ إِلَّا اللَّهُ', uz: 'La ilaha illallah — Allohdan başqa iloh yöq', ru: 'Ля иляха илляллах — Нет бога кроме Аллаха', en: 'La ilaha illallah — There is no god but Allah' },
  d4: { ar: 'أَسْتَغْفِرُ اللَّهَ', uz: 'Astağfirullah — Allohdan mağfirat sörayman', ru: 'Астагфируллах — Прошу прощения у Аллаха', en: 'Astaghfirullah — I seek forgiveness from Allah' },
  d5: { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', uz: 'La havla va la quvvata illa billah', ru: 'Ля хауля ва ля куввата илля биллях', en: 'La hawla wa la quwwata illa billah' },
  d6: { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', uz: 'Subhanallohi va bihamdih', ru: 'Субханаллахи ва бихамдихи', en: 'SubhanAllahi wa bihamdihi' },
  d7: { ar: 'سُبْحَانَ اللَّهِ الْعَظِيمِ', uz: 'Subhanallohil azim', ru: 'Субханаллахиль азым', en: 'SubhanAllahil Azim' },
  d8: { ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', uz: 'Hasbunallohu va ni’mal vakil', ru: 'Хасбуналлаху ва ни‘маль векиль', en: 'Hasbunallahu wa ni‘mal wakil' },
  d9: { ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', uz: 'Allohumma salli ala Muhammad — Salovat', ru: 'Аллахумма салли ‘аля Мухаммад — Салават', en: 'Allahumma salli ala Muhammad — Salawat' },
  d10: { ar: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', uz: 'Sallallohu alayhi va sallam — Salovat', ru: 'Салляллаху ‘алейхи ва саллям — Салават', en: 'Sallallahu alayhi wa sallam — Salawat' },
  d11: { ar: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', uz: 'La ilaha illa anta subhanaka inni kuntu minaz-zolimin', ru: 'Ля иляха илля анта субханака инни кунту миназ-залимин', en: 'La ilaha illa anta subhanaka inni kuntu minaz-zalimin' },
  d12: { ar: 'رَبِّ اغْفِرْ لِي', uz: 'Rabbiğfir li — Robbim, meni mağfirat qil', ru: 'Рабби-гфир ли — Господи, прости меня', en: 'Rabbighfir li — My Lord, forgive me' },
  d13: { ar: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ', uz: 'Hasbiyallohu la ilaha illa huv', ru: 'Хасбияллаху ля иляха илля хуве', en: 'Hasbiyallahu la ilaha illa huwa' },
  d14: { ar: 'مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ', uz: 'Ma şa Alloh la quvvata illa billah', ru: 'Ма ша Аллах ля куввата илля биллях', en: 'Ma sha Allah la quwwata illa billah' },
  d15: { ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ', uz: 'Allohumma antas-salamu va minkas-salam', ru: 'Аллахумма антас-саляму ва минкас-салям', en: 'Allahumma antas-salamu wa minkas-salam' },
  d16: { ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', uz: 'Rabbana atina fid-dunya hasanatan va fil-axirati hasanatan va qina azaban-nar', ru: 'Раббана атина фид-дунья хасанатан ва филь-ахырати хасанатан ва кына азабан-нар', en: 'Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina adhaban-nar' },
};
export const DZ_IDS = Object.keys(DZ);
export const DZ_NEW_IDS = ['d9', 'd10', 'd11', 'd12', 'd13', 'd14', 'd15', 'd16'];

export function zikrText(z, lang) {
  if (z.text) return z.text;
  const d = DZ[z.id];
  return d ? d[lang] || d.en : '';
}

// Yangi o‘zbek alifbosidan TTS uchun eski lotinga qaytarish
export function speechText(s, lang) {
  if (lang !== 'uz' || !s) return s;
  return String(s)
    .replace(/ö/g, "o'").replace(/Ö/g, "O'")
    .replace(/ğ/g, "g'").replace(/Ğ/g, "G'")
    .replace(/ş/g, 'sh').replace(/Ş/g, 'Sh')
    .replace(/ç/g, 'ch').replace(/Ç/g, 'Ch');
}

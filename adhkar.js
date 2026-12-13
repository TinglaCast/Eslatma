import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF, Card, Row } from './ui';

// ---------- Umumiy zikrlar (ertalab ham, kechqurun ham bir xil) ----------
const HAMD = {
  id: 'hamd',
  title: 'Kirish hamd va salovat',
  ar: 'اَلْحَمْدُ لِلّٰهِ وَحْدَهُ، وَالصَّلاَةُ وَالسَّلاَمُ عَلَى مَنْ لاَ نَبِيَّ بَعْدَهُ',
  tr: 'Hamd yolgʻiz Allohnikidir. Undan soʻng boshqa nabiy (payg‘ambar) kelmaydigan zotga (Rosululloh sollallohu alayhi va sallamga) salovatu–salomlar bo‘lsin!',
};

const KURSI = {
  id: 'kursi',
  title: 'Oyatul Kursiy (Baqara surasi, 255-oyat)',
  ar: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  tr: 'Allohdan oʻzga hech qanday haq iloh yoʻq. Faqat Uning Oʻzi barhaqdir. U Hayy – Tirikdir, Qayyum – barcha narsa ustida qoimdir. Uni na mudroq, na uyqu oladi. Samovot va yerdagi bor narsalar Unikidir. Uning huzurida hech kim (birovni) Uning iznisiz shafoat qila olmaydi. U ularning (barcha maxluqlarning) oldilaridagi va orqalaridagi bor narsani (yaʼni, dunyo va oxiratdagi hollarini) biladi. Va ular U zotning ilmidan faqat Oʻzi istagan narsalarnigina biladilar. Uning kursisi osmonlaru yerdan kengdir. Va Uni osmonlar va yerni hifzu-himoyatda saqlab turish qiynamaydi. U eng yuksak va buyukdir.',
};

const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

const UCH_QUL = {
  id: 'uch',
  title: 'Uch qul (Ixlos, Falaq va Nos suralari)',
  parts: [
    {
      h: 'Ixlos surasi',
      ar: BISMILLAH + '\nقُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
      tr: '(Ey Muhammad sollallohu alayhi va sallam) ayting: “U – Alloh birdir (yaʼni, Uning hech qanday sherigi yoʻq, U yakka yolgʻizdir). Alloh (barcha hojatlar bilan) koʻzlanuvchidir (yaʼni, barcha hojatlar Undan soʻraladi, ammo U hech kimga muhtoj emas). U tugʻmagan va tugʻilmagan (yaʼni, Allohning oʻgʻil-qizi ham, ota-onasi ham yoʻq). Va hech kim Unga teng emas”.',
    },
    {
      h: 'Falaq surasi',
      ar: BISMILLAH + '\nقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
      tr: '(Ey Muhammad sollallohu alayhi va sallam) ayting: “Men tong Robbidan (menga) Oʻzi yaratgan narsalarining yomonligidan, zulmatga choʻmgan kechaning yomonligidan, tugunlarga dam soluvchi (jodugar)larning yomonligidan va hasad qilayotgan hasadgoʻylarning yomonligidan panoh berishini soʻrab iltijo qilaman”.',
    },
    {
      h: 'Nos surasi',
      ar: BISMILLAH + '\nقُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
      tr: '(Ey Muhammad sollallohu alayhi va sallam) ayting: “Men barcha insonlarning Robbidan, barcha insonlarning Podshohidan, barcha insonlarning Ilohidan (menga) Oʻzi jin va insonlardan boʻlgan, insonlarning qalblariga vasvasa soladigan, (qachon Allohning nomi zikr qilinganida) chekinib yashirinib oladigan vasvasachi shaytonning yomonligidan panoh berishini soʻrab iltijo qilurman”.',
    },
  ],
};

const SAYYID = {
  id: 'sayyid',
  title: 'Sayyidul istig‘for (Istig‘forlar sayyidi)',
  ar: 'اللّٰهُمَّ أَنْتَ رَبِّي، لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لاَيَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ',
  tr: 'Ey Alloh! Sen Robbimsan va Sendan oʻzga haq iloh yoʻq. Men Sening qulingman. Qurbim yetganicha Sening (almiysoqda olgan) ahd-paymoning va (Paygʻambaring tilida bergan; shirk keltirmagan bandangni Jannatga kiritish) vaʼdang(ga erishish)da (qoʻlimdan kelganicha tirishib) turibman. Oʻzim qilgan narsalarning yomonligidan Sendan panoh berishingni tilayman. Sening menga bergan neʼmatlaringni ham, qilgan gunohlarimni ham eʼtirof etaman. Meni magʻfirat et. Gunohlarni faqat Sengina kechirasan.',
};

// ---------- Ertalabki zikrlar ----------

// ---------- Boshqa tillardagi sarlavha va tarjimalar ----------
// ar: faqat sarlavha (matn o‘zi arabcha). ru va en: sarlavha va tarjima.
const TRX = {
  hamd: {
    title: { ar: 'الحمد والصلاة على النبي', ru: 'Вступление: хвала и салават', en: 'Opening: praise and blessings' },
    tr: {
      ru: 'Хвала — только Аллаху. И пусть будут благословение и мир тому, после которого нет пророка (Посланнику Аллаха, да благословит его Аллах и приветствует)!',
      en: 'Praise be to Allah alone, and blessings and peace be upon the one after whom there is no prophet (the Messenger of Allah, peace be upon him).',
    },
  },
  kursi: {
    title: { ar: 'آية الكرسي (سورة البقرة، الآية 255)', ru: 'Аят аль-Курси (сура аль-Бакара, аят 255)', en: 'Ayat al-Kursi (Al-Baqarah, verse 255)' },
    tr: {
      ru: 'Аллах — нет божества, достойного поклонения, кроме Него, Живого, Вечносущего (Поддерживающего всё сущее). Не овладевают Им ни дремота, ни сон. Ему принадлежит всё, что на небесах и на земле. Кто станет заступаться перед Ним без Его дозволения? Он знает, что было перед ними и что будет после них. А они не постигают из Его знания ничего, кроме того, что Он пожелает. Престол Его объемлет небеса и землю, и не тяготит Его их охрана. Он — Всевышний, Великий.',
      en: 'Allah — there is no deity worthy of worship except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what will be after them, and they encompass nothing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation does not weary Him. And He is the Most High, the Most Great.',
    },
  },
  uch: {
    title: { ar: 'المعوذات الثلاث (الإخلاص والفلق والناس)', ru: 'Три «Куль» (суры аль-Ихлас, аль-Фаляк и ан-Нас)', en: 'The Three Quls (Al-Ikhlas, Al-Falaq and An-Nas)' },
    parts: [
      {
        h: { ar: 'سورة الإخلاص', ru: 'Сура аль-Ихлас', en: 'Surah Al-Ikhlas' },
        tr: {
          ru: 'Скажи (о Мухаммад): «Он — Аллах, Единый, Аллах, к Которому обращаются за помощью (Самодостаточный). Не родил и не был рождён, и нет никого, равного Ему».',
          en: 'Say (O Muhammad): “He is Allah, the One. Allah, the Eternal Refuge (to Whom all turn in need). He neither begets nor is born, and there is none comparable to Him.”',
        },
      },
      {
        h: { ar: 'سورة الفلق', ru: 'Сура аль-Фаляк', en: 'Surah Al-Falaq' },
        tr: {
          ru: 'Скажи: «Прибегаю к защите Господа рассвета от зла того, что Он сотворил, от зла мрака, когда он наступает, от зла дующих на узлы и от зла завистника, когда он завидует».',
          en: 'Say: “I seek refuge in the Lord of daybreak, from the evil of what He has created, from the evil of darkness when it settles, from the evil of those who blow on knots, and from the evil of an envier when he envies.”',
        },
      },
      {
        h: { ar: 'سورة الناس', ru: 'Сура ан-Нас', en: 'Surah An-Nas' },
        tr: {
          ru: 'Скажи: «Прибегаю к защите Господа людей, Царя людей, Бога людей от зла искусителя, который нашёптывает и скрывается (при упоминании Аллаха), который нашёптывает в груди людей — из джиннов и людей».',
          en: 'Say: “I seek refuge in the Lord of mankind, the King of mankind, the God of mankind, from the evil of the retreating whisperer — who whispers in the hearts of mankind — from among the jinn and mankind.”',
        },
      },
    ],
  },
  m4: {
    title: { ar: 'دعاء خير اليوم والاستعاذة من شره', ru: 'Зикр о благе дня и защите от зла', en: 'Dhikr for the good of the day and refuge from its evil' },
    tr: {
      ru: 'Мы встретили утро, и вся власть принадлежит Аллаху. Хвала Аллаху. Нет божества, кроме Аллаха, Единого, у Которого нет сотоварища. Ему принадлежат власть и хвала, и Он властен над всем. Господи, я прошу Тебя о благе этого дня и о благе того, что после него, и прибегаю к Тебе от зла этого дня и зла того, что после него. Господи, я прибегаю к Тебе от лени и от немощной старости. Господи, я прибегаю к Тебе от мучений в Огне и мучений в могиле.',
      en: 'We have reached the morning and all dominion belongs to Allah. Praise is for Allah. There is no deity but Allah alone, with no partner. His is the dominion and His is the praise, and He has power over all things. My Lord, I ask You for the good of this day and the good of what follows it, and I seek refuge in You from the evil of this day and the evil of what follows it. My Lord, I seek refuge in You from laziness and the evil of old age. My Lord, I seek refuge in You from punishment in the Fire and punishment in the grave.',
    },
  },
  e4: {
    title: { ar: 'دعاء خير الليلة والاستعاذة من شرها', ru: 'Зикр о благе ночи и защите от зла', en: 'Dhikr for the good of the night and refuge from its evil' },
    tr: {
      ru: 'Мы встретили вечер, и вся власть принадлежит Аллаху. Хвала Аллаху. Нет божества, кроме Аллаха, Единого, у Которого нет сотоварища. Ему принадлежат власть и хвала, и Он властен над всем. Господи, я прошу Тебя о благе этой ночи и о благе того, что после неё, и прибегаю к Тебе от зла этой ночи и зла того, что после неё. Господи, я прибегаю к Тебе от лени и от немощной старости. Господи, я прибегаю к Тебе от мучений в Огне и мучений в могиле.',
      en: 'We have reached the evening and all dominion belongs to Allah. Praise is for Allah. There is no deity but Allah alone, with no partner. His is the dominion and His is the praise, and He has power over all things. My Lord, I ask You for the good of this night and the good of what follows it, and I seek refuge in You from the evil of this night and the evil of what follows it. My Lord, I seek refuge in You from laziness and the evil of old age. My Lord, I seek refuge in You from punishment in the Fire and punishment in the grave.',
    },
  },
  m5: {
    title: { ar: 'ذكر البعث وأن الحياة والموت بيد الله', ru: 'Зикр о воскрешении: жизнь и смерть в воле Аллаха', en: 'Dhikr of resurrection: life and death are in Allah’s hands' },
    tr: {
      ru: 'О Аллах, с Тобой (под Твоей защитой и милостью) мы встретили утро и с Тобой встретили вечер; с Тобой мы живём и с Тобой умираем, и к Тебе — воскрешение.',
      en: 'O Allah, by You we have reached the morning, and by You we have reached the evening; by You we live and by You we die, and to You is the resurrection.',
    },
  },
  e5: {
    title: { ar: 'ذكر المصير وأن الحياة والموت بيد الله', ru: 'Зикр о возвращении: жизнь и смерть в воле Аллаха', en: 'Dhikr of return: life and death are in Allah’s hands' },
    tr: {
      ru: 'О Аллах, с Тобой мы встретили вечер и с Тобой встретили утро; с Тобой мы живём и с Тобой умираем, и к Тебе — возвращение.',
      en: 'O Allah, by You we have reached the evening, and by You we have reached the morning; by You we live and by You we die, and to You is the final return.',
    },
  },
  sayyid: {
    title: { ar: 'سيد الاستغفار', ru: 'Саййид аль-истигфар (господин покаяний)', en: 'Sayyid al-Istighfar (the master of seeking forgiveness)' },
    tr: {
      ru: 'О Аллах, Ты — мой Господь, нет божества, достойного поклонения, кроме Тебя. Ты создал меня, а я — Твой раб, и я верен Твоему завету и обещанию настолько, насколько могу. Прибегаю к Тебе от зла того, что я совершил. Признаю милость, которую Ты оказал мне, и признаю свой грех. Прости же меня, ибо никто не прощает грехи, кроме Тебя.',
      en: 'O Allah, You are my Lord; there is no deity worthy of worship but You. You created me and I am Your servant, and I hold to Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me, and I acknowledge my sin, so forgive me, for none forgives sins but You.',
    },
  },
  mg: {
    title: { ar: 'ذكر الإشهاد', ru: 'Зикр-свидетельство', en: 'Dhikr of bearing witness' },
    tr: {
      ru: 'О Аллах, я встретил утро, призывая в свидетели Тебя, и несущих Твой Трон, и Твоих ангелов, и всё Твоё творение, что Ты — Аллах, нет божества, достойного поклонения, кроме Тебя Единого, у Которого нет сотоварища, и что Мухаммад — Твой раб и Твой посланник.',
      en: 'O Allah, I have reached the morning calling You to witness, and calling to witness the bearers of Your Throne, Your angels, and all of Your creation, that You are Allah, there is no deity worthy of worship but You alone, with no partner, and that Muhammad is Your servant and Messenger.',
    },
  },
  eg: {
    title: { ar: 'ذكر الإشهاد', ru: 'Зикр-свидетельство', en: 'Dhikr of bearing witness' },
    tr: {
      ru: 'О Аллах, я встретил вечер, призывая в свидетели Тебя, и несущих Твой Трон, и Твоих ангелов, и всё Твоё творение, что Ты — Аллах, нет божества, достойного поклонения, кроме Тебя Единого, у Которого нет сотоварища, и что Мухаммад — Твой раб и Твой посланник.',
      en: 'O Allah, I have reached the evening calling You to witness, and calling to witness the bearers of Your Throne, Your angels, and all of Your creation, that You are Allah, there is no deity worthy of worship but You alone, with no partner, and that Muhammad is Your servant and Messenger.',
    },
  },
};

const pick = (obj, lang) => (obj && (obj[lang] || obj.uz)) || '';

// ---------- Ertalabki zikrlar ----------
const MORNING = [
  HAMD,
  KURSI,
  UCH_QUL,
  {
    id: 'm4',
    title: 'Kun xayri va yomonliklardan panoh so‘rash zikri',
    ar: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لاَ إِلَهَ إِلاَّ اللّٰهُ وَحْدَهُ لا شَرِيكَ لَهُ، لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ، وَخَيْرَ مَا بَعْدَهُ، وَأَعُوْذُ بِكَ مِنْ شَرِّ هَذَا الْيَوْمِ، وشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوْذُ بِكَ مِنَ الْكَسَلِ وسُوءِ الكِبَرِ، رَبِّ أَعُوْذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    tr: 'Tong ottirdik va Allohning butun mulki (ham) tong ottirdi. Hamd Allohnikidir. Allohdan oʻzga haq maʼbud yoʻq. U yolgʻiz, sheriksiz Zotdir. Mulk ham, hamd ham Unikidir va U barcha narsaga qodir. Ey Alloh! Men Sendan bu kundagi va undan keyindagi yaxshilikni soʻrayman. Bu kundagi va undan keyindagi yomonlikdan panoh berishingni soʻrayman. Ey Robbim, men Sendan yalqovlikdan va yomon qarishdan panoh berishingni soʻrab iltijo qilaman. Ey Robbim! Menga doʻzax hamda qabr azobidan panoh ber!',
  },
  {
    id: 'm5',
    title: 'Tirilish va hayot-mamot Allohning izmida ekani haqidagi zikr',
    ar: 'اللّٰهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُوْرُ',
    tr: 'Ey Alloh! Sen bilan (hifzu-himoyangda, neʼmatlaringga choʻmib, zikring ila mashgʻul boʻlib) tong ottirdik, Sen bilan (hifzu-himoyangda, neʼmatlaringga choʻmib, zikring ila mashgʻul boʻlib) kechgi vaqtga kirdik. Mana shu holda yashaymiz va mana shu holda hayotdan koʻz yumamiz. Qayta tirilib borish Sening huzuringgadir.',
  },
  SAYYID,
  {
    id: 'mg',
    title: 'Guvohlik zikri',
    times: 4,
    ar: 'اللّٰهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللّٰهُ لاَ إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لاَشَرِيكَ لَكَ، وَأَنَّ مُحَمَّداً عَبْدُكَ وَرَسُولُكَ',
    tr: 'Ey Alloh! Tongga yetdim. Men Seni, arshingni koʻtarib turuvchi (farishta)larni, maloikalaringni va butun maxluqotingni guvoh qilib aytamanki, Sen Allohdirsan va Sendan oʻzga hech bir haq iloh yoʻq. Sen yolgʻizsan va Sening hech qanday sheriging yoʻq! Muhammad sollallohu alayhi va sallam Sening bandang hamda rasulingdir.',
  },
];

// ---------- Kechki zikrlar ----------
const EVENING = [
  HAMD,
  KURSI,
  UCH_QUL,
  {
    id: 'e4',
    title: 'Tun xayri va yomonliklardan panoh so‘rash zikri',
    ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لاَ إِلَهَ إِلاَّ اللّٰهُ وَحْدَهُ لا شَرِيكَ لَهُ، لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ، وَخَيْرَ مَا بَعْدَهَا، وَأَعُوْذُ بِكَ مِنْ شَرِّ هَذِهِ اللَّيْلَةِ، وشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوْذُ بِكَ مِنَ الْكَسَلِ وسُوءِ الكِبَرِ، رَبِّ أَعُوْذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    tr: 'Kechga yetdik va Allohning butun mulki (ham) kech vaqtiga yetdi. Hamd Allohnikidir. Allohdan oʻzga haq iloh yoʻq. U yolgʻiz, sherigi yo’q Zotdir. Mulk ham, hamd ham Unikidir va U barcha narsaga qodir. Ey Alloh! Men Sendan bu tundagi va undan keyindagi yaxshilikni soʻrayman. Bu tundagi va undan keyindagi yomonlikdan panoh berishingni soʻrayman. Ey Robbim, men Sendan yalqovlikdan va yomon qarishdan panoh berishingni soʻrab iltijo qilaman. Ey Robbim! Menga doʻzax hamda qabr azobidan panoh ber!',
  },
  {
    id: 'e5',
    title: 'Qaytish va hayot-mamot Allohning izmida ekani haqidagi zikr',
    ar: 'اللّٰهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيْرُ',
    tr: 'Ey Alloh! Sen(ing neʼmating) bilan kechqurunga yetdik, Sen(ing marhamating) bilan tongga yetdik. Sen tiriltirasan va Sen vafot toptirasan. Qaytish ham Sengadir.',
  },
  SAYYID,
  {
    id: 'eg',
    title: 'Guvohlik zikri',
    times: 4,
    ar: 'اللّٰهُمَّ إِنِّي أَمْسَيْتُ، أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللّٰهُ لاَ إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لاَشَرِيكَ لَكَ، وأَنَّ مُحَمَّداً عَبْدُكَ وَرَسُولُكَ',
    tr: 'Ey Alloh! Kechga yetdim. Men Seni, arshingni koʻtarib turuvchi (farishta)larni, maloikalaringni va butun maxluqotingni guvoh qilib aytamanki, Sen Allohdirsan va Sendan oʻzga hech bir haq iloh yoʻq. Sen yolgʻizsan va Sening hech qanday sheriging yoʻq! Muhammad sollallohu alayhi va sallam Sening bandang hamda rasulingdir.',
  },
];

// ---------- Bosh menyudagi ikkita ixcham tugma ----------
export function AdhkarTiles({ t, dir, onOpen }) {
  const tile = (kind, icon, label) => (
    <Pressable onPress={() => onOpen(kind)} style={{ flex: 1 }}>
      <Card gold style={{ marginBottom: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Ionicons name={icon} size={28} color={C.gold} />
          <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 14, fontWeight: '700', marginTop: 6, textAlign: 'center' }}>{label}</Text>
        </View>
      </Card>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: dir, gap: 10 }}>
      {tile('morning', 'sunny-outline', t('adhMorning'))}
      {tile('evening', 'moon-outline', t('adhEvening'))}
    </View>
  );
}

// ---------- Zikrlarni o‘qish ekrani ----------
function Counter({ n, t }) {
  const [c, setC] = useState(0);
  const done = c >= n;
  return (
    <Pressable
      onPress={() => setC(done ? 0 : c + 1)}
      style={{ alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: C.gold, backgroundColor: done ? C.gold : 'transparent' }}
    >
      <Text style={{ color: done ? '#1A1405' : C.gold2, fontFamily: SERIF, fontSize: 15, fontWeight: '700' }}>{t('adhTimes', { n })}: {c}/{n}</Text>
    </Pressable>
  );
}

export function AdhkarReader({ kind, st, set, t, align, onClose }) {
  const list = kind === 'morning' ? MORNING : EVENING;
  const fs = st.adhkarFs || 26;
  const arStyle = { color: C.text, fontSize: fs, lineHeight: Math.round(fs * 1.9), textAlign: 'right', writingDirection: 'rtl', marginTop: 10 };
  const lang = st.lang;
  const trStyle = { color: C.sub, fontSize: 14, lineHeight: 22, marginTop: 10, textAlign: lang === 'ar' ? 'right' : 'left' };
  const ttl = (it) => (lang === 'uz' ? it.title : pick(TRX[it.id] && TRX[it.id].title, lang) || it.title);
  const trn = (it) => (lang === 'uz' ? it.tr : lang === 'ar' ? '' : pick(TRX[it.id] && TRX[it.id].tr, lang));
  return (
    <View>
      <Row dir="row" style={{ marginBottom: 12 }}>
        <Pressable onPress={onClose} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <Ionicons name="arrow-back" size={22} color={C.gold} />
          <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 20, fontWeight: '700', marginLeft: 8, flexShrink: 1 }}>{t(kind === 'morning' ? 'adhMorning' : 'adhEvening')}</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={() => set({ adhkarFs: Math.max(20, fs - 2) })} hitSlop={8} style={{ padding: 6 }}><Text style={{ color: C.gold, fontSize: 16, fontWeight: '700' }}>A-</Text></Pressable>
          <Pressable onPress={() => set({ adhkarFs: Math.min(40, fs + 2) })} hitSlop={8} style={{ padding: 6 }}><Text style={{ color: C.gold, fontSize: 21, fontWeight: '700' }}>A+</Text></Pressable>
        </View>
      </Row>
      {list.map((it, i) => (
        <Card key={i} gold={i === 0}>
          <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 16, fontWeight: '700', textAlign: lang === 'ar' ? 'right' : 'left' }}>{i + 1}. {ttl(it)}</Text>
          {it.parts ? it.parts.map((p, j) => {
            const px = TRX[it.id] && TRX[it.id].parts && TRX[it.id].parts[j];
            const ph = lang === 'uz' ? p.h : pick(px && px.h, lang) || p.h;
            const pt = lang === 'uz' ? p.tr : lang === 'ar' ? '' : pick(px && px.tr, lang);
            return (
              <View key={j} style={{ marginTop: 12 }}>
                <Text style={{ color: C.gold2, fontSize: 13, fontWeight: '600', textAlign: lang === 'ar' ? 'right' : 'left' }}>{ph}</Text>
                <Text style={arStyle}>{p.ar}</Text>
                {pt ? <Text style={trStyle}>{pt}</Text> : null}
              </View>
            );
          }) : (
            <View>
              <Text style={arStyle}>{it.ar}</Text>
              {trn(it) ? <Text style={trStyle}>{trn(it)}</Text> : null}
              {it.times ? <Counter n={it.times} t={t} /> : null}
            </View>
          )}
        </Card>
      ))}
    </View>
  );
}

import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF, Card, Row } from './ui';

// ---------- Umumiy zikrlar (ertalab ham, kechqurun ham bir xil) ----------
const HAMD = {
  title: 'Kirish hamd va salovat',
  ar: 'اَلْحَمْدُ لِلّٰهِ وَحْدَهُ، وَالصَّلاَةُ وَالسَّلاَمُ عَلَى مَنْ لاَ نَبِيَّ بَعْدَهُ',
  tr: 'Hamd yolgʻiz Allohnikidir. Undan soʻng boshqa nabiy (payg‘ambar) kelmaydigan zotga (Rosululloh sollallohu alayhi va sallamga) salovatu–salomlar bo‘lsin!',
};

const KURSI = {
  title: 'Oyatul Kursiy (Baqara surasi, 255-oyat)',
  ar: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  tr: 'Allohdan oʻzga hech qanday haq iloh yoʻq. Faqat Uning Oʻzi barhaqdir. U Hayy – Tirikdir, Qayyum – barcha narsa ustida qoimdir. Uni na mudroq, na uyqu oladi. Samovot va yerdagi bor narsalar Unikidir. Uning huzurida hech kim (birovni) Uning iznisiz shafoat qila olmaydi. U ularning (barcha maxluqlarning) oldilaridagi va orqalaridagi bor narsani (yaʼni, dunyo va oxiratdagi hollarini) biladi. Va ular U zotning ilmidan faqat Oʻzi istagan narsalarnigina biladilar. Uning kursisi osmonlaru yerdan kengdir. Va Uni osmonlar va yerni hifzu-himoyatda saqlab turish qiynamaydi. U eng yuksak va buyukdir.',
};

const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

const UCH_QUL = {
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
  title: 'Sayyidul istig‘for (Istig‘forlar sayyidi)',
  ar: 'اللّٰهُمَّ أَنْتَ رَبِّي، لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لاَيَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ',
  tr: 'Ey Alloh! Sen Robbimsan va Sendan oʻzga haq iloh yoʻq. Men Sening qulingman. Qurbim yetganicha Sening (almiysoqda olgan) ahd-paymoning va (Paygʻambaring tilida bergan; shirk keltirmagan bandangni Jannatga kiritish) vaʼdang(ga erishish)da (qoʻlimdan kelganicha tirishib) turibman. Oʻzim qilgan narsalarning yomonligidan Sendan panoh berishingni tilayman. Sening menga bergan neʼmatlaringni ham, qilgan gunohlarimni ham eʼtirof etaman. Meni magʻfirat et. Gunohlarni faqat Sengina kechirasan.',
};

// ---------- Ertalabki zikrlar ----------
const MORNING = [
  HAMD,
  KURSI,
  UCH_QUL,
  {
    title: 'Kun xayri va yomonliklardan panoh so‘rash zikri',
    ar: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لاَ إِلَهَ إِلاَّ اللّٰهُ وَحْدَهُ لا شَرِيكَ لَهُ، لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ، وَخَيْرَ مَا بَعْدَهُ، وَأَعُوْذُ بِكَ مِنْ شَرِّ هَذَا الْيَوْمِ، وشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوْذُ بِكَ مِنَ الْكَسَلِ وسُوءِ الكِبَرِ، رَبِّ أَعُوْذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    tr: 'Tong ottirdik va Allohning butun mulki (ham) tong ottirdi. Hamd Allohnikidir. Allohdan oʻzga haq maʼbud yoʻq. U yolgʻiz, sheriksiz Zotdir. Mulk ham, hamd ham Unikidir va U barcha narsaga qodir. Ey Alloh! Men Sendan bu kundagi va undan keyindagi yaxshilikni soʻrayman. Bu kundagi va undan keyindagi yomonlikdan panoh berishingni soʻrayman. Ey Robbim, men Sendan yalqovlikdan va yomon qarishdan panoh berishingni soʻrab iltijo qilaman. Ey Robbim! Menga doʻzax hamda qabr azobidan panoh ber!',
  },
  {
    title: 'Tirilish va hayot-mamot Allohning izmida ekani haqidagi zikr',
    ar: 'اللّٰهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُوْرُ',
    tr: 'Ey Alloh! Sen bilan (hifzu-himoyangda, neʼmatlaringga choʻmib, zikring ila mashgʻul boʻlib) tong ottirdik, Sen bilan (hifzu-himoyangda, neʼmatlaringga choʻmib, zikring ila mashgʻul boʻlib) kechgi vaqtga kirdik. Mana shu holda yashaymiz va mana shu holda hayotdan koʻz yumamiz. Qayta tirilib borish Sening huzuringgadir.',
  },
  SAYYID,
  {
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
    title: 'Tun xayri va yomonliklardan panoh so‘rash zikri',
    ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لاَ إِلَهَ إِلاَّ اللّٰهُ وَحْدَهُ لا شَرِيكَ لَهُ، لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ، وَخَيْرَ مَا بَعْدَهَا، وَأَعُوْذُ بِكَ مِنْ شَرِّ هَذِهِ اللَّيْلَةِ، وشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوْذُ بِكَ مِنَ الْكَسَلِ وسُوءِ الكِبَرِ، رَبِّ أَعُوْذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    tr: 'Kechga yetdik va Allohning butun mulki (ham) kech vaqtiga yetdi. Hamd Allohnikidir. Allohdan oʻzga haq iloh yoʻq. U yolgʻiz, sherigi yo’q Zotdir. Mulk ham, hamd ham Unikidir va U barcha narsaga qodir. Ey Alloh! Men Sendan bu tundagi va undan keyindagi yaxshilikni soʻrayman. Bu tundagi va undan keyindagi yomonlikdan panoh berishingni soʻrayman. Ey Robbim, men Sendan yalqovlikdan va yomon qarishdan panoh berishingni soʻrab iltijo qilaman. Ey Robbim! Menga doʻzax hamda qabr azobidan panoh ber!',
  },
  {
    title: 'Qaytish va hayot-mamot Allohning izmida ekani haqidagi zikr',
    ar: 'اللّٰهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيْرُ',
    tr: 'Ey Alloh! Sen(ing neʼmating) bilan kechqurunga yetdik, Sen(ing marhamating) bilan tongga yetdik. Sen tiriltirasan va Sen vafot toptirasan. Qaytish ham Sengadir.',
  },
  SAYYID,
  {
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
  const trStyle = { color: C.sub, fontSize: 14, lineHeight: 22, marginTop: 10, textAlign: 'left' };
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
      {st.lang !== 'uz' ? <Text style={{ color: C.sub, fontSize: 12, marginBottom: 10, textAlign: align }}>{t('adhNote')}</Text> : null}
      {list.map((it, i) => (
        <Card key={i} gold={i === 0}>
          <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 16, fontWeight: '700', textAlign: 'left' }}>{i + 1}. {it.title}</Text>
          {it.parts ? it.parts.map((p, j) => (
            <View key={j} style={{ marginTop: 12 }}>
              <Text style={{ color: C.gold2, fontSize: 13, fontWeight: '600' }}>{p.h}</Text>
              <Text style={arStyle}>{p.ar}</Text>
              <Text style={trStyle}>{p.tr}</Text>
            </View>
          )) : (
            <View>
              <Text style={arStyle}>{it.ar}</Text>
              <Text style={trStyle}>{it.tr}</Text>
              {it.times ? <Counter n={it.times} t={t} /> : null}
            </View>
          )}
        </Card>
      ))}
    </View>
  );
}

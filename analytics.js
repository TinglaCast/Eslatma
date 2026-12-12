import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================
// Google Analytics 4 (anonim statistika)
// Quyidagi 2 qiymatni o'zingiznikiga almashtiring (qadamlar javobda yozilgan).
// ============================================================
const GA_MEASUREMENT_ID = 'G-XKGLXTH1M0';
const GA_API_SECRET = 'iTy4TILZRPGCPcn-UJ3Q-A';
const APP_VERSION = '2.1.0';

const K_ID = 'ga_client_id_v1';
const K_LAST = 'ga_last_sent_v1';

function uuid() {
  const h = () => Math.floor(Math.random() * 65536).toString(16).padStart(4, '0');
  return h() + h() + '-' + h() + '-' + h() + '-' + h() + '-' + h() + h() + h();
}

// Ilova ochilganda chaqiriladi. Faqat tasodifiy ID, ilova versiyasi va til yuboriladi.
export async function trackOpen(lang, enabled) {
  if (enabled === false) return;
  if (GA_MEASUREMENT_ID.indexOf('XXXX') >= 0 || GA_API_SECRET.indexOf('XXXX') >= 0) return;
  try {
    let id = await AsyncStorage.getItem(K_ID);
    if (!id) {
      id = uuid();
      await AsyncStorage.setItem(K_ID, id);
    }
    const last = Number(await AsyncStorage.getItem(K_LAST)) || 0;
    if (Date.now() - last < 6 * 3600000) return;
    const body = {
      client_id: id,
      events: [{
        name: 'app_open',
        params: {
          app_version: APP_VERSION,
          lang: String(lang || ''),
          platform: 'android',
          engagement_time_msec: 100,
          session_id: String(Math.floor(Date.now() / 1000)),
        },
      }],
    };
    const r = await fetch('https://www.google-analytics.com/mp/collect?measurement_id=' + GA_MEASUREMENT_ID + '&api_secret=' + GA_API_SECRET, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (r && r.status >= 200 && r.status < 300) await AsyncStorage.setItem(K_LAST, String(Date.now()));
  } catch (e) {}
}

# Mobil Cuzdanim — Mobil Uygulama Tasarım ve Ekran Planı

## 1. Proje Özeti

**Mobil Cuzdanim**, Expo (React Native + TypeScript) ile geliştirilmiş, **Android ve iOS** uyumlu, modern mor/beyaz arayüzlü bir kişisel bütçe, gelir-gider ve borç/taksit takip uygulamasıdır.

- **Marka & Logo:** `Mobil Cuzdanim` (özel mor `m` + pembe noktalı ikon ve uygulama içi `AppLogo` bileşeni)
- **Paket / Bundle ID:** `com.mobilcuzdanim.app` (`slug`: `morbutce`, `owner`: `gizemm04`)
- **Teknoloji Yığını:** Expo SDK 54, React Native 0.81, React 19, TypeScript 5.9, `expo-font`, `expo-notifications`, `expo-system-ui`, `expo-linear-gradient`, `react-native-safe-area-context`, `@react-native-async-storage/async-storage`, `react-native-svg`, `@expo/vector-icons`
- **Tasarım Dili:** Mor gradyan (`#8970C2` → `#522C8F`), yumuşak lavanta vurgular (`#F1ECF9`), beyaz kart yüzeyleri (`#FFFFFF`), gelir için yeşil (`#22A06B`), gider için mercan kırmızısı (`#DF5065`).
- **Onay & Soru Kartları (`ConfirmSheetModal`):** Sistem `Alert.alert` pencereleri yerine tüm uygulamada marka renkleriyle uyumlu lavanta (`#F3EFFA`, `borderRadius: 28`, `#E5DCF4` çerçeve) merkezli onay ve uyarı kartı kullanılır (`#E3DCEB` İptal + `#6D52A5` Ana Aksiyon).
- **Güvenli Alan (Safe Area) Desteği:** Tüm ekranlar `useSafeAreaInsets` ve `ScrollView` / `KeyboardAvoidingView` ile üst durum çubuğu ve alt gezinme çubuğuna çakışmayacak şekilde yapılandırılmıştır.
- **Veri Saklama:** Tüm kullanıcı profili, işlemler, borçlar, dil ve tercih ayarları cihazda yerel olarak (`AsyncStorage`) saklanır. Yeni işlem eklendiğinde mevcut son harcamalar veya bekleyen işlemler kesinlikle silinmez.
- **Çoklu Dil Desteği:** Toplam **13 dil** desteklenir ve Ayarlar ekranından (veya Kurulum Adım 1'den) anlık olarak değiştirilebilir:
  - Türkçe (`tr`), English (`en`), Deutsch (`de`), Français (`fr`), Español (`es`), Italiano (`it`), Nederlands (`nl`), Svenska (`sv`), Norsk (`nb`), Dansk (`da`), 日本語 (`ja`), 한국어 (`ko`), Português (`pt`).

---

## 2. Ödeme Günü ve Ücretsiz / Pro Plan Kuralları

### 2.1. Ödeme Günü (1–31) Tarih Kontrolü
- **Girilen gün bu ay içinde geçtiyse** (ör. bugün 22 Aralık, girilen gün `15`): İşlem **yalnızca** gelecek ay tarihli **Bekleyen İşlemler** listesine eklenir.
- **Girilen gün bu ay içinde henüz gelmediyse / bugünse** (ör. bugün 22 Aralık, girilen gün `25`): İşlem **hem** bu ayın **Son Harcamalar / Güncel İşlemler** listesine **hem de** gelecek ayın **Bekleyen İşlemler** listesine eklenir.
- **Veri Koruma:** Yeni bir işlem veya son harcama eklendiğinde mevcut hiçbir kayıt silinmez veya üzerine yazılmaz (`[...yeni, ...mevcut]`).

### 2.2. Ücretsiz (Free) ve Ücretli (Pro) Sınırları
| Alan | Ücretsiz (Free) | Pro |
|---|---|---|
| **Son Harcamalar / İşlemler** | **Sınırsız** | Sınırsız |
| **Bekleyen (İleri Tarihli) İşlem Ekleme** | Kilitli (`PRO` → Paywall) | Açık |
| **Borçlar (Güncel + Bekleyen)** | En fazla **1 güncel + 1 bekleyen** borç | Sınırsız |
| **Aylık Özet (6 Aylık Çizgi Grafik)** | Kilitli (`PRO` rozeti → Paywall) | Açık |
| **Gider Kategori Dağılımı Grafiği & Kırılımı** | Kilitli (`PRO` rozeti → Paywall) | Açık |
| **Aylık Ödeme Takvimi `<` / `>` Ay Geçişi** | Kilitli (`PRO` rozeti → Paywall) | Açık |

- Boş listelerde kullanıcıya rehberlik etmek için **Son Harcamalar**, **Bekleyen İşlemler**, **Güncel Borçlar** ve **Bekleyen Borçlar** bölümlerinde kesikli çerçeveli **`ÖRNEK` / `ÖRNEK KART`** önizleme kartları gösterilir (dokununca ilgili ekleme akışı açılır).

---

## 3. Ekranlar, Butonlar ve Etkileşim Akışları

### 3.1. Kurulum Adım 1 / 4 — Hoş Geldin & Dil Seçimi
Üstte `%25` ilerleme çubuğu, sağ üstte dil seçici, ortada **`Mobil Cuzdanim` logosu (`AppLogo`) + marka adı** ve uygulamanın 3 temel özelliği yer alır.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Dil Seçici Hap Buton (Bayrak + Dil Adı)** | 13 dilli arama destekli Dil Seçim Modalını açar; seçilen dil tüm uygulamaya anlık uygulanır ve kaydedilir. |
| **Devam Et** | Kurulum Adım 2 / 4 (Ad ve Soyad) ekranına geçer. |

### 3.2. Kurulum Adım 2 / 4 — Ad ve Soyad
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Adım 1 / 4 ekranına döner. |
| **Adınız ve Soyadınız** | Kullanıcının adını ve soyadını alır. |
| **Devam Et** | İsim boş değilse Adım 3 / 4 ekranına geçer. |

### 3.3. Kurulum Adım 3 / 4 — Aylık Net Maaş, Para Birimi & Gelir Türü
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Para Birimi Seçici** | 12 para birimini (`TRY`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `CHF`, `JPY`, `KRW`, `SEK`, `NOK`, `DKK`) listeler. |
| **Hızlı Tutar Butonları** | Seçili para birimine uygun hazır maaş tutarlarını tek dokunuşla yazar. |
| **Sabit / Değişken Gelir** | Gelir türünü `'fixed'` veya `'variable'` olarak seçer. |

### 3.4. Kurulum Adım 4 / 4 — Maaş Günü & Dinamik Bilgilendirme
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Maaş Günü Kutusu (1 - 31)** | Girilen gün mevcut ayda geçtiyse "sadece bekleyen işlemlere eklenecek", gelmediyse "hem bu aya hem bekleyen işlemlere eklenecek" ipucunu canlı gösterir. |
| **Başlayalım** | Profili kaydeder, `buildPaymentDayTransactions` kuralına göre başlangıç maaş kayıtlarını (mevcut veri yoksa) oluşturur ve Paywall ekranını açar. |

### 3.5. Pro Abonelik / Paywall Ekranı
`AppLogo` rozetli mor üst alan, 3 avantaj maddesi, Haftalık/Aylık/Yıllık plan kartları (**iOS üzerinde fiyatlar ve deneme uygunluğu doğrudan Apple StoreKit / RevenueCat üzerinden çekilir**; harici kur API'si kullanılmaz, sahte satın alma geçişi yoktur). Fiyatlar yüklenemediğinde **Tekrar Dene** kartı gösterilir. Alt kısımda **Ücretsiz Sürümle Devam Et** butonu yoktur; ekrandan **yalnızca sağ üstteki çarpı (`X`) butonu** ile çıkılır. Apple App Store kuralı (3.1.2) gereği deneme uygunluğu varsa **3 günlük ücretsiz deneme** rozeti ve deneme bitiminde çekilecek tam yıllık fiyat, uygunluk yoksa doğrudan otomatik yenileme açıklaması, **`Satın Alımları Geri Yükle`** butonu (`restorePurchases()`), marka uyumlu `ConfirmSheetModal` onay kartı ve **Gizlilik Politikası** (`https://sites.google.com/view/mobilcuzdanim/home-page`) ile **Kullanım Şartları** (Apple Standard EULA: `https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`) bağlantıları yer alır.

### 3.6. Ana Sayfa (Bütçe Özeti)
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Göz İkonu** | Tüm para tutarlarını gizler veya gösterir. |
| **İstatistikleri Gör** | İstatistikler sekmesine geçer. |
| **Tümünü Gör** | Tüm İşlemler tam ekran sayfasını açar. |
| **Örnek Kartlar (liste boşsa)** | `Son Harcamalar` ve `Bekleyen İşlemler` alanlarında kesikli çerçeveli `ÖRNEK` kartlar gösterir; dokununca işlem ekleme ekranını açar. |
| **Yüzen `+` Butonu (FAB)** | Harcama Ekle (Seçim) ekranını açar. |

### 3.7. Harcama Ekle Seçim, Gider Ekle & Gelir Ekle Ekranları
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Otomatik Tutar Formatlama (`amountInput.ts`)** | Uygulamadaki tüm tutar giriş alanlarında (Kurulum, Maaş Güncelleme, Gelir/Gider Ekle, İşlem Düzenle, Borç Ekle) binlik ve ondalık ayraçlar seçili dile göre otomatik eklenir (`1000` → `1.000` / `1,000` / `1 000`). |
| **Son Harcama / Güncel İşlem Kaydetme** | **Sınırsızdır**; ücretsiz kullanıcılar dilediği kadar geçmiş/bugün tarihli işlem ekleyebilir. |
| **Ödeme Günü (1-31) Anahtarı (`PRO`)** | Açıldığında tarih takvimi yerine 1–31 gün girişini gösterir; ileri tarihli bekleyen işlem oluşturduğu için **Pro özelliğidir**. |
| **Tarih Seçin Kutusu** | Takvim modalını açar. Gelecek tarih seçilirse (`pending: true`) **Pro özelliğidir**; ücretsiz kullanıcıda `ConfirmSheetModal` ile Pro'ya geçiş önerir. |

### 3.8. Tüm İşlemler & İşlem Detayı Ekranları
- Tür filtreleri (`Tümü` / `Gelir` / `Gider`), takvimle güne göre filtreleme, bekleyen işlemi `Şimdi Onayla` ve marka temalı `ConfirmSheetModal` ile silme onayı içerir.
- **Satır İçi (Inline) İşlem Düzenleme:** İşlem Detayı ekranında sağ üstteki düzenle ikonu veya `İşlemi Düzenle` butonuna dokunulduğunda **başka bir sayfaya gitmeden** aynı ekran üzerinde tür, otomatik formatlı tutar, kategori, tarih ve açıklama doğrudan düzenlenip kaydedilebilir (Ücretsiz planda geçmiş/bugün bir işlemi gelecek tarihe almak `PRO` kontrolüne tabidir).

### 3.9. İstatistikler Ekranı
- KPI kartları (`Toplam Gelir`, `Toplam Gider`) herkese açıktır.
- **Aylık Özet** (6 aylık çift çizgi grafiği), **Gider Kategori Dağılımı** halka grafiği ve detaylı kategori kırılım listesi **Pro üyelere özeldir**; ücretsiz kullanıcılar kilitli `PRO` kartına dokunarak Paywall ekranını açar.

### 3.10. Borç & Taksit Takibi + Yeni Borç & Taksit Ekle
| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Üst Başlık (`AppLogo` + `Mobil Cuzdanim`)** | Sağda canlı kalan bütçe hapını gösterir. |
| **Borç Ekle** | Ücretsiz sürümde en fazla **1 güncel borç ve 1 bekleyen borç** eklenebilir; her iki kota da doluysa `ConfirmSheetModal` ile Paywall önerir. |
| **Dile Duyarlı Kredi Türü & Banka Listeleri** | `src/config/debtLocaleOptions.ts` üzerinden 13 desteklenen dilin her birinde ülkeye özgü 6 kredi türü ve 7–8 popüler banka (+ en sonda yerelleştirilmiş `Diğer / Other`) listelenir; dil değiştiğinde seçili değerler otomatik sıfırlanır. |
| **Bekleyen Borç Toggle (Yeni Borç)** | Açık olduğunda **Başlangıç Tarihi** seçme alanı **gizlenir**; kayıt sırasında gelecek tarih otomatik hesaplanır. |
| **Yerel Borç & Taksit Bildirimleri** | Bildirimler açıkken borç başlangıç tarihinden **1 gün önce saat 09:00'da** ve ödenmemiş her taksit ödeme tarihinden **1 gün önce saat 09:00'da** yerel bildirim planlanır (`src/utils/debtNotifications.ts` + `src/services/notifications.ts`). Aynı gün çakışan başlangıç ve 1. taksit için tek bildirim üretilir, tamamlanan borç/taksitler atlanır ve iOS'un 64 bildirim sınırını aşmamak için en yakın **60** hatırlatıcı sıralı olarak kurulur. Gizlilik modu açıksa tutarlar kilit ekranında maskelenir; bildirime dokunulunca doğrudan **Borçlar** sekmesi açılır. |
| **Tek Tıkla Geri Al (`↩`)** | Onay modalı çıkarmadan son ödenen taksiti **anında** geri alır. |
| **Salt Okunur Taksit Planı (`Plan`)** | Plan modalı **yalnızca görüntüleme** amaçlıdır; satırlara dokunarak ödeme durumu değiştirilemez. Ödeme yalnızca borç kartındaki **`+ 1 Taksit Öde`** butonuyla yapılır (tutar 2 ondalığa yuvarlanarak gidere eklenir). |
| **Tamamlanan Borç Durumu** | Tüm taksitler ödendiğinde yeşil **`Tamamlandı`** rozeti gösterilir; `+ 1 Taksit Öde` ve `↩` gizlenir, **yalnızca `Plan` (salt okunur) ve `Sil` aktif kalır**. |
| **Silme (Çöp Kutusu) İkonu** | Borç kartının **içinde** (`Sil` butonuyla) ve **Taksit Planı modal başlığının içinde** (`X` yanında) konumlandırılmıştır. |
| **Örnek Kartlar (liste boşsa)** | `Güncel Borçlar` ve `Bekleyen Borçlar` altında kesikli çerçeveli `ÖRNEK KART` gösterir; dokununca borç ekleme akışını başlatır. |
| **Üst Ay Seçici & Aylık Ödeme Takvimi (`<` / `>`)** | Her ikisi ortak ay/yıl durumunu paylaşır; ücretsiz kullanıcı ay seçiciye veya oklara bastığında **Pro Paywall** ekranı açılır. |

### 3.11. Ayarlar & Profil Ekranı
- Profil avatarı olarak **`AppLogo`** gösterilir.
- **Maaş Güncelleme Senkronizasyonu:** Maaş tutarı veya maaş günü güncellendiğinde mevcut **Bekleyen İşlemler** içindeki maaş kaydının hem tutarı hem ödeme günü otomatik olarak güncellenir.
- **Ödeme Hatırlatıcıları Anahtarı:** `notificationsEnabled` ayarı doğrudan `expo-notifications` ile bağlıdır. Açıldığında OS bildirim izni kontrol edilir/istenir (Android 13+ için önce `debt-reminders` kanalı oluşturulur); izin reddedilirse anahtar kapalı kalır ve `ConfirmSheetModal` ile cihaz ayarlarını açma seçeneği sunulur. Kapatıldığında veya veriler sıfırlandığında planlanan tüm `debt_reminder` bildirimleri anında iptal edilir.
- **Dil Seçici:** Başlık yalnızca **`Dil Seçin`** (13 dilin yerel karşılığı) olarak gösterilir.
- **Sade Veri Yönetimi:** `Örnek Verileri Yükle` ve `Çıkış Yap` butonları kaldırılmıştır; yalnızca marka temalı **`ConfirmSheetModal`** ile onaylanan **`Verileri Varsayılana Sıfırla`** butonu bulunur ve tüm verileri (`AsyncStorage` dahil) temizleyerek kullanıcıyı doğrudan ilk kurulum ekranına yönlendirir.
- **Yasal Bilgiler** kartında **Gizlilik Politikası** (`https://sites.google.com/view/mobilcuzdanim/home-page`) ve **Kullanım Şartları** (Apple Standard EULA: `https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`) dış bağlantıları yer alır.
- **13 dil** ve **12 para birimi** desteklenir.

---

## 4. Alt Gezinme Çubuğu (Tab Bar)
| Sekme | Ekran |
|---|---|
| **Ana Sayfa** | Bütçe özeti, son harcamalar, bekleyen işlemler ve örnek kartlar |
| **İstatistikler** | KPI kartları, aylık çizgi grafik, Pro kilitli kategori dağılımı |
| **Borçlar** | Borç & taksit kartları, salt okunur taksit planı, örnek kartlar, Pro kilitli ay takvimi |
| **Ayarlar** | Profil, maaş senkronizasyonu, `Dil Seçin`, para birimi, gizlilik, bildirimler, verileri sıfırlama |

---

## 5. Derleme, Kalite Kontrol ve iOS Yayına Hazırlık
- **`app.json`:** `name`: `"Mobil Cuzdanim"`, `slug`: `"morbutce"`, `owner`: `"gizemm04"`, `extra.eas.projectId`: `"e208e2c0-84ec-44b4-ac8c-2de669804b2c"`, `android.package`: `"com.mobilcuzdanim.app"`, `ios.bundleIdentifier`: `"com.mobilcuzdanim.app"`, `ios.supportsTablet`: `false` (yalnızca iPhone / iPad desteği kapalı), `ios.config.usesNonExemptEncryption`: `false`, `ios.infoPlist.ITSAppUsesNonExemptEncryption`: `false`, `ios.infoPlist.CFBundleDisplayName`: `"Mobil Cuzdanim"` (`appVersionSource: "remote"` kullanıldığı için yerel `ios.buildNumber` alanı kaldırılmıştır). `expo-notifications@~0.32.17` yalnızca yerel bildirimler için kullanıldığından `app.json` `plugins` dizisine eklenmez (modüller autolinking ile bağlanır); ayrıca prebuild sırasında otomatik eklenen `aps-environment` yetkisini temizlemek için `./plugins/withLocalNotificationsOnly.js` eklentisi tanımlıdır ve EAS provisioning profile `HNGXVHZGP8` ile uyumluluk korunur.
- **RevenueCat (`react-native-purchases@11.1.1`):** CocoaPods (`PurchasesHybridCommon 20.16.0`) ve Expo SDK 54 / RN `0.81.5` uyumlu sürüm kullanılır. Uygulama açılışında `process.env.EXPO_PUBLIC_RC_IOS_KEY` ile başlatılır (`src/services/purchases.ts`), `CustomerInfo` dinleyicisiyle abonelik durumu ve aktif plan (`weekly` / `monthly` / `yearly`) canlı senkronize edilir; canlı `default` offering paketleri (`$rc_weekly`, `$rc_monthly`, `$rc_annual`) doğrulanmıştır.
- **İkon & Görseller:** `assets/icon.png` (1024×1024 opak RGB), `assets/logo.png`, `assets/splash-icon.png`, `assets/adaptive-icon.png`, `assets/favicon.png`.
- **`eas.json`:** `package.json` ile aynı ana klasörde; `development`, `preview` ve `production` profillerinin **tamamında** `"android": { "buildType": "apk" }`, `build.production.autoIncrement: true`, `submit.production.ios.ascAppId: "6851261579"` ve `submit.production.ios.appleTeamId: "G24SB62KJ4"` tanımlıdır.
- **Doğrulama:** `npx expo-doctor`, `npx tsc --noEmit`, `node scripts/verify-i18n.mjs` (13 dil × 424 anahtar, sıfır `Tier 1`, `debtLocaleOptions.ts`, sıfır `Alert.alert`, `amountInput`, maaş senkronizasyonu ve borç bildirimi planlama testleri, statik sürüm korumaları), `npx expo-modules-autolinking resolve --platform ios|android`, `npx expo export --platform ios` ve `npx expo prebuild --platform ios --clean --no-install` (dry run, `aps-environment` yokluğu doğrulaması).
- **Android APK:** Release `.aab` paketi Google `bundletool --mode=universal` ile tek parça `.apk` dosyasına dönüştürülür, `zipalign` ile hizalanır ve Android `debug.keystore` kullanılarak `apksigner` ile imzalanır (`MobilCuzdanim-universal-signed.apk`).

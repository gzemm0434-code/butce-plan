# BütçePlan — Mobil Uygulama Tasarım ve Ekran Planı

## 1. Proje Özeti

**BütçePlan**, Expo (React Native + TypeScript) ile geliştirilmiş, **Android ve iOS** uyumlu, modern mor/beyaz arayüzlü bir kişisel bütçe, gelir-gider ve borç/taksit takip uygulamasıdır.

- **Paket / Bundle ID:** `com.gizemm04.butceplan`
- **Teknoloji Yığını:** Expo SDK 54, React Native 0.81, React 19, TypeScript 5.9, `expo-linear-gradient`, `react-native-safe-area-context`, `@react-native-async-storage/async-storage`, `react-native-svg`, `@expo/vector-icons`
- **Tasarım Dili:** Mor gradyan (`#8970C2` → `#522C8F`), yumuşak lavanta vurgular (`#F1ECF9`), beyaz kart yüzeyleri (`#FFFFFF`), gelir için yeşil (`#22A06B`), gider için mercan kırmızısı (`#DF5065`).
- **Güvenli Alan (Safe Area) Desteği:** Tüm ekranlar `useSafeAreaInsets` ve `ScrollView` / `KeyboardAvoidingView` ile üst durum çubuğu ve alt gezinme çubuğuna çakışmayacak şekilde yapılandırılmıştır.
- **Veri Saklama:** Tüm kullanıcı profili, işlemler, borçlar, dil ve tercih ayarları cihazda yerel olarak (`AsyncStorage`) saklanır.
- **Çoklu Dil Desteği (Tier 1 + Türkçe):** Toplam **13 dil** desteklenir ve Ayarlar ekranından (veya Kurulum Adım 1'den) anlık olarak değiştirilebilir:
  - Türkçe (`tr`), English (`en`), Deutsch (`de`), Français (`fr`), Español (`es`), Italiano (`it`), Nederlands (`nl`), Svenska (`sv`), Norsk (`nb`), Dansk (`da`), 日本語 (`ja`), 한국어 (`ko`), Português (`pt`).

---

## 2. Ekranlar, Butonlar ve Etkileşim Akışları

### 2.1. Kurulum Adım 1 / 4 — Hoş Geldin & Dil Seçimi
Kullanıcı uygulamayı ilk kez açtığında (veya Ayarlar'dan "Kurulumu Tekrarla" dediğinde) gösterilir. Üstte `%25` ilerleme çubuğu, ortada cüzdan illüstrasyonu ve uygulamanın 3 temel özelliği yer alır.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Dil Seçici Hap Buton (Bayrak + Dil Adı)** | 13 dilli arama destekli Dil Seçim Modalını açar; seçilen dil tüm uygulamaya anlık uygulanır ve kaydedilir. |
| **Devam Et** | Kurulum Adım 2 / 4 (Ad ve Soyad) ekranına geçer. |

---

### 2.2. Kurulum Adım 2 / 4 — Ad ve Soyad
Üstte geri butonu, `Adım 2 / 4`, `%50` ilerleme çubuğu, cüzdan illüstrasyonu, isim giriş kartı ve alt bilgi notu bulunur.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Adım 1 / 4 ekranına döner (Android donanım geri tuşuyla da aynı davranışı gösterir). |
| **Adınız ve Soyadınız (Metin Kutusu)** | Kullanıcının adını ve soyadını alır; ana sayfadaki selamlamada ve profilde kullanılır. |
| **Devam Et** | İsim boş değilse Adım 3 / 4 ekranına geçer; boşsa uyarı mesajı gösterir. |

---

### 2.3. Kurulum Adım 3 / 4 — Aylık Net Maaş, Para Birimi & Gelir Türü
Üstte geri butonu, `Adım 3 / 4`, `%75` ilerleme çubuğu, büyük mor tutar girişi, para birimi seçici, hızlı seçim butonları ve iki gelir türü radyo kartı bulunur.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Adım 2 / 4 ekranına döner. |
| **Para Birimi Açılır Butonu (ör. `TRY (₺) v`)** | Desteklenen 12 para birimini (`TRY`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `CHF`, `JPY`, `KRW`, `SEK`, `NOK`, `DKK`) listeleyen modalı açar; seçilince tutar sembolü ve hızlı seçim tutarları güncellenir. |
| **Gelir Tutarı Alanı** | Kullanıcının aylık net maaşını sayısal olarak girmesini sağlar. |
| **Hızlı Tutar Butonları (3 Adet)** | Seçili para birimine uygun hazır maaş tutarlarını (ör. TRY için `₺30.000`, `₺50.000`, `₺70.000`) giriş alanına tek dokunuşla yazar. |
| **Sabit Aylık Maaş Kartı** | Gelir türünü `'fixed'` (düzenli sabit maaş) olarak işaretler. |
| **Değişken / Serbest Gelir Kartı** | Gelir türünü `'variable'` (esnek/manuel gelir) olarak işaretler. |
| **Devam Et** | Geçerli tutar girilmişse (veya değişken gelir seçiliyse) Adım 4 / 4 ekranına geçer; aksi halde doğrulama uyarısı gösterir. |

---

### 2.4. Kurulum Adım 4 / 4 — Maaş Günü & Bir Sonraki Maaş Tarihi
Üstte geri butonu, `Adım 4 / 4`, `%100` ilerleme çubuğu, gün giriş kartı, bir sonraki maaş tarihi önizleme kartı ve bilgi kutusu yer alır.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Adım 3 / 4 ekranına döner. |
| **Maaş Günü Kutusu (1 - 31)** | Maaş gününü alır; geçerli bir değer (1–31) girildiğinde bir sonraki maaş tarihini (kısa aylarda ay sonuna hizalayarak) seçili dilde anlık hesaplayıp gösterir. Geçersizse uyarı metni gösterir. |
| **Başlayalım** | Profili `AsyncStorage` içine kaydeder. Sabit maaş ve tutar > 0 ise mevcut ayın maaşını gelir olarak, bir sonraki ayın maaşını ise "Bekleyen İşlem" olarak ekler. Ardından Pro Abonelik / Paywall ekranını açar. |

---

### 2.5. Pro Abonelik / Paywall Ekranı
Üstte kavisli mor alan içinde `PRO` rozeti, kapat (`X`) butonu, başlık ve 3 avantaj maddesi; altta 3 plan kartı ve aksiyon butonları bulunur.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Kapat (`X`)** | Paywall ekranını kapatıp Ana Sayfa'ya (veya Ayarlar'dan açıldıysa Ayarlar'a) döner. |
| **Haftalık Plan Kartı** | Haftalık planı (`selectedPlan = 'weekly'`) seçer. |
| **Aylık Plan Kartı** | Aylık planı (`selectedPlan = 'monthly'`) seçer. |
| **Yıllık Plan Kartı (`EN AVANTAJLI`)** | Varsayılan seçili plandır; 3 günlük ücretsiz deneme ve tasarruf oranı vurgusuyla yıllık planı seçer. |
| **Ücretsiz Denemeyi Başlat / Pro'ya Geç** | Demo modunda Pro durumunu aktif eder (`isPro = true`), onay mesajı gösterir ve Ana Sayfa'ya yönlendirir. |
| **Ücretsiz Sürümle Devam Et** | Abonelik başlatmadan uygulamayı ücretsiz sürümle açar. |

---

### 2.6. Ana Sayfa (Bütçe Özeti)
Üstte selamlama (`Merhaba, {Ad} 👋`), gizlilik göz ikonu, mor gradyan Bütçe Özeti kartı (zümrüt yeşili `%` halka ilerleme grafiği dahil), İstatistiklere geçiş kartı, Son Harcamalar, Bekleyen İşlemler ve ortalanmış yüzen `+` butonu yer alır.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Göz İkonu (Gizlilik Modu)** | Tüm para tutarlarını gizler (`••••••`) veya yeniden görünür hale getirir; tercih kalıcı olarak saklanır. |
| **İstatistikleri Gör Kartı** | Alt sekme çubuğundaki İstatistikler sekmesine geçer. |
| **Tümünü Gör** | **Tüm İşlemler** tam ekran sayfasını açar. |
| **Son Harcamalar Satırı** | Seçili işlemin **İşlem Detayı** sayfasını açar. |
| **Bekleyen İşlemler Satırı** | Seçili bekleyen işlemin **İşlem Detayı** sayfasını açar (buradan onaylanabilir veya silinebilir). |
| **Yüzen `+` Butonu (FAB)** | **Harcama Ekle (Seçim)** ekranını açar (`Gider Ekle` / `Gelir Ekle`). |

---

### 2.7. Harcama Ekle Seçim, Gider Ekle & Gelir Ekle Ekranları

- **Harcama Ekle (Seçim Ekranı)**

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`←`)** | Ana Sayfa'ya döner. |
| **Gider Ekle Kartı** | 10 gider kategorili **Gider Ekle (Harcamanı Gir)** ekranını açar. |
| **Gelir Ekle Kartı** | 9 gelir kategorili **Gelir Ekle (Gelirini Gir)** ekranını açar. |

- **Gider Ekle / Gelir Ekle Ekranları**

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`←`)** | **Harcama Ekle** seçim ekranına döner. |
| **Tutar Alanı** | Seçili para birimi sembolüyle işlem tutarını alır. |
| **Kategori Seçin Çipleri** | Gider için 10 kategori (`Kira`, `Borç/Kredi`, `Fatura`, `Market/Gıda`, `Giyim`, `Benzin/Ulaşım`, `Yeme/İçme`, `Eğlence/Abonelik`, `Sağlık`, `Diğer`); Gelir için 9 kategori (`Maaş`, `Prim/İkramiye`, `Kira`, `Ek Gelir`, `Yatırım`, `Freelance/Proje`, `Ek iş`, `Burs/Destek`, `Diğer`). |
| **Tarih Seçin Kutusu** | Etkileşimli **Takvim Modalını** açar. Gelecek tarih seçilirse işlem otomatik olarak **Bekleyen İşlemler** listesine kaydedilir. |
| **Açıklama (İsteğe Bağlı)** | İşlem detayında görüntülenecek not metnini alır. |
| **Harcamayı Kaydet / Geliri Kaydet** | İşlemi doğrular, kaydeder ve Ana Sayfa bütçe özetini anlık günceller. |

---

### 2.8. Tüm İşlemler & İşlem Detayı Ekranları

- **Tüm İşlemler**

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`←`)** | Ana Sayfa'ya döner. |
| **Tümü / Gelir / Gider Filtreleri** | İşlem listesini türe göre süzer. |
| **Tarih Seç (Takvim İkonu)** | Takvim modalını açarak işlemleri seçilen güne göre filtreler; aktif tarih rozetine dokunarak filtre temizlenir. |
| **İşlem Satırı (`>`)** | İlgili işlemin **İşlem Detayı** ekranını açar. |

- **İşlem Detayı**

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`←`)** | Önceki ekrana (Tüm İşlemler veya Ana Sayfa) döner. |
| **Bilgi Kartları** | Tutar, Kategori, Tarih, İşlem Türü ve Açıklama (`Açıklama eklenmedi` durumu dahil) kartlarını gösterir. |
| **Şimdi Onayla** (Bekleyen işlemlerde) | Bekleyen işlemi tamamlanmış olarak bakiyeye işler. |
| **İşlemi Sil** | Onay penceresi sonrası işlemi kalıcı olarak siler ve önceki ekrana döner. |

---

### 2.9. İstatistikler Ekranı
Başlık, geri ok, 4 dönem filtresi, 2 büyük ortalanmış KPI kartı (`Toplam Gelir`, `Toplam Gider`), 6 aylık **Aylık Özet** çift çizgi grafiği (`Gelir` & `Gider`), yan yana **Gider Kategori Dağılımı** halka grafiği ve kategori kırılım listesini içerir.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`←`)** | Ana Sayfa'ya döner. |
| **Tümü / Bu Ay / Son 3 Ay / 1 Yıl** | Tüm KPI kartlarını, trend grafiğini ve kategori dağılımını seçilen döneme göre yeniden hesaplar. |
| **Borçlar Özet Kartı** | Borç & Taksit Takibi sekmesine geçer. |

---

### 2.10. Borç & Taksit Takibi + Yeni Borç & Taksit Ekle
Üstte uygulama adı ve sağda canlı **Kalan Bütçe** hapı, mor gradyan Borç Özeti kartı, `Borç Ekle` + ay seçici satırı, yatay kaydırılabilir 3 kategori kartı, arama kutusu, filtre çipleri, durum/sıralama açılır menüleri (**6 sıralama seçeneği**), **Güncel Borçlar**, **Bekleyen Borçlar** ve **Aylık Ödeme Takvimi** kartı yer alır.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Borç Ekle** | Tam ekran **Yeni Borç & Taksit Ekle** sayfasını açar (`Kredi`, `Kredi Kartı`, `Kişisel Borç` dinamik alanları, canlı **Taksit Hesaplama**, `3–60 Ay` hızlı seçim çipleri, `Ödeme Günü`, `Ödenen Taksit`, isteğe bağlı bekleyen borç / başlangıç tarihi takvimi). |
| **Ay Seçici Hap (`Aralık 2026` vb.)** | Önceki/sonraki yıla geçiş yapılabilen ay seçici modalını açar ve takvimi senkronize eder. |
| **Kategori Özet Kartları (`Kredi`, `Kredi Kartı`, `Kişisel Borç`)** | İlgili kategoriye göre borç listesini hızlıca filtreler. |
| **Arama Çubuğu** | Borç adı, açıklama veya banka adına göre anlık arama yapar. |
| **Filtre Çipleri (`Tümü`, `Kredi`, `Kredi Kartı`, `Kişisel Borç`)** | Aktif kategori filtresini değiştirir. |
| **Durum Açılır Menüsü** | `Tüm Durumlar`, `Aktif`, `Ödendi` veya `Gecikmiş` filtresini açar. |
| **Sıralama Açılır Menüsü (6 Seçenek)** | `Vade: Yakın → Uzak`, `Vade: Uzak → Yakın`, `Tutar: Düşük → Yüksek`, `Tutar: Yüksek → Düşük`, `Taksit: Az → Çok`, `Taksit: Çok → Az`. |
| **Plan** | **Taksit Planı** alt panelini açar (yeşil `Ödendi` ve beyaz `Bekliyor` satırları; satıra dokununca ödendi/bekliyor durumu anlık değişir). |
| **Sil** | Onay aldıktan sonra borcu kalıcı olarak siler. |
| **Geri Al (`↩`)** | Ödenen taksit sayısı > 0 ise onay alarak son ödenen taksiti geri alır. |
| **`+ 1 Taksit Öde`** | Ödenen taksit sayısını 1 artırır; kullanıcı isterse aynı anda ilgili tutarı gider işlemi olarak bütçeye de kaydeder. |
| **Bekleyen Borç Kartı** | `Başlangıç` tarihi ve `Beklemede` rozeti gösterir; dokununca **Aktif Et**, **Plan** veya **Sil** seçenekleri açılır. |
| **Aylık Ödeme Takvimi (`< Ara 2026 >`)** | Seçili aydaki tüm planlı borç ödemelerini listeler; satıra dokununca ilgili borcun **Taksit Planı** panelini açar. |

---

### 2.11. Ayarlar & Profil Ekranı
Üstte mor avatarlı selamlama (`Merhaba, {Ad}` / `Hoşgeldiniz`), **Profil Bilgileri** kartı, **Para Birimi / Maaş Ayarları / Uygulama Dili** kartı, **Gizlilik Tercihleri** kartı ve altta ortalanmış aksiyon butonlarından oluşur.

| Buton / Öğe | Tıklanınca Ne Olur? |
|---|---|
| **Kullanıcı Adı ve Soyadı** | Profil ve maaş düzenleme modalını açar. |
| **Plan Değiş** | Abonelik / Paywall ekranını açar (`Pro Üyelik` veya `Ücretsiz Plan`). |
| **`₺ TRY` / `$ USD` / `€ EUR` Hızlı Butonları** | Para birimini tek dokunuşla günceller. |
| **`+ Diğer`** | Desteklenen 12 para birimini listeleyen arama destekli seçim modalını açar. |
| **Maaş Ayarları → Güncelle** | Ad/Soyad, Aylık Maaş ve Maaş Günü güncelleme modalını açar. |
| **Uygulama Dili → Değiştir** | **13 dilli** (Türkçe + 12 Tier 1 ülke dili) arama destekli Dil Seçim modalını açar; seçim anında tüm ekranları günceller. |
| **Bakiyeleri Gizle (Anahtar)** | Tüm tutarları maskeler (`••••••`) veya gösterir. |
| **Ödeme Hatırlatıcıları (Anahtar)** | Bildirim tercihini açıp kapatır ve saklar. |
| **Örnek Verileri Yükle** | Seçili dil ve para biriminde örnek gelir, gider, güncel/bekleyen borç ve takvim kayıtları ekler. |
| **Verileri Varsayılana Sıfırla** | Onay sonrası tüm profil, işlem ve borç verilerini temizler. |
| **Çıkış Yap** | Onay sonrası kurulum (Onboarding Adım 1 / 4) ekranına döner. |

---

## 3. Alt Gezinme Çubuğu (Tab Bar)

| İkon / Sekme | Tıklanınca Ne Olur? |
|---|---|
| **Ana Sayfa (Ev)** | Bütçe özeti, son harcamalar ve bekleyen işlemler ekranına geçer. |
| **İstatistikler (Grafik)** | Gelir-gider analizi ve kategori dağılımı ekranına geçer. |
| **Borçlar (Kart)** | Borç ve taksit takibi ekranına geçer. |
| **Ayarlar (Dişli)** | Profil, dil (Tier 1 + Türkçe), para birimi, tercihler ve veri yönetimi ekranına geçer. |

---

## 4. Derleme ve Dağıtım (`app.json` & `eas.json`)

- **`app.json`:** `expo.owner` = `"gizemm04"`, `expo.extra.eas.projectId` = `"e208e2c0-84ec-44b4-ac8c-2de669804b2c"`, `expo.android.package` = `"com.gizemm04.butceplan"`.
- **`eas.json`:** `package.json` ile aynı ana klasörde yer alır; `development`, `preview` ve `production` profillerinin **tamamında** `"android": { "buildType": "apk" }` tanımlıdır.
- **Evrensel APK:** Release `.aab` paketi Google `bundletool --mode=universal` ile tek parça `.apk` dosyasına dönüştürülür, `zipalign` ile hizalanır ve Android `debug.keystore` kullanılarak `apksigner` ile imzalanır.

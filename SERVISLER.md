# BeeCup web servisleri

## Ücretsiz kullanım

- BeeBul, Leaflet ve OpenStreetMap ile görüntülenir. Yol tarifi Google Maps bağlantısını açar. Harita yüklenmezse listedeki yol tarifi çalışmaya devam eder. OpenStreetMap atfını, tarayıcı önbelleğini ve yönlendiren alan adını koruyun. Toplu indirme yapmayın. Trafik artarsa [kullanım koşullarını](https://operations.osmfoundation.org/policies/tiles/) yeniden değerlendirin.
- Ürün ve konum sorguları tarayıcı belleğinde 30 saniye paylaşılır. Yönetici kayıtları güncellediğinde önbellek temizlenir. Seçili konumun stokları ana sayfa ve menüde ayrı bir anlık dinleyiciden gelir.
- Ürün formunda galeriden görsel seçilebilir veya URL girilebilir. Galeri, yayın sırasında public/yemekler klasöründen oluşturulur. Buluta yeni görsel yükleme varsayılan olarak kapalıdır. Depolama gideri ve erişim izinleri onaylanmadan VITE_STORAGE_UPLOADS açılmamalıdır.

## Menü asistanı

Müşterinin yazdığı mesajlar tarayıcıda yorumlanır. Yalnızca menüye girilmiş değerler gösterilir. Mesajlar Analytics veya Gemini'ye iletilmez. Fiyatlı bir ana öğün seçmek için dış servis gerekmez.

Yöneticiye yönelik isteğe bağlı Gemini denemesi için önce [Firebase planını](https://firebase.google.com/docs/ai-logic/pricing), uygun modelin ücretsiz kotasını ve [kullanım koşullarını](https://ai.google.dev/gemini-api/terms) kontrol edin. Spark planı, faturalandırma bağlantısının kapalı oluşu ve kullanıcı uygunluğu doğrulanmadan çalıştırmayın. Firebase AI Logic'te Gemini Developer API ve App Check uygulanmalıdır. Uygulama düzeyindeki kontroller tek başına bir yetkilendirme sınırı oluşturmaz.

- VITE_APPCHECK_SITE_KEY yalnızca reCAPTCHA v3 genel site anahtarıdır. Gizli anahtarları VITE değişkenlerine veya Git'e yazmayın.
- VITE_GEMINI_FREE_VERIFIED yalnızca yukarıdaki kontrollerden sonra true yapılabilir. Bu ayar plan değişikliklerini otomatik izlemez. Faturalandırma bağlanmadan önce kaldırın.
- Doğrulanmış yönetici web asistanında “Gemini ile seç” düğmesini görebilir. Model yalnızca sıra numarası, ürün adı, kategori ve fiyat alır. Hatalı sonuçta yerel öneri gösterilir.

## Ölçüm ve yönetim

Analiz tercihi sayfanın altındadır. İzin verilmeden ölçüm başlatılmaz. Tarayıcının takip engelleme tercihi önceliklidir. Firebase'de web uygulamasının bağlı olduğu GA4 veri akışını kontrol edin. Gerekirse VITE_GA_MEASUREMENT_ID alanına bu akışın G- ile başlayan ölçüm kimliğini girin. Aynı ziyaretin iki kez sayılmasını önlemek için GA4 gelişmiş ölçümünde geçmiş değişikliğine göre otomatik sayfa görüntülemeyi kapatın. Form etkileşimlerini ve otomatik arama ölçümünü de kapalı tutun.

Yönetici panelindeki Analizler sekmesi stok ve ürün dağılımını doğrudan panel kayıtlarından gösterir. Ziyaretçi raporları için Analytics Data API ve mülkü okuma izni gerekir. Sayısal GA4 mülk numarasını panelde girin veya VITE_GA_PROPERTY_ID ile tanımlayın. Yönetici okuma iznini Google ile doğrular. Uygulama erişim belirtecini kaydetmez. Son 7 veya 28 günün ürün görüntülemeleri, konum seçimleri, yol tarifi tıklamaları ve saatlik sayfa görüntülemeleri ayrı gösterilir. Bunlar satış verisi değildir.

## Erişim kuralları ve test

security klasörü üretimden bağımsızdır. Siteyi yayımlamak Firebase kurallarını değiştirmez. Mevcut kurallar yedeklenip iki uygulamanın kullandığı koleksiyonlar ve doğrulanmış yönetici erişimi karşılaştırılmadan canlıya taşımayın. Taslak, listelenmeyen yolları kapatır. Ürün ve konum belgelerinin tamamı herkese açıktır. Kişisel veri eklemeyin.

Web için Node 24 ile proje dizininde aşağıdaki komutları çalıştırın.

```sh
npm ci
node --test tests/*.test.mjs
npm run build
```

Güvenlik testleri için Java 21 ve Node 24 ile ayrı bir terminalde proje kökünden başlayın.

```sh
cd security
npm install
npm test
```

Testler demo-beecup adlı yerel projeyi kullanır. Geri dönüş için önceki web sürümü backup/ucretsiz-servisler-aee216c dalındadır. Yeni değişiklikleri korumak için ilgili sürüm değişikliğini geri alan bir commit oluşturun.

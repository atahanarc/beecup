# Sipariş ve stok rezervasyonu

Bu modül yalnızca sunucu içinde kullanılır. Mobil inceleme ekranı sipariş göndermez. HTTP uç noktası, ödeme ve otomat bağlantıları henüz yoktur.

- orderService(db) için sunucudaki Admin Firestore istemcisini kullan. reserve çağrısına sunucunun ürettiği sabit deneme kimliğini, doğrulanmış oturum sahibini ve sepet özetini ver. Tutarlar TRY kuruş cinsindendir. En fazla 50 farklı ürün kabul edilir.
- Ödenmemiş rezervasyon varsayılan olarak 5 dakika sürer. Süresi geçen kayıtlar bir sonraki stok hesabına katılmaz. Sipariş durumunu güncellemek için zamanlanmış bir işlemle expire olayı gönderilmelidir. Ödenen rezervasyonlar teslim sonucu bekler.
- transition çağrısına istemcinin gönderdiği olayı doğrudan aktarma. Ödeme imzası, sipariş eşleşmesi ve otomat kimliği ilgili bağlantı katmanında doğrulanmalıdır. Geç tahsilat veya hiç ürün verilmemesi iade bekleyen kayıt oluşturur. Gerçek iadeyi sağlayıcı üzerinden ayrıca gerçekleştir ve doğrula.
- Teslim belirsiz veya kısmi ise uncertain kullan. Stok inceleme boyunca ayrılmış kalır. Kısmi teslim için ürün bazında mutabakat geliştirilmeden çok ürünlü satışı açma.
- Menü fiziksel stok gösterir. Satışa açmadan önce ayrılmış miktarı düşen kullanılabilir stok görünümünü, yetkili API bağlantısını, süre takibini ve mutabakat süreçlerini tamamla. Canlı Firestore kurallarında orders, machineHolds ve paymentRefs koleksiyonlarına istemci erişiminin kapalı olduğunu doğrula.

## Yerel doğrulama

security dizininde bağımlılıklar kurulduktan sonra çalıştır.

```sh
npx firebase emulators:exec --project demo-beecup --only firestore "node --test firestore.test.mjs"
```

Yeni siparişlerde müşteri özeti aynı işlemde users/{uid}/orderHistory/{orderId} yoluna yazılır. Sahip kimliği Firebase Auth UID olmalıdır. Ürün ve otomat adları sipariş anındaki haliyle saklanır. Mobil sorgu için security/firestore.rules içindeki sınırlı okuma izni gerekir. Önceden oluşturulan kayıtlar otomatik taşınmaz.

## Yıldız ve bakiye

Her yüklemeden önce validateTopup ile en az 40000 kuruş ve TRY kontrolü yapın. Sağlayıcıdan tahsilat, sahip, amaç ve tutar doğrulandıktan sonra creditWallet çağrılmalıdır. Tekil ödeme referansı ile bakiye ve ilk yüklemenin 10 yıldızı aynı işlemde kaydedilir. Eski hesapların geçmiş hakları ve bakiyeleri yayından önce kontrol edilmelidir.

Ödül için reward true ve normal liste fiyatıyla bir adet ürün gönderilir. Sunucu tutarı sıfırlar. Rezervasyon aşamasında yıldız düşülmez. Güvenilir sunucu teslim öncesi redeem olayını oturum sahibi ve otomat kimliğiyle işler. Tekrar eden çağrılarda aynı sipariş kimliği kullanılmalıdır. Teslim komutu donanımda da aynı kimlikle tekilleştirilmelidir. Doğrulanmış teslim sonucunda rewardOrderId siparişle eşleşmelidir. Belirsiz teslimde inceleme gerekir. Ürün verilmediği doğrulanırsa yıldızlar geri eklenir.

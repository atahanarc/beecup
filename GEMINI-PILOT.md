# BeeCup menü asistanı için kapalı pilot

Bu sürüm Türkiye'deki davetli yetişkin test kullanıcıları içindir. Genel yayına açmadan önce Google'ın yaş, bölge ve veri işleme koşullarını yeniden inceleyin. Ücretsiz hizmete ham sohbet, profil, koordinat veya iş verisi göndermeyin.

## Sunucu

Vercel üzerinde yalnızca güvenilen phase/1-stabilization Preview dalında tanımlayın.

- GEMINI_API_KEY için faturalandırma bağlı olmayan ayrı bir Google AI Studio Free Tier projesinden yeni, yalnızca Gemini için yetkili anahtar kullanın. Eski anahtarı yeniden kullanmayın. Anahtarı Git, Expo, VITE veya sohbet üzerinden paylaşmayın.
- VITE_FIREBASE_API_KEY mevcut mobil Firebase projesinin web istemci anahtarı olmalı. Sunucunun Firebase Auth hesap kontrolüne izin verildiğini doğrulayın.
- BEE_ASSISTANT_UIDS yetişkin test kullanıcılarının virgülle ayrılmış Firebase Authentication UID listesidir. Yönetici yetkisi gerekmez.

Ayarlar değişince Preview dağıtımını yenileyin. Vercel korumalarını kaldırmayın. Mobil istemci için doğrudan erişilebilen güvenilir bir test adresi gerekir. Bir dağıtım koruma anahtarını istemciye eklemeyin.

## Uygulama

Güvenilir BeeCup Vercel dağıtımının HTTPS kök adresini Expo ortamında EXPO_PUBLIC_ASSISTANT_ORIGIN olarak tanımlayın. Adresin proje sahibi tarafından yönetildiğini doğrulayın. Uygulama bu sunucuya Firebase oturum belirteci gönderir. Sonuna / veya /api/menu eklemeyin. Expo'yu yeniden başlatın. Test hesabıyla giriş yapıp asistan ekranındaki Gemini seçeneğini etkinleştirin.

## Kontrol

- Konum ve stok sunucudan doğrulanamıyorsa stok sözü verilmemeli.
- Spor sonrası 250 TL bütçeli öneride sadece uygun fiyat ve stoktaki ürünler listelenmeli. Gemini + BeeCup etiketi ancak geçerli bir model sınıflandırması geldiğinde görünür.
- Yetkisiz kullanıcı, eksik anahtar, kota, geçersiz yanıt ve zaman aşımında yerel yanıt çalışır. Denemeyi durdurmak için UID listesini kaldırıp yeniden dağıtın.
- Model yalnızca sınırlı bir yemek tercihleri sözlüğünden seçilen kelimeleri alır. Öneri sıralama türü dışında model çıktısı kabul edilmez. Ürün ve hesap verileri modele iletilmez.
- Yerel hız sınırı sunucu örneği başına kullanıcı başına dakikada altı istektir. Genel yayından önce ortak kota denetimi gerekir. Ücretli projeye otomatik geçiş yoktur. Anahtarın ücretli bir projeye ait olup olmadığını kod doğrulayamaz.

# Hesap kapatma

POST /api/account yalnızca son beş dakika içinde giriş yapmış kullanıcının kendi hesabını işler. Yeniden token almak tek başına yeterli değildir. Profil, yıldız kayıtları ve kullanıcıya gösterilen sipariş geçmişi silinir. İç sipariş, ödeme ve bakiye işlem kayıtları kalır. accountClosures belgesi aynı UID ile yeniden yazmayı engeller. Saklama süresi ve işlem kayıtlarının anonimleştirilmesi yayından önce ayrıca değerlendirilmelidir.

## Dağıtım

- Vercel sunucusunda FIREBASE_ADMIN_JSON gizli değişkenine ilgili projeye ait sınırlı yetkili servis hesabı yapılandırması gerekir. İstemciye, depoya veya günlüklere koymayın. VITE_FIREBASE_PROJECT_ID ile proje kimliği aynı olmalıdır.
- Firestore kurallarını ve sunucuyu birlikte doğrulayın. Mobil istemci EXPO_PUBLIC_ACCOUNT_ORIGIN için https://www.beecupco.com veya https://beecupco.com kabul eder. Yönlendirmesiz çalışan adresi kullanın. Test uygulamasını canlı kullanıcı verilerine bağlamayın.
- Ayrı test ortamında geçici kullanıcıyla gerçek Auth silinmesini ve yeniden giriş engelini kontrol edin. Emülatör testleri Firestore temizliğini sınar, Auth çağrısını taklit eder.
- Sıfırdan farklı bakiye, açık sipariş ve bekleyen iade için önce işlemleri sonuçlandırın. Silme yarım kalırsa kullanıcı tekrar giriş yapıp aynı isteği yineleyebilir. Takılı kalan hesapları sunucu tarafında inceleyin. Eski istemcilerin doğrudan Auth silmesi ve uygulama dışından kaldırılan hesapların temizliği ayrıca izlenmelidir.

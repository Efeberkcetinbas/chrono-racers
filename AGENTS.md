# CHRONO RACERS — Agent Notları

- Proje kökü `ChronoRacers` olarak korunur; `ChronoHunt` değiştirilmez.
- Oyun kuralları render katmanından bağımsız, seed tabanlı ve test edilebilir kalır.
- Oyuncu yarış içinde yalnızca STOP/SPACE kullanır; manuel sürüş eklenmez.
- Timing sonucu monotonik saatten hesaplanır; render FPS sonucu değiştirmez.
- Ekonomi, araç, pist ve ödül değerleri merkezi config dosyasından yönetilir.
- Botlar oyuncu sonucunu gördükten sonra karar veremez ve aynı mesafe kurallarını kullanır.
- Yüksek frekanslı sayaç/araç konumu React state'ini her kare render etmez.
- Değişiklikler `npm run check`, `npm test`, `npm run build` ve tarayıcı QA ile doğrulanır.

## V1.2

- Yarış, ayarlar, oturum ve sonuçların otoritesi sunucudur. İstemciden skor veya mesafe kabul edilmez.
- Saat ve fizik kodu ortak kalır. Online girişler monotonic saat, sıra ve üyelikle doğrulanır.
- Offline ekranlara Socket.IO bağımlılığı eklenmez. Online yarışlar yerel ödül veya araç sahipliği üretmez.
- Protokol değişikliklerinde istemci ve sunucuyu birlikte test edin. Yerel ağ testleri için `npm run test:multiplayer` ve çalışan iki süreçle `npm run test:online` kullanın.
- Özel anahtarlar, .env, ZIP yedekleri ve test videoları depoya girmez. Sağlık yanıtı veya ağ kayıtlarında oturum anahtarı bulunmamalıdır.
- Render tek ücretsiz süreç kullanır. Yeniden başlatma odaları kapatır. Açık yarış varken dağıtım bu bilgiyi dikkate almalıdır.

# Chrono Racers 1.3 — Motorsport Polish

**V1.3 geliştirme dalındadır.** Aşağıdaki genel adres son yayımlanan oyuna gider. [Yerel önizleme](http://127.0.0.1:4174/) için `npm run dev:online` çalıştırın.

Üç pistte asfalt, kerb, çizgi ve bariyerler ortak kesitle üretiliyor. 100 geldiğinde altın halka ve mavi egzoz, süre kaçtığında tekleme ve toparlanma görürsünüz. Ortak uygulama anında yeni sayaç açık kalır. Hızlar, STOP, yükseltmeler ve yarış puanları V1.2 ile aynıdır. **Settings** altında Camera Shake, Screen Flash ve Effect Intensity ayrı ayarlanır. Reduced Motion hızlı kamera ve parçacık efektlerini kapatır.

[Oyunu aç](https://efeberkcetinbas.github.io/chrono-racers/) · [Sunucu durumu](https://chrono-racers-friends.onrender.com/health) · [Çok oyunculu testler](./MULTIPLAYER_TEST_REPORT.md)

## Arkadaşlarla oyna

1. **Multiplayer** ekranında 2–20 karakterlik bir pilot adı girip **Create Room** seçin. Sunucu uykudaysa ilk bağlantı biraz sürebilir.
2. **Daveti Kopyala** ile bağlantıyı paylaşın. Alternatif olarak arkadaşınız altı karakterli kodu **Join Room** alanına yazabilir.
3. Oda sahibi pist, tur, sayaç, kapasite, bot sayısı, bot zorluğu ve Turbo Round ayarlarını seçer. Tek başınıza denemek için en az bir bot ekleyin.
4. Herkes görünümünü seçip **Ready** düğmesine basar. Oda sahibi **Start Race** ile başlatır. En çok 10 araç yarışır.
5. **Space** veya **STOP** ile kilitleyin. Online oyunda Esc yalnızca yerel menüyü açar. ID düğmesi isimleri, ping düğmesi ağ ölçümlerini gösterir.
6. Kesintide aynı sekmeyi kullanın. 30 saniyelik dönüş hakkı vardır. Yenilerseniz **Multiplayer → Reconnect** seçin. Yarış bitince **Rematch** aynı odada yeniden hazır olmanızı sağlar.

Online oyunda altı araç kozmetiktir. Garaj sahipliği, yükseltmeler, coin ve kariyer değişmez. Oyuncu adı yerelde saklanır. Adınız ve yarış bilgileriniz odadaki pilotlara görünür. Oda kodunu yalnızca arkadaşlarınızla paylaşın. Sunucunun belleğindeki odalar yeniden başlatmada kaybolur. Yerel kayıt başka cihaz veya tarayıcı adresine otomatik taşınmaz.

## Tek oyunculu modlar

Tarayıcıda çalışan tek tuşlu 3D yarış oyunu. Starttan sonra araçlar sürekli yol alır. Sayaç yükselirken **Space** tuşuna basın veya **STOP** düğmesine dokunun. Sonucunuz kilitlenir. Ortak süre bittiğinde bütün araçlar kazandıkları hız artışını aynı anda alır. 100 geçerlidir. Süreyi aşmak kısa bir hız kaybına yol açar.

## Windows'ta başlatma

Node.js 22.12+ veya güncel LTS ile [BASLAT.bat](./BASLAT.bat) dosyasını çalıştırın. İlk kurulum npm bağlantısı ister. Sunucu zaten açıksa doğrudan [oyuna girin](http://127.0.0.1:4174/). Komut satırından başlatmak için proje klasöründe şu komutları çalıştırın.

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 4174 --strictPort
```

Önceki kayıt için aynı tarayıcı profilini, adresi ve portu kullanın. Örneğin localhost ve 127.0.0.1 farklı kayıt alanlarıdır. Sunucuyu kapatmak için terminalde Ctrl+C kullanın.

## Yerel çok oyunculu geliştirme

Windows’ta [MULTIPLAYER_BASLAT.bat](./MULTIPLAYER_BASLAT.bat) ya da ilk kurulum için `npm ci` ve ardından `npm run dev:online` kullanın. [Yerel istemci](http://127.0.0.1:4174/) ile [yerel sunucu](http://127.0.0.1:3001/health) birlikte açılır. İki sekme veya tarayıcı profilinde farklı adlarla katılın. Yalnızca bir tarafı çalıştırmak için `npm run dev:client` ve `npm run dev:server` komutları vardır. İnternet oyunu bilgisayarınızın açık kalmasına bağlı değildir.

## İlk tek oyunculu yarış

1. **Quick Race** ile pist ve rakipleri seçin. **Start Race** ile başlayın. İlk denemede son bölgeye yaklaşırken 85–90 hedefleyin.
2. Sayaç her yeni pencerede yeniden başlar. **NEXT** bir sonraki ritmi gösterir. Üst üste 90+ alınca seri başlar. İsterseniz ritim değişimini kapatın.
3. **Esc** veya duraklatma düğmesi yarışı durdurur. Sonuç ekranında **Retry** aynı ayarlarla yeni bir yarış açar.
4. **Practice** ile çalışın. **Career** üç lig içerir. **Garage** içinde altı aracı sürükleyerek inceleyebilir, satın alabilir ve dört alanda geliştirebilirsiniz.

Yatay mobil görünüm, fare ve klavye desteklenir. Settings altında kamera, hareket azaltma, sarsıntı, hız efektleri, grafik kalitesi, FPS ve altı ses seviyesi bulunur. Ses ilk etkileşimle açılır.

## Motorsport Lab

[Efekt stüdyosunu açın](http://127.0.0.1:4174/?lab&studio). İlk tıklama sesi açar. **All 10** seçiliyken Perfect ve Overload düğmeleri on aracı aynı hizada göstererek tüm efektleri tetikler. Menü başlığı paneli daraltır. Height ve FOV ile kamera ayarlanır. Pist ya da motor seçimi önizlemeyi yeniden başlatır. Ayrı test profili ve çevrim dışı yarış kullanılır. Önizleme ödül veya çevrim içi sonuç üretmez.

## Laboratuvar ve doğrulama

[Lab bağlantısı](http://127.0.0.1:4174/?lab) ile açıp **Settings** ekranına gidin. Ayrı test profili kullanılır. Değerleri değiştirip **Test Race** ile deneyin. Müzik, efekt ve motorları tek tek çalın. Son 30 yarışın yerel ölçümleri sayfa belleğindedir. Sayfayı yenilemek geçici denge ayarlarını ve ölçümleri sıfırlar. Harici analiz servisi kullanılmaz.

```powershell
npm run check
npm test
npm run simulate
npm run test:multiplayer
npm run test:online
npm run build
npm run perf:audit
npx playwright install chromium webkit
npm run test:e2e -- --workers=1
node scripts/juice.mjs
node scripts/juice.mjs --gallery
node scripts/session.mjs
```

`npm run test:online` için önce başka terminalde `npm run dev:online` açın. Bu senaryo kurulu Chrome kullanır. Diğer Playwright testleri üretim paketini 4173 portunda açar. V1.3 ölçümleri ve galeri kurulu Chrome ile 4197 portunda üretim paketini açar ve çıktıları `docs/screenshots/v1.3/` altına yazar. `effects.webm` arayüzlü sessiz kayıttır. `track-audio.webm` pist görüntüsünü ve oyunun ses miksini içerir. `session.mjs` sayaç ve araç hareketini 4192 portunda bir yarış boyunca kontrol eder. Ölçüm ve kayıtları sırayla çalıştırın.

React, TypeScript, Vite, Three.js, React Three Fiber, Drei ve Zustand kullanılır. Yarış mantığı ve arayüz ayrıdır. Görseller, müzik ve sesler yerel olarak üretilir.

- [Oyun tasarımı](./GAME_DESIGN.md)
- [Sürüm raporu](./DEVELOPMENT_STATUS.md)
- [Performans, denge ve testler](./PERFORMANCE_REPORT.md)
- [Değişiklikler](./CHANGELOG.md)
- [Lisanslar](./ASSET_LICENSES.md)
- [Ağ mimarisi](./NETWORK_ARCHITECTURE.md)
- [Yayın kılavuzu](./MULTIPLAYER_DEPLOYMENT.md)

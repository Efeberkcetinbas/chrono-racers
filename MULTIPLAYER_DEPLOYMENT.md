# Friends on Track · Ücretsiz yayın kılavuzu

Mevcut dağıtımın bileşenleri aşağıdadır. Var olan hizmeti yeniden kullanın. İkinci bir servis oluşturmanız gerekmez.

| Bileşen | Adres veya değer |
|---|---|
| Kaynak | [Efeberkcetinbas/chrono-racers](https://github.com/Efeberkcetinbas/chrono-racers) |
| Oyun | [GitHub Pages](https://efeberkcetinbas.github.io/chrono-racers/) |
| Sunucu | [Render sağlık denetimi](https://chrono-racers-friends.onrender.com/health) |
| GitHub Actions değişkeni | `VITE_MULTIPLAYER_URL=https://chrono-racers-friends.onrender.com` |
| Render | Free, Node, Frankfurt, tek instance |
| İzinli tarayıcı kaynağı | `https://efeberkcetinbas.github.io` |
| Protokol | `1.2.0` |

## 1. Depoyu hazırlama

Aşağıdaki adımlar ilk kurulum veya yeniden kurulum içindir. GitHub'da hedef hesabı ve depo görünürlüğünü kontrol edin. Bu proje herkese açıktır. Yalnızca dağıtıma uygun kaynaklar gönderilmelidir. Kullanıcının bilgisayarındaki yedekler, kayıtlar, ortam sırları ve test videoları yerel kalır.

```powershell
gh auth status
git status
git remote -v
npm ci
npm run check
npm test
npm run build
git diff --cached --check
git diff --cached --name-only
```

## 2. GitHub'a gönderim

`origin` hedefinin yukarıdaki depo olduğundan emin olun. Denetlediğiniz değişiklikleri commit ettikten sonra `git push origin main` kullanın. Geçmişi zorla değiştirmeyin. Otomatik Pages iş akışı ana dala bağlıdır. İlk kurulumda sunucu adresi henüz tanımlanmamışsa çevrim dışı oyun açılır ve Multiplayer ekranında yapılandırma uyarısı görünür. Beşinci adımdan sonra iş akışını yeniden başlatın.

## 3. Render hesabı ve servis

[Render Dashboard](https://dashboard.render.com/) üzerinden oturum açın. Yeni hesap gerekiyorsa **Sign up** ile kayıt olun ve tercih ettiğiniz yöntemle doğrulamayı tamamlayın. GitHub bağlantısı istenirse GitHub hesabını seçin ve mümkünse sadece `chrono-racers` deposuna erişim verin.

1. **New → Blueprint** yolunu açın. GitHub listesinde `Efeberkcetinbas/chrono-racers` satırında **Connect** seçin. Alternatif olarak [depo bağlantısıyla Blueprint ekranını](https://render.com/deploy?repo=https://github.com/Efeberkcetinbas/chrono-racers) açın.
2. **Blueprint Name** alanına `chrono-racers`, **Branch** alanına `main`, **Blueprint Path** alanına `render.yaml` girin.
3. **Review Blueprint configurations** bölümünde tek web hizmetini doğrulayın. [render.yaml](./render.yaml) içinde plan `free` olmalı. Ücretli bir plan seçmeyin. **Deploy Blueprint** ile başlatın.
4. **Syncs** ekranında hizmet adına gidin. Üstte **Node Free**, **Deploys** ekranında başarılı dağıtım ve hizmetin kendi HTTPS adresini kontrol edin. Sorun varsa **Logs** ve **Environment** bölümlerini inceleyin.

| Ayar | Değer |
|---|---|
| Build Command | `npm ci --include=dev && npm run build:server` |
| Start Command | `npm start` |
| Health Check Path | `/health` |
| NODE_ENV | `production` |
| ALLOWED_ORIGINS | `https://efeberkcetinbas.github.io` |
| PORT | Render sağlar. Sunucu tüm ağ arayüzlerinde bu portu dinler. |

Render HTTPS ve WSS trafiğini aynı HTTP sunucusuna yönlendirir. Bellekteki odalar süreç yeniden başlatılınca kaybolur. Birden fazla kopya açmayın. Ücretsiz hizmet yaklaşık 15 dakika trafik almazsa uyuyabilir. Sonraki bağlantının açılması yaklaşık bir dakika sürebilir. Beklerken **Multiplayer sunucusu başlatılıyor…** görünür. [Render ücretsiz servisleri](https://render.com/docs/free), [Blueprint kurulumu](https://render.com/docs/infrastructure-as-code) ve [WebSocket bağlantısı](https://render.com/docs/websocket) sayfalarında ayrıntılar bulunur.

## 4. Sağlık denetimi

```powershell
Invoke-RestMethod https://chrono-racers-friends.onrender.com/health
```

HTTP 200, `ok=true`, `protocol=1.2.0`, oda ve bağlantı sayıları beklenir. Kök URL için 404 normaldir. İsim, özel oda kodu ve oturum anahtarı sağlık yanıtında yer almaz.

## 5. Gerçek sunucu adresini bağlama

GitHub deposunda **Settings → Secrets and variables → Actions → Variables → New repository variable** seçin. Mevcut değişken varsa düzenleyin. Adı `VITE_MULTIPLAYER_URL`, değeri Render'ın verdiği HTTPS kök adresidir. Adrese `/health` veya `/socket.io` eklemeyin. Vite değişkenleri tarayıcıda okunabilir. Gizli anahtar tanımlamayın. Render'ın `ALLOWED_ORIGINS` alanında Pages'in yalnızca kaynağı bulunur. `/chrono-racers/` yolunu eklemeyin.

## 6. Pages

**Settings → Pages → Build and deployment → Source → GitHub Actions** seçin. **Actions → Deploy Chrono Racers to Pages → Run workflow → main** ile yeni derleme başlatın. Yalnızca değişken güncellenirse de yeni derleme gerekir. Build ve deploy işlerinin ikisi de yeşil olmalı. [GitHub Pages yayın ayarları](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) ve [iş akışı](./.github/workflows/deploy.yml) bu adımı açıklar.

## 7. Canlı doğrulama

Kurulu Chrome ile PowerShell'de aşağıdakileri çalıştırın. Bu test sunucuda gerçek bir özel oda açar ve sonunda odadan çıkar.

```powershell
$env:GAME_URL='https://efeberkcetinbas.github.io/chrono-racers/'
npm run test:online
Remove-Item Env:GAME_URL
```

Üç ayrı tarayıcı profiliyle davet, mobil giriş, ortak başlangıç, ağ kesintisi, sonuç tablosu ve rövanş kontrol edilir. İkinci bir fiziksel cihazla denemek için **Multiplayer → Create Room → Daveti Kopyala** kullanın. İki pilot **Ready** seçtikten sonra oda sahibi **Start Race** düğmesine basar. İnternet oyunu için yerel başlatıcı gerekmez.

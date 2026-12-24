# Changelog

Every release, in English and Turkish. The release notes on GitHub (and in the in-app update) are taken from the section of the version being released.

Her sürüm, İngilizce ve Türkçe. GitHub'daki (ve uygulama içi güncellemedeki) sürüm notları, çıkan sürümün bölümünden alınır.

## v0.8.3 — 2026-12-24

### Fixed
- **Updating no longer breaks when you switch apps.** Pressing Install and then coming back to Cortex used to bring the "Update available" bubble back while the download was running, and pressing Install again failed. The download now carries on, and if an update fails you get a message and can try again.

---

### Düzeltmeler
- **Başka uygulamaya geçince güncelleme bozulmuyor.** Install'a basıp Cortex'e geri dönünce, indirme sürerken "Güncelleme var" baloncuğu tekrar çıkıyor ve yeniden Install'a basınca hata veriyordu. Artık indirme kesintisiz sürüyor; güncelleme başarısız olursa mesaj çıkıyor ve tekrar deneyebiliyorsun.

## v0.8.2 — 2026-12-21

### Improved
- **A due date ends a repeating task.** Give a repeating task a due date and it stops repeating after it: the last repeat lands on the due date, and the week and month views stop showing faded repeats past it. The detail panel says so under the due date.

### Fixed
- **"Move to today" keeps repeating tasks on their rhythm.** A missed Tuesday/Thursday task used to be pulled onto Monday. It now skips the days it missed and moves to its next repeat; the message tells you how many went where.

---

### İyileştirmeler
- **Son tarih, tekrarlayan görevi bitiriyor.** Tekrarlayan bir göreve son tarih verirsen, o tarihten sonra tekrarlamıyor: son tekrar son tarihe düşüyor, haftalık ve aylık görünüm de o tarihten sonrası için soluk tekrarları göstermiyor. Detay paneli bunu son tarihin altında söylüyor.

### Düzeltmeler
- **"Bugüne taşı" tekrarlayan görevlerin ritmini koruyor.** Kaçırılan bir salı/perşembe görevi eskiden pazartesiye çekiliyordu. Artık kaçırdığı günleri atlayıp bir sonraki tekrarına taşınıyor; mesaj kaç görevin nereye gittiğini söylüyor.

## v0.8.1 — 2026-12-14

### Fixed
- **Tags find labels with a capital I.** Typing "#inbox" in quick add made a second, lowercase "inbox" next to your "Inbox" label (the same for "Ideas", "Iş" and others). It now uses the label you have, and the label picker no longer offers to make a copy that differs only in case.

---

### Düzeltmeler
- **Etiketler büyük I harfiyle de bulunuyor.** Hızlı eklemede "#inbox" yazınca "Inbox" etiketinin yanına küçük harfli ikinci bir "inbox" oluşuyordu ("Ideas", "Iş" ve diğerlerinde de aynısı). Artık var olan etiketi kullanıyor; etiket seçici de sadece büyük-küçük harfle ayrılan bir kopya oluşturmayı önermiyor.

## v0.8.0 — 2026-12-09

### New
- **Checklists.** Break a task into steps in its detail panel. The card shows how many are done, and the next occurrence of a repeating task gets the same steps, unchecked.
- **More ways to repeat.** Monthly, yearly, every N days, weeks, months or years, and chosen weekdays ("Mon, Wed, Fri"). Pick them under Repeat → Custom…, or type them: "every 2 weeks", "every mon, wed and fri", "2 haftada bir".
- **See upcoming repeats.** The week and month views show the next occurrences of a repeating task as faded cards, with its label and priority. Move the task and they move with it; click one to open the task.
- **Backups.** Settings → Data saves your tasks, checklists, labels and settings as one JSON file, and imports it back. Importing only adds and updates, never deletes, and one undo takes it all back.
- **Plan.** Settings → Plan shows your plan. Everything you use today stays free on your Mac, without an account. Cortex Pro, with sync across your devices, is coming.

### Improved
- **C clears the timebox.** The shortcut is shown on the button, in the command palette and in Settings → Shortcuts.

### Changed
- **Labels and settings move into Cortex's database.** The first launch moves them over by itself; nothing to do on your side.

---

### Yeni
- **Kontrol listeleri.** Bir görevi detay panelinde adımlara böl. Kartta kaçının bittiği görünüyor; tekrarlayan bir görevin sonraki tekrarı da aynı adımları işaretsiz olarak alıyor.
- **Daha fazla tekrar seçeneği.** Aylık, yıllık, N günde/haftada/ayda/yılda bir ve seçtiğin günler ("Pzt, Çar, Cum"). Tekrar → Özel… altından seç ya da yaz: "2 haftada bir", "her salı ve perşembe", "every 2 weeks".
- **Yaklaşan tekrarları gör.** Haftalık ve aylık görünüm, tekrarlayan bir görevin sonraki tekrarlarını etiketi ve önceliğiyle soluk kartlar olarak gösteriyor. Görevi taşıyınca onlar da taşınıyor; birine tıklayınca görev açılıyor.
- **Yedekler.** Ayarlar → Veriler görevlerini, kontrol listelerini, etiketlerini ve ayarlarını tek bir JSON dosyası olarak kaydediyor ve geri içe aktarıyor. İçe aktarma sadece ekliyor ve güncelliyor, hiçbir şeyi silmiyor; tek bir geri alma hepsini geri alıyor.
- **Plan.** Ayarlar → Plan planını gösteriyor. Bugün kullandığın her şey Mac'inde, hesap olmadan ücretsiz kalıyor. Cihazların arasında senkronizasyonlu Cortex Pro yakında geliyor.

### İyileştirmeler
- **C, zaman çizelgesini boşaltıyor.** Kısayol düğmenin üzerinde, komut paletinde ve Ayarlar → Kısayollar'da görünüyor.

### Değişiklikler
- **Etiketler ve ayarlar Cortex'in veritabanına taşınıyor.** İlk açılışta kendiliğinden taşınıyorlar; senin bir şey yapman gerekmiyor.

## v0.7.0 — 2026-12-07

### Improved
- **Signed and notarized by Apple.** Cortex now opens like any other app downloaded from the web: no more "Cortex is damaged" message and no Terminal command after installing.
- **Runs on Intel Macs too.** One download works on both Apple Silicon and Intel.

### Changed
- **Calendar passwords and tokens move to the macOS Keychain.** The first launch moves them there from the file Cortex used before and deletes that file. Your connected calendars keep working without signing in again.

---

### İyileştirmeler
- **Apple tarafından imzalı ve onaylı.** Cortex artık internetten indirilen diğer uygulamalar gibi açılıyor: kurulumdan sonra "Cortex hasarlı" mesajı ve Terminal komutu yok.
- **Intel Mac'lerde de çalışıyor.** Tek indirme hem Apple Silicon hem Intel'de çalışıyor.

### Değişiklikler
- **Takvim şifreleri ve token'lar macOS Anahtar Zinciri'ne taşınıyor.** İlk açılışta, Cortex'in önceden kullandığı dosyadan oraya taşınıyor ve o dosya siliniyor. Bağlı takvimlerin yeniden giriş yapmadan çalışmaya devam ediyor.

## v0.6.0 — 2026-12-04

### New
- **Weekly review.** On Sunday evening Cortex sends a notification and opens a look back at your week: tasks done and how much of the plan that was, focus time, your best day, a chart of each day, a breakdown by label, and what's still open. Move everything left over to next week in one click, then see next week's tasks and deadlines and jump straight in with "Plan next week". If Cortex was closed, the review opens the next time you open it.
- **Choose when it comes.** Settings → Planning lets you turn the weekly review on or off and pick the hour. If your week starts on Sunday, it comes on Saturday evening.
- Open it any time from the command palette or the stats window, and use the arrows to look back at earlier weeks.

### Fixed
- The moon icon of the dark theme option in Settings is drawn correctly.

---

### Yeni
- **Haftalık özet.** Pazar akşamı Cortex bir bildirim gönderiyor ve haftana dönüp bakan bir özet açıyor: biten görevler ve planın ne kadarının bittiği, odak süresi, en iyi günün, gün gün grafik, etiketlere göre dağılım ve açık kalan görevler. Kalanların hepsini tek tıkla gelecek haftaya taşı, sonra gelecek haftanın görevlerini ve son tarihlerini gör ve "Gelecek haftayı planla" ile doğrudan başla. Cortex kapalıysa özet, uygulamayı bir sonraki açışında çıkıyor.
- **Ne zaman geleceğini seç.** Ayarlar → Planlama'dan haftalık özeti açıp kapatabilir ve saatini seçebilirsin. Haftan pazar başlıyorsa özet cumartesi akşamı geliyor.
- Özeti istediğin zaman komut paletinden ya da istatistikler penceresinden açabilir, oklarla önceki haftalara bakabilirsin.

### Düzeltmeler
- Ayarlar'daki koyu tema seçeneğinin ay ikonu artık düzgün çiziliyor.

## v0.5.2 — 2026-12-02

### New
- **Deadlines in quick add.** Type `until 5.12`, `due friday` or `deadline dec 5` in the add box (N or ⌥Space) to set the due date without moving the day you'll do it. Works with both: "Report tomorrow 14:00 until 5.12". An orange "Due" chip shows what was understood.

### Fixed
- **Timebox blocks no longer cut text in half.** Long titles get as many lines as the block fits and end with "…"; the time row shows in full or not at all.
- **Drag a timebox block by its title.** Only the space around the title could be grabbed before. A click on the title still opens the task.

---

### Yeni
- **Hızlı eklemede son tarih.** Ekleme kutusuna (N veya ⌥Space) `5.12'ye kadar`, `cumaya kadar` veya `5 aralığa kadar` yazınca, görevin yapılacağı gün değişmeden son tarihi ayarlanıyor. İkisi birlikte de yazılabiliyor: "Rapor yarın 14:00 5 aralığa kadar". Turuncu bir "Bitiş" etiketi neyin anlaşıldığını gösteriyor.

### Düzeltmeler
- **Zaman çizelgesindeki bloklarda yazı artık yarıdan kesilmiyor.** Uzun başlıklar bloğa sığdığı kadar satırla gösterilip "…" ile bitiyor; saat satırı ya tam görünüyor ya hiç görünmüyor.
- **Zaman çizelgesi bloğunu başlığından sürükle.** Önceden sadece başlığın çevresinden tutulabiliyordu. Başlığa tıklamak yine görevi açıyor.

## v0.5.1 — 2026-11-30

### Fixed
- **Drag a task from anywhere on its card.** Only the title could be grabbed before; the empty space below it now picks the card up too.
- **Undoing a completed repeating task** brings it back with its repeat rule. Before, the repeat was lost.
- **The week view stays where you left it.** Coming back to Cortex no longer jumps from another week back to this one.
- The timebox opens scrolled to the current time.
- A task's remove button turns red on hover, and the settings window animates out when it closes.

### Improved
- **Changes that can't be saved are no longer lost silently.** If Cortex can't write to its database, it tells you.
- The last English-only texts are translated: update banner, label picker, priority options, due dates.
- A lot of tidying up under the hood, so new features come faster and break less.

---

### Düzeltmeler
- **Görevi kartın her yerinden sürükle.** Önceden sadece başlıktan tutulabiliyordu; artık altındaki boş alandan da sürüklenebiliyor.
- **Tamamlanan tekrarlayan bir görevi geri almak** onu tekrar kuralıyla birlikte geri getiriyor. Önceden tekrar kuralı kayboluyordu.
- **Hafta görünümü bıraktığın yerde kalıyor.** Cortex'e geri dönünce başka bir haftadan bu haftaya atlamıyor.
- Zaman çizelgesi şimdiki saate kaydırılmış olarak açılıyor.
- Görevin sil düğmesi üzerine gelince kırmızı oluyor ve ayarlar penceresi kapanırken animasyonla kayboluyor.

### İyileştirmeler
- **Kaydedilemeyen değişiklikler artık sessizce kaybolmuyor.** Cortex veritabanına yazamazsa sana haber veriyor.
- İngilizce kalan son metinler çevrildi: güncelleme bildirimi, etiket seçici, öncelik seçenekleri, bitiş tarihleri.
- Arka planda kapsamlı bir temizlik yapıldı; yeni özellikler daha hızlı gelecek ve daha az şey bozulacak.

## v0.5.0 — 2026-11-30

### New
- **Quick add from anywhere.** Press **⌥Space** in any app, even a full-screen one, and a small add box appears on top without bringing Cortex to the front. Type the task, press ↩ and you're back where you were; Esc or a click elsewhere closes it.
- **Choose the shortcut.** Settings → Shortcuts lets you turn quick add from anywhere on or off and pick different keys. If another app already uses them, Cortex tells you which keys and why, with a button straight to Settings.

### Improved
- **Quick add understands more.** Day and time can go anywhere in the text (`14:00 tomorrow meeting`, `meeting at 2pm tomorrow`). Turkish suffixes (`14.30'da`, `saat 10da`, `cumaya`, `pazartesi'ye`, `salı günü`, `yarına`) and English fillers (`on friday`, `by tomorrow`, `for 30m`) are recognised.
- **Clearer quick add.** The example in the box now starts with a task name, and if you type only a day and time Cortex still highlights them and asks for the name instead of ignoring them.
- **Faster view switching.** Week, Month and Focus no longer leave a blank grey screen in between; the new view comes into focus in a fraction of a second.
- Long notifications wrap onto a second line instead of running off the screen.

---

### Yeni
- **Her yerden hızlı ekleme.** Herhangi bir uygulamada, tam ekran olsa bile, **⌥Space**'e bas; Cortex'i öne getirmeden üstte küçük bir ekleme kutusu açılır. Görevi yaz, ↩'ye bas ve kaldığın yere dön; Esc ya da başka bir yere tıklamak kutuyu kapatır.
- **Kısayolu sen seç.** Ayarlar → Kısayollar'dan her yerden hızlı eklemeyi açıp kapatabilir ve farklı tuşlar seçebilirsin. Tuşları başka bir uygulama kullanıyorsa Cortex hangi tuşlar olduğunu ve nedenini söyler, doğrudan Ayarlar'a götüren bir düğme gösterir.

### İyileştirmeler
- **Hızlı ekleme daha çok şey anlıyor.** Gün ve saat metnin herhangi bir yerinde olabilir (`14:00 yarın toplantı`, `toplantı yarın 14:00`). Türkçe ekler (`14.30'da`, `saat 10da`, `cumaya`, `pazartesi'ye`, `salı günü`, `yarına`) ve İngilizce bağlaçlar (`on friday`, `by tomorrow`, `for 30m`) tanınıyor.
- **Daha anlaşılır hızlı ekleme.** Kutudaki örnek artık bir görev adıyla başlıyor. Sadece gün ve saat yazarsan Cortex bunları yine renklendiriyor ve yok saymak yerine görevin adını soruyor.
- **Daha hızlı görünüm geçişi.** Hafta, Ay ve Odak arasında geçerken arada boş gri ekran kalmıyor; yeni görünüm saniyenin bir kesrinde netleşerek geliyor.
- Uzun bildirimler ekrandan taşmak yerine ikinci satıra geçiyor.

## v0.4.1 — 2026-11-29

### Improved
- **Buttons explain themselves.** Hover over a toolbar button to see its name, its shortcut and, for actions like Plan my day, Clear timebox and Clear matrix, exactly what it will do.

---

### İyileştirmeler
- **Butonlar ne yaptığını söylüyor.** Bir araç çubuğu butonunun üzerine gelince adı ve kısayolu görünür. Günümü planla, Zaman çizelgesini boşalt ve Matrisi boşalt gibi işlemlerde ne yapacağı da tam olarak yazar.

## v0.4.0 — 2026-11-27

### New
- **Quick add in plain language.** Press **N** (or click the add box) and it grows into the middle of the screen. Type `Call Ali tomorrow 10.30pm 45m #work p1` and Cortex picks out the day, time, duration, label and priority, colouring each as you type. Relative days (`in 3 days`, `next friday`, `next week`), `#` label suggestions and repeats (`every day`, `weekdays`) work too, in English and Turkish.
- **Month view.** See the whole month: planned tasks, calendar events and due dates on each day. Click a day to show it in the timebox, double-click to open its week, drag tasks between days.
- **Plan my day.** One click fills the day's unscheduled tasks into free time between your calendar events, inside your work hours: higher priority first, shorter tasks first within a priority, a break between tasks and an optional short warm-up task. A second button empties the timebox to re-plan.
- **Smarter Eisenhower matrix.** Choose Today, This week or All. Tasks you haven't sorted are placed automatically from their priority and due date; drag one to keep it there. Clear the whole matrix in one click.
- **Repeating tasks.** Every day, weekdays or every week; the next one appears when you check one off.
- **Undo** with `⌘Z` for adds, edits, moves, completions and deletes.
- **Command palette** (`⌘K`) to search tasks, jump to a day and run any action.
- **Stats:** done vs. planned, time blocked, your streak, the last 7 days and how accurate your estimates are.
- **Reminders and menu bar.** A notification before each timebox starts and the current or next block next to the clock. Both can be turned off separately.
- Unfinished tasks from earlier days are offered to move to today.
- Calendar events now also appear in the week columns.

### Improved
- "Today" view is now called **Focus**; views are Week / Month / Focus (`V` cycles through them).
- New **Planning** settings: work hours, break between tasks, warm-up, reminders, menu bar.
- Animated settings controls and accent colour picker.
- Calendar events in the timebox are hatched so they never look like tasks.

### Fixed
- Dragging a task no longer selects text.
- Hovered and focused cards are no longer clipped at the top of lists.
- The window no longer scrolls or bounces as a whole.

---

### Yeni
- **Doğal dille hızlı ekleme.** **N**'ye bas (ya da ekleme kutusuna tıkla), kutu ekranın ortasına büyüsün. `Ali'yi ara yarın akşam 10.30 45dk #iş p1` yaz; Cortex günü, saati, süreyi, etiketi ve önceliği ayırıp yazarken her birini renklendirir. Göreli günler (`3 gün sonra`, `haftaya cuma`, `gelecek hafta`), `#` ile etiket önerileri ve tekrarlar (`her gün`, `hafta içi`) da çalışır; Türkçe ve İngilizce.
- **Ay görünümü.** Bütün ay tek ekranda: her günün planlanmış görevleri, takvim etkinlikleri ve bitiş tarihleri. Bir güne tıklayınca zaman çizelgesinde açılır, çift tıklayınca haftasına gidersin, görevleri günler arasında sürükleyebilirsin.
- **Günümü planla.** Tek tıkla, günün saati belirlenmemiş görevlerini takvim etkinliklerinin arasındaki boşluklara, çalışma saatlerinin içine yerleştirir: önce yüksek öncelik, aynı öncelikte önce kısa iş, görevler arasında mola ve isteğe bağlı kısa bir ısınma işi. İkinci bir düğme, yeniden planlamak için zaman çizelgesini boşaltır.
- **Daha akıllı Eisenhower matrisi.** Bugün, Bu hafta ya da Tümü seçilebilir. Yerleştirmediğin görevler öncelik ve bitiş tarihine göre otomatik konur; sürükleyince kalıcı olur. Tüm matris tek tıkla boşaltılabilir.
- **Tekrarlayan görevler.** Her gün, hafta içi ya da her hafta; birini tamamlayınca sıradaki oluşur.
- `⌘Z` ile **geri alma**: ekleme, düzenleme, taşıma, tamamlama ve silme.
- **Komut paleti** (`⌘K`): görev ara, bir güne git, her komutu çalıştır.
- **İstatistikler:** yapılan / planlanan, zaman blokları, seri, son 7 gün ve tahminlerinin ne kadar tuttuğu.
- **Hatırlatıcılar ve menü çubuğu.** Her zaman bloğundan önce bildirim, saatin yanında şu anki ya da sıradaki blok. İkisi ayrı ayrı kapatılabilir.
- Önceki günlerden kalan bitmemiş görevler bugüne taşınmak üzere önerilir.
- Takvim etkinlikleri artık haftalık sütunlarda da görünür.

### İyileştirmeler
- "Bugün" görünümünün adı artık **Odak**; görünümler Hafta / Ay / Odak (`V` aralarında geçer).
- Yeni **Planlama** ayarları: çalışma saatleri, görevler arası mola, ısınma işi, hatırlatıcılar, menü çubuğu.
- Ayarlardaki seçim düğmeleri ve vurgu rengi seçici animasyonlu.
- Zaman çizelgesindeki takvim etkinlikleri taralı; görevlerle karışmaz.

### Düzeltmeler
- Görev sürüklerken artık yazı seçilmiyor.
- Üzerine gelinen ya da seçilen kartlar listelerin üstünde artık kesilmiyor.
- Pencerenin tamamı artık kaymıyor ya da esnemiyor.

## v0.3.1 — 2026-11-26

### Fixed
- macOS no longer asks for your login password (Keychain) after every update. Calendar credentials are now stored in a file only your user can read. **Reconnect your calendar accounts once** after updating.

---

### Düzeltmeler
- macOS artık her güncellemeden sonra giriş parolanı (Anahtar Zinciri) sormuyor. Takvim bilgileri artık sadece senin kullanıcının okuyabildiği bir dosyada. Güncellemeden sonra **takvim hesaplarını bir kez yeniden bağla**.

## v0.3.0 — 2026-11-26

### New
- **Google Calendar** (read-only). Connect several Google accounts; up to 6 calendar accounts in total.
- **New design and logo**, with animations throughout: hovering, completing and dragging tasks, panels and settings.
- New weekly grid with centred day headers, and redesigned timebox blocks.

### Improved
- Calendar events are far more reliable: repeating events, time zones and daylight-saving changes, all-day events and events past midnight are handled. Events sit next to your timeboxed tasks instead of under them.
- Calendar passwords are no longer kept in the app's web storage.

---

### Yeni
- **Google Takvim** (salt okunur). Birden fazla Google hesabı bağlanabilir; toplamda en fazla 6 takvim hesabı.
- **Yeni tasarım ve logo**, her yerde animasyonlar: görevlerin üzerine gelme, tamamlama ve sürükleme, paneller ve ayarlar.
- Ortalanmış gün başlıklarıyla yeni haftalık ızgara ve yeniden tasarlanan zaman bloğu kutuları.

### İyileştirmeler
- Takvim etkinlikleri çok daha güvenilir: tekrarlayan etkinlikler, saat dilimleri ve yaz saati geçişleri, tüm gün etkinlikleri ve gece yarısını geçenler doğru gösteriliyor. Etkinlikler zaman bloklarının altında kalmak yerine yanlarına diziliyor.
- Takvim parolaları artık uygulamanın web deposunda tutulmuyor.

## v0.2.0 — 2026-06-17

### New
- **Apple Calendar (iCloud)**: see your events in the timebox, read-only. Choose which calendars to show and their colours.

---

### Yeni
- **Apple Takvim (iCloud)**: etkinliklerini zaman çizelgesinde gör (salt okunur). Hangi takvimlerin görüneceğini ve renklerini seçebilirsin.

## v0.1.10 — 2026-06-16

### Improved
- Cleaner timebox: solid lines only on the hour.
- Cortex checks for updates whenever you come back to the app.

---

### İyileştirmeler
- Daha sade zaman çizelgesi: sadece saat başlarında düz çizgi.
- Cortex, uygulamaya her döndüğünde güncellemeleri kontrol ediyor.

## v0.1.9 — 2026-06-16

### Improved
- Timebox slots are now 15 minutes.
- `Esc` leaves the task input.
- Releases come with notes listing the changes.

---

### İyileştirmeler
- Zaman çizelgesi dilimleri artık 15 dakika.
- `Esc` görev kutusundan çıkıyor.
- Sürümler, değişiklikleri listeleyen notlarla geliyor.

## v0.1.8 — 2026-06-16

### New
- **Update** section in Settings with a "Check for updates" button.

### Changed
- Shortcuts: `C` for a new task, `T` to toggle the timebox.

---

### Yeni
- Ayarlarda "Güncellemeleri kontrol et" düğmesiyle **Güncelleme** bölümü.

### Değişiklikler
- Kısayollar: yeni görev için `C`, zaman çizelgesini açıp kapatmak için `T`.

## v0.1.7 — 2026-06-15

### Fixed
- In-app updates are signed correctly and install (after the unreleased 0.1.4–0.1.6 attempts).

---

### Düzeltmeler
- Uygulama içi güncellemeler doğru imzalanıyor ve kuruluyor (yayınlanmayan 0.1.4–0.1.6 denemelerinden sonra).

## v0.1.3 — 2026-06-15

### New
- Single-key shortcuts and a **Shortcuts** page in Settings.

### Fixed
- Today and the current week refresh when you return to the app after midnight.

---

### Yeni
- Tek tuşlu kısayollar ve Ayarlarda **Kısayollar** sayfası.

### Düzeltmeler
- Gece yarısından sonra uygulamaya dönünce bugün ve bu hafta yenileniyor.

## v0.1.2 — 2026-06-15

### New
- **Automatic updates** from GitHub Releases.

---

### Yeni
- GitHub Releases üzerinden **otomatik güncelleme**.

## v0.1.1 — 2026-06-15

### New
- Choose your **date format** (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD).

### Fixed
- The window can be dragged by its top bar.

---

### Yeni
- **Tarih formatı** seçimi (GG/AA/YYYY, AA/GG/YYYY, YYYY-AA-GG).

### Düzeltmeler
- Pencere üst çubuğundan sürüklenebiliyor.

## v0.1.0 — 2026-06-11

### New
- First release: **Brain Dump**, **weekly view**, **Today view** with an **Eisenhower matrix** and a **timebox**.
- Task details: due date, estimate, priority, labels and notes.
- Light, dark and system themes with accent colours; English and Turkish; week start, default view and time format settings.

---

### Yeni
- İlk sürüm: **Aklındakileri Yazıya Dök**, **haftalık görünüm**, **Eisenhower matrisi** ve **zaman çizelgesi** ile **Bugün görünümü**.
- Görev detayları: bitiş tarihi, tahmini süre, öncelik, etiketler ve notlar.
- Vurgu renkleriyle açık, koyu ve sistem teması; İngilizce ve Türkçe; hafta başlangıcı, varsayılan ekran ve saat formatı ayarları.

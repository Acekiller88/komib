/* KOMIB Knowledge Hub — editorial content, version 1.0
 * Kandungan pendidikan umum. Bukan nasihat kewangan/perundangan/cukai.
 * Fakta organisasi sensitif dikawal berasingan daripada kandungan editorial.
 */
(function () {
  'use strict';
  var articles = [
    {id:'koperasi-asas',cat:'Koperasi',title:'Koperasi: pemilikan bersama, manfaat bersama',read:'5 min',lead:'Koperasi ialah organisasi milik anggota yang dibentuk untuk memenuhi keperluan bersama melalui usaha ekonomi dan sosial.',body:[
      ['Apa yang membezakan koperasi?', 'Anggota bukan sekadar pelanggan. Mereka ialah pemilik bersama yang menyertai koperasi melalui syer, menggunakan perkhidmatan dan mengambil bahagian dalam tadbir urus mengikut undang-undang kecil serta undang-undang berkaitan.'],
      ['Prinsip penting', 'Koperasi mengamalkan keanggotaan sukarela dan terbuka, kawalan demokratik oleh anggota, penyertaan ekonomi anggota, autonomi, pendidikan, kerjasama antara koperasi serta keprihatinan terhadap komuniti.'],
      ['Apa maknanya kepada anggota?', 'Anggota wajar memahami hak dan tanggungjawab, menyemak maklumat sebelum membuat keputusan, menghadiri mesyuarat, bertanya soalan dan menggunakan perkhidmatan secara bertanggungjawab.'],
      ['Ingat', 'Manfaat koperasi bergantung pada penyertaan anggota, pengurusan berhemah dan pematuhan peraturan. Pulangan atau dividen tidak dijamin.']
    ]},
    {id:'hak-tanggungjawab',cat:'Keahlian',title:'Hak dan tanggungjawab seorang anggota',read:'4 min',lead:'Keanggotaan yang bermakna bermula dengan memahami kedua-dua hak dan tanggungjawab.',body:[
      ['Hak anggota', 'Hak lazim termasuk menerima maklumat yang dibenarkan, menghadiri mesyuarat, mengundi mengikut kelayakan dan undang-undang kecil, mengemukakan pandangan serta menikmati perkhidmatan yang disediakan. Semak UUK koperasi untuk hak khusus.'],
      ['Tanggungjawab anggota', 'Mematuhi UUK dan keputusan sah, menjelaskan syer atau bayaran yang dipersetujui, mengemas kini maklumat, menjaga kerahsiaan, mengelakkan konflik kepentingan dan menggunakan kemudahan dengan beretika.'],
      ['Amalan yang baik', 'Baca notis mesyuarat lebih awal, simpan resit dan rekod transaksi, gunakan saluran rasmi untuk pertanyaan dan dapatkan penjelasan bertulis jika sesuatu terma tidak jelas.']
    ]},
    {id:'syer-modal',cat:'Kewangan',title:'Memahami syer, modal dan yuran koperasi',read:'5 min',lead:'Syer ialah penyertaan modal anggota; yuran pula ialah bayaran yang mempunyai tujuan dan aturan tersendiri.',body:[
      ['Syer bukan deposit bank', 'Syer mewakili kepentingan anggota dalam koperasi dan tertakluk kepada UUK serta undang-undang. Ia bukan akaun simpanan bank dan tidak semestinya boleh dikeluarkan serta-merta.'],
      ['Bezakan jenis bayaran', 'Yuran masuk, syer minimum, caruman berkala dan bayaran perkhidmatan mempunyai tujuan berbeza. Pastikan nama transaksi, amaun, tarikh, kaedah bayaran dan bukti penerimaan direkodkan.'],
      ['Sebelum membayar', 'Rujuk kadar yang diluluskan dan berkuat kuasa, saluran pembayaran rasmi serta arahan Bendahari. Jangan pindahkan wang ke akaun peribadi atau membuat bayaran berdasarkan mesej tidak disahkan.'],
      ['Peringatan KOMIB', 'Amaun RM10 yuran masuk dan RM100 syer minimum ialah terma yang direkodkan dalam keputusan MAP yang dikongsi, tertakluk kepada pengesahan UUK akhir dan keperluan SKM. Jangan membuat kutipan sebelum kebenaran/pendaftaran yang diperlukan.']
    ]},
    {id:'mesyuarat-agung',cat:'Tadbir Urus',title:'Mengapa Mesyuarat Agung penting?',read:'4 min',lead:'Mesyuarat Agung ialah ruang utama anggota meneliti prestasi dan menentukan hala tuju koperasi mengikut peraturan.',body:[
      ['Fungsi mesyuarat', 'Mesyuarat membolehkan anggota meneliti laporan, penyata kewangan yang dibentangkan, pemilihan atau perkara tadbir urus, usul serta keputusan yang berada dalam bidang kuasa mesyuarat.'],
      ['Persediaan anggota', 'Baca agenda dan dokumen sokongan, catat soalan, fahami istilah kewangan dan kemukakan pandangan dengan tertib. Jika tidak dapat hadir, semak aturan perwakilan atau ketidakhadiran dalam UUK.'],
      ['Selepas mesyuarat', 'Minit yang disahkan menjadi rekod keputusan. Tindakan susulan perlu mempunyai pemilik, tarikh sasaran dan status. Draf minit tidak boleh dianggap keputusan muktamad.']
    ]},
    {id:'peranan-alk',cat:'Tadbir Urus',title:'Peranan Lembaga: memimpin, memantau dan bertanggungjawab',read:'5 min',lead:'Lembaga mengarah dan memantau koperasi secara kolektif, dengan kuasa yang ditetapkan oleh undang-undang dan UUK.',body:[
      ['Tanggungjawab kolektif', 'Keputusan Lembaga perlu dibuat melalui proses mesyuarat yang sah, direkodkan dan dipantau. Portfolio individu membantu pembahagian kerja tetapi tidak menggantikan kuasa kolektif.'],
      ['Kawalan dan akauntabiliti', 'Lembaga perlu mengurus risiko, memastikan rekod tepat, mengawal konflik kepentingan, memantau prestasi dan memastikan operasi mematuhi peraturan.'],
      ['Peranan bukan kuasa automatik', 'Jawatan portfolio seperti teknologi, pendidikan atau pembangunan perniagaan tidak dengan sendirinya memberikan kuasa meluluskan transaksi, mengakses data atau mengubah rekod. Akses sistem mesti mengikut matriks RBAC yang diluluskan.']
    ]},
    {id:'integriti-data',cat:'Digital',title:'Keselamatan data: amalan mudah untuk semua pengguna',read:'4 min',lead:'Keselamatan sistem bukan tugas pentadbir sahaja. Setiap pengguna memainkan peranan.',body:[
      ['Kata laluan dan sesi', 'Gunakan kata laluan unik, jangan berkongsi akaun, log keluar daripada peranti awam dan aktifkan pengesahan tambahan jika tersedia.'],
      ['Data peribadi', 'Kongsi hanya maklumat yang diperlukan melalui saluran rasmi. Jangan muat naik kad pengenalan, butiran bank atau dokumen sulit jika tidak diminta secara sah.'],
      ['Kenal pasti cubaan penipuan', 'Berhati-hati dengan pautan, lampiran, permintaan OTP dan arahan pindahan wang. Sahkan permintaan sensitif melalui saluran kedua yang diketahui.'],
      ['Jika berlaku insiden', 'Laporkan segera kepada pentadbir sistem melalui saluran rasmi. Catat masa, paparan mesej dan tindakan yang telah dibuat; jangan padam bukti.']
    ]},
    {id:'ai-produktiviti',cat:'AI & Digital',title:'AI generatif di tempat kerja: guna dengan bijak',read:'6 min',lead:'AI boleh mempercepat kerja pengetahuan, tetapi outputnya perlu disemak manusia.',body:[
      ['Sesuai untuk', 'Draf e-mel, ringkasan dokumen tidak sulit, rangka latihan, penjanaan idea, penjelasan konsep dan penukaran nota kepada senarai tindakan.'],
      ['Jangan masukkan', 'Maklumat sulit organisasi, data peribadi, kata laluan, kod akses, maklumat kewangan dalaman atau dokumen terhad ke dalam perkhidmatan AI awam tanpa kelulusan.'],
      ['Semak sebelum guna', 'Sahkan nama, tarikh, angka, petikan, rujukan dan andaian. Minta sumber, bandingkan dengan dokumen asal dan labelkan kandungan yang masih berupa cadangan.'],
      ['Prompt yang baik', 'Nyatakan konteks, objektif, khalayak, format, batasan dan kriteria kejayaan. Berikan contoh gaya, tetapi elakkan data sensitif.']
    ]},
    {id:'prompt-berkesan',cat:'AI & Digital',title:'Formula ringkas untuk menulis prompt AI yang berkesan',read:'4 min',lead:'Prompt yang jelas menghasilkan draf yang lebih relevan dan mudah disemak.',body:[
      ['1. Peranan dan konteks', 'Terangkan peranan yang perlu dimainkan AI dan latar tugasan. Contoh: “Bertindak sebagai penyunting komunikasi korporat untuk pembaca umum.”'],
      ['2. Tugasan dan hasil', 'Nyatakan tindakan serta hasil akhir: “Sediakan artikel 500 patah perkataan dengan tajuk, pengenalan, empat subtopik dan rumusan.”'],
      ['3. Sempadan', 'Nyatakan perkara yang tidak boleh direka, istilah yang mesti dikekalkan, sumber yang boleh digunakan dan perkara yang perlu ditandakan untuk pengesahan.'],
      ['4. Semakan', 'Minta AI menyenaraikan andaian, fakta yang belum disahkan dan soalan yang perlu dijawab sebelum penerbitan.']
    ]},
    {id:'literasi-kewangan',cat:'Kewangan',title:'Asas literasi kewangan: aliran tunai sebelum komitmen',read:'5 min',lead:'Mengurus kewangan bermula dengan mengetahui ke mana wang masuk dan ke mana ia keluar.',body:[
      ['Jejak aliran tunai', 'Catat pendapatan bersih, perbelanjaan tetap, perbelanjaan berubah dan komitmen hutang. Semak transaksi secara berkala untuk mengenal pasti corak.'],
      ['Bina dana kecemasan', 'Tetapkan sasaran simpanan yang realistik mengikut keadaan isi rumah. Simpanan kecemasan perlu mudah dicapai dan berasingan daripada wang perbelanjaan harian.'],
      ['Berhati-hati dengan hutang', 'Bandingkan jumlah kos pembiayaan, kadar, tempoh, caj dan kemampuan bayaran. Jangan menilai kemampuan hanya berdasarkan ansuran bulanan.'],
      ['Dapatkan bantuan', 'Untuk keputusan kewangan peribadi yang kompleks, rujuk penasihat berkelayakan dan sumber rasmi. Artikel ini bersifat pendidikan umum, bukan nasihat kewangan.']
    ]},
    {id:'perolehan-telus',cat:'Pengurusan',title:'Perolehan telus dan pengurusan konflik kepentingan',read:'5 min',lead:'Keputusan perolehan yang baik melindungi wang koperasi dan kepercayaan anggota.',body:[
      ['Keperluan yang jelas', 'Dokumentasikan spesifikasi, tujuan, bajet dan kriteria penilaian sebelum meminta tawaran. Elakkan spesifikasi yang sengaja menyebelahi pembekal tertentu.'],
      ['Persaingan dan rekod', 'Dapatkan sebut harga mengikut polisi yang berkuat kuasa, bandingkan kos keseluruhan, kualiti, tempoh dan risiko. Simpan justifikasi pemilihan.'],
      ['Konflik kepentingan', 'Individu yang mempunyai hubungan peribadi atau kepentingan dengan pembekal hendaklah membuat pengisytiharan dan menarik diri daripada penilaian/keputusan apabila perlu.'],
      ['Kelulusan', 'Pastikan kelulusan dibuat oleh pihak berkuasa yang betul dan direkodkan sebelum komitmen dibuat.']
    ]},
    {id:'pengurusan-projek',cat:'Produktiviti',title:'Mengurus projek kecil dengan papan tindakan 5 perkara',read:'4 min',lead:'Projek yang tersusun mempunyai hasil yang jelas, pemilik, tarikh dan ukuran kejayaan.',body:[
      ['Hasil', 'Tulis satu ayat yang menerangkan hasil akhir yang boleh diperiksa.'],
      ['Pemilik', 'Setiap tindakan utama perlu mempunyai seorang pemilik yang bertanggungjawab, walaupun ramai membantu.'],
      ['Tarikh', 'Tetapkan tarikh sasaran yang realistik dan titik semakan di tengah jalan.'],
      ['Status dan halangan', 'Gunakan status Ringkas: Belum Mula, Sedang Berjalan, Menunggu, Selesai. Rekod halangan serta bantuan yang diperlukan.'],
      ['Penutupan', 'Sahkan hasil, simpan dokumen, catat pembelajaran dan tutup tindakan secara rasmi.']
    ]},
    {id:'pembelajaran-sepanjang-hayat',cat:'Bakat',title:'Pembelajaran sepanjang hayat dalam era semikonduktor dan AI',read:'5 min',lead:'Kemahiran teknikal berubah pantas; pembelajaran berterusan membantu tenaga kerja kekal relevan.',body:[
      ['Gabungkan asas dan amali', 'Kukuhkan matematik, sains, pemikiran komputasional, keselamatan dan komunikasi. Kemudian bina pengalaman melalui projek, simulasi atau tugasan praktikal.'],
      ['Bina portfolio', 'Simpan hasil kerja yang tidak sulit: projek, kod contoh, laporan, pembentangan atau refleksi pembelajaran. Terangkan masalah, proses dan hasil.'],
      ['Kemahiran silang', 'Selain kemahiran teknikal, latih komunikasi, kerja berpasukan, penyelesaian masalah, dokumentasi dan etika profesional.'],
      ['Pelan 90 hari', 'Pilih satu kemahiran, tetapkan hasil pembelajaran, jadual mingguan, projek mini dan cara menilai kemajuan.']
    ]},
    {id:'komunikasi-profesional',cat:'Kerjaya',title:'Komunikasi profesional: jelas, ringkas dan boleh diambil tindakan',read:'4 min',lead:'Komunikasi yang baik mengurangkan salah faham dan mempercepat keputusan.',body:[
      ['Mulakan dengan tujuan', 'Letakkan perkara yang diperlukan di awal mesej: makluman, keputusan, tindakan atau kelulusan.'],
      ['Susun maklumat', 'Gunakan tajuk yang khusus, perenggan pendek, senarai bernombor untuk tindakan dan tarikh dalam format yang tidak mengelirukan.'],
      ['Nyatakan pemilik dan tarikh', 'Jika meminta tindakan, sebut siapa perlu melakukan apa dan bila. Bezakan tarikh cadangan daripada tarikh akhir yang telah diluluskan.'],
      ['Semak nada dan kerahsiaan', 'Kekalkan nada hormat, elakkan andaian tentang niat orang lain dan pastikan penerima memang berhak menerima maklumat tersebut.']
    ]},
    {id:'mesyuarat-berkesan',cat:'Produktiviti',title:'Mesyuarat berkesan: agenda, keputusan dan tindakan',read:'4 min',lead:'Mesyuarat bukan sekadar perbincangan; ia perlu menghasilkan keputusan atau tindakan yang jelas.',body:[
      ['Sebelum', 'Edarkan tujuan, agenda, masa dan bahan bacaan lebih awal. Tentukan siapa mempengerusikan dan siapa merekod.'],
      ['Semasa', 'Kekal pada agenda, bezakan fakta daripada pandangan, catat keputusan dan rekod isu yang perlu dibawa ke peringkat lain.'],
      ['Selepas', 'Edarkan draf minit mengikut tatacara, senaraikan tindakan dengan pemilik dan tarikh, kemudian pantau sehingga selesai.']
    ]},
    {id:'perkhidmatan-digital',cat:'Digital',title:'Reka bentuk perkhidmatan digital yang mesra pengguna',read:'5 min',lead:'Perkhidmatan digital yang baik memudahkan urusan sebenar, bukan sekadar menambah paparan.',body:[
      ['Mulakan dengan pengguna', 'Kenal pasti siapa pengguna, apa urusan yang ingin diselesaikan, halangan yang dihadapi dan maklumat yang benar-benar diperlukan.'],
      ['Kurangkan langkah', 'Gunakan bahasa mudah, label yang konsisten, borang ringkas, mesej ralat yang membantu dan paparan mesra telefon.'],
      ['Aksesibiliti', 'Pastikan kontras warna, saiz teks, navigasi papan kekunci, label borang dan teks alternatif imej memadai.'],
      ['Uji sebelum lancar', 'Uji dengan pengguna sebenar, peranti berbeza, sambungan perlahan dan kes ralat. Ukur kejayaan melalui kadar tugasan selesai dan maklum balas.']
    ]},
    {id:'etika-profesional',cat:'Kerjaya',title:'Etika profesional dan kepercayaan dalam komuniti kerja',read:'4 min',lead:'Kepercayaan dibina melalui konsistensi, ketelusan dan tanggungjawab.',body:[
      ['Amanah', 'Gunakan sumber organisasi untuk tujuan yang dibenarkan dan rekodkan urusan secara tepat.'],
      ['Hormat', 'Dengar pandangan berbeza, elakkan diskriminasi dan jaga komunikasi walaupun ketika tidak bersetuju.'],
      ['Integriti maklumat', 'Jangan ubah angka, menyembunyikan risiko atau menyampaikan draf sebagai keputusan yang telah diluluskan.'],
      ['Tanggungjawab', 'Akui kesilapan, laporkan isu lebih awal dan lengkapkan tindakan yang telah dipersetujui.']
    ]},
    {id:'pengurusan-risiko',cat:'Pengurusan',title:'Pengurusan risiko untuk organisasi kecil',read:'5 min',lead:'Risiko boleh diurus dengan proses yang mudah dan konsisten.',body:[
      ['Kenal pasti', 'Senaraikan perkara yang boleh menghalang objektif: kewangan, operasi, pematuhan, reputasi, keselamatan data dan kebergantungan kepada individu.'],
      ['Nilai', 'Anggarkan kebarangkalian dan kesan secara kualitatif. Utamakan risiko yang boleh memberi kesan besar atau memerlukan tindakan segera.'],
      ['Tindakan kawalan', 'Tetapkan langkah pencegahan, pelan tindak balas, pemilik risiko dan tarikh semakan.'],
      ['Pantau', 'Kemas kini daftar risiko apabila keadaan berubah dan laporkan isu material kepada pihak berkuasa organisasi.']
    ]},
    {id:'mesra-alam',cat:'Komuniti',title:'Amalan pejabat lestari yang boleh dimulakan hari ini',read:'3 min',lead:'Perubahan kecil yang konsisten boleh mengurangkan pembaziran dan kos operasi.',body:[
      ['Kurangkan pembaziran', 'Gunakan dokumen digital apabila sesuai, cetak dua muka jika perlu dan elakkan cetakan berlebihan.'],
      ['Gunakan tenaga secara berhemah', 'Matikan peralatan apabila tidak digunakan dan manfaatkan tetapan penjimatan tenaga.'],
      ['Beli dengan bertanggungjawab', 'Pertimbangkan ketahanan, kebolehbaikan, kecekapan tenaga dan kos sepanjang hayat produk.'],
      ['Ukur kemajuan', 'Pilih satu ukuran mudah seperti penggunaan kertas, penggunaan elektrik atau jumlah bahan yang dikitar semula.']
    ]}
  ];
  var tips = [
    'Semak agenda mesyuarat sebelum hadir dan sediakan satu soalan yang membina.',
    'Simpan bukti transaksi dalam folder yang tersusun mengikut tahun dan jenis.',
    'Gunakan kata laluan unik untuk setiap akaun penting.',
    'Jangan kongsi OTP, kata laluan atau pautan reset dengan sesiapa.',
    'Sahkan arahan pembayaran melalui saluran rasmi sebelum membuat pindahan.',
    'Bezakan draf, cadangan, keputusan Lembaga dan keputusan Mesyuarat Agung.',
    'Tulis tindakan mesyuarat menggunakan format pemilik + tindakan + tarikh.',
    'Baca dokumen asal sebelum menerima ringkasan AI sebagai fakta.',
    'Padam maklumat peribadi daripada contoh dokumen sebelum berkongsi untuk latihan.',
    'Gunakan tajuk e-mel yang menyatakan perkara dan tindakan yang diperlukan.',
    'Sebelum membeli, bandingkan kos keseluruhan dan bukan harga awal sahaja.',
    'Tetapkan sasaran simpanan yang realistik dan semak kemajuan setiap bulan.',
    'Rekod konflik kepentingan sebaik sahaja ia dikenal pasti.',
    'Gunakan peranti yang dikemas kini dan kunci skrin apabila meninggalkan meja.',
    'Bina portfolio kemahiran dengan projek kecil yang boleh ditunjukkan.',
    'Belajar satu fungsi baharu dalam hamparan elektronik setiap minggu.',
    'Minta AI menyenaraikan andaian dan fakta yang belum disahkan.',
    'Pastikan setiap fail mempunyai nama, tarikh dan versi yang jelas.',
    'Elakkan memuat naik dokumen sulit ke aplikasi awam tanpa kebenaran.',
    'Tutup tugasan dengan menyimpan hasil dan merekod pembelajaran.',
    'Gunakan bahasa mudah apabila menulis arahan kepada pengguna sistem.',
    'Uji borang menggunakan telefon sebelum mengumumkannya kepada semua.',
    'Beri maklum balas dengan menyatakan contoh dan cadangan penambahbaikan.',
    'Semak penerima e-mel sebelum menghantar dokumen dalaman.',
    'Asingkan perbelanjaan keperluan, kehendak dan komitmen hutang.',
    'Rancang pembelajaran 30 minit secara konsisten berbanding sesi panjang yang jarang.',
    'Buat sandaran fail kerja mengikut polisi organisasi.',
    'Laporkan pautan atau mesej mencurigakan kepada pentadbir sistem.',
    'Gunakan semakan rakan sekerja untuk dokumen yang memberi kesan besar.',
    'Raikan kemajuan kecil dan kemas kini sasaran apabila keadaan berubah.'
  ];
  var faqs = [
    ['Apakah KOMIB?','Koperasi MIMOS Berhad (KOMIB) ialah koperasi perkhidmatan yang sedang melalui proses penubuhan dan pendaftaran berdasarkan maklumat yang tersedia. Status pendaftaran perlu dirujuk kepada pengesahan rasmi SKM.'],
    ['Adakah KOMIB sudah berdaftar?','Berdasarkan maklumat yang dikongsi setakat ini, sijil pendaftaran SKM belum dikenal pasti. Oleh itu KOMIB hendaklah dirujuk sebagai koperasi dalam penubuhan/pendaftaran sehingga sijil rasmi diterima.'],
    ['Siapakah yang boleh memohon menjadi anggota?','Kelayakan awal yang direkodkan dalam bahan MAP merangkumi warga MIMOS Academy, pelatih, intern, Protégé serta pasangan dan anak berumur 18 tahun ke atas. Kelayakan akhir tertakluk kepada UUK yang diluluskan dan pengesahan SKM.'],
    ['Berapakah yuran masuk dan syer minimum?','Keputusan MAP yang dikongsi merekodkan RM10 yuran masuk dan RM100 syer minimum. Terdapat draf terdahulu dengan angka berbeza; terma muktamad perlu disahkan melalui UUK akhir sebelum kutipan.'],
    ['Adakah terdapat yuran bulanan?','Maklumat MAP menyatakan tiada yuran bulanan tetap. Sebarang bayaran lain hanya boleh dibuat berdasarkan terma yang diluluskan dan dimaklumkan melalui saluran rasmi.'],
    ['Adakah syer boleh dikeluarkan bila-bila masa?','Tidak semestinya. Pengeluaran syer tertakluk kepada UUK, notis, kelulusan dan undang-undang berkaitan. Rujuk Setiausaha sebelum membuat sebarang andaian.'],
    ['Adakah KOMIB menawarkan pinjaman?','Maklumat penubuhan yang dikongsi menyatakan fungsi koperasi ialah perkhidmatan dan aktiviti kredit tidak termasuk dalam kebenaran yang dinyatakan. Portal ini tidak mempromosikan skim pinjaman.'],
    ['Bagaimana saya menghubungi koperasi?','Gunakan borang pertanyaan atau saluran hubungan rasmi yang akan diumumkan oleh pihak pengurusan. Jangan menghantar maklumat peribadi atau kewangan melalui saluran tidak disahkan.'],
    ['Bagaimana status permohonan keahlian disemak?','Log masuk ke portal untuk melihat status akaun/permohonan jika fungsi itu tersedia. Status sistem bukan pengganti pengesahan kelayakan dan rekod keahlian rasmi.'],
    ['Bagaimana jika saya terlupa kata laluan?','Gunakan fungsi pemulihan kata laluan pada halaman log masuk jika tersedia. Jangan berkongsi pautan pemulihan atau kod pengesahan dengan orang lain.'],
    ['Bolehkah saya muat naik resit sebelum keahlian aktif?','Ikut arahan yang dipaparkan dalam portal. Resit dan transaksi hendaklah diproses mengikut status keahlian serta kawalan Bendahari yang diluluskan.'],
    ['Adakah artikel di Pusat Ilmu merupakan nasihat profesional?','Tidak. Artikel disediakan untuk pendidikan umum dan tidak menggantikan nasihat undang-undang, kewangan, cukai, keselamatan atau profesional yang khusus.'],
    ['Bagaimana saya mencadangkan artikel atau program?','Hantar cadangan melalui saluran pertanyaan rasmi dengan tajuk, objektif, kumpulan sasaran dan manfaat yang dijangka. Cadangan bukan kelulusan program.'],
    ['Apakah enam bidang aktiviti yang dirancang?','Pendidikan/latihan/pembangunan bakat; teknologi/digital/inovasi; perundingan/perkhidmatan profesional; kandungan/penerbitan/pengurusan ilmu; sokongan fasiliti/operasi; serta perdagangan/perolehan/komersial. Semua dipaparkan sebagai bidang perancangan, bukan perkhidmatan aktif.'],
    ['Adakah KOMIB anak syarikat MIMOS?','Tidak. Maklumat yang dikongsi menyatakan KOMIB ialah entiti koperasi yang berasingan daripada MIMOS Berhad dan MIMOS Academy Sdn. Bhd. Hubungan komersial memerlukan aturan dan kelulusan bertulis yang sesuai.']
  ];
  var pillars = [
    ['🎓','Pendidikan, latihan & pembangunan bakat','Kandungan pembelajaran, latihan kemahiran, pembangunan kompetensi dan program bakat.','PERANCANGAN'],
    ['💡','Teknologi, digital & inovasi','Penerokaan penyelesaian digital, inovasi proses dan penggunaan teknologi secara bertanggungjawab.','PERANCANGAN'],
    ['🧭','Perundingan & khidmat profesional','Potensi khidmat nasihat, sokongan kepakaran dan perkhidmatan profesional tertakluk kelulusan.','PERANCANGAN'],
    ['📚','Kandungan & pengurusan ilmu','Penerbitan, dokumentasi, bahan pembelajaran dan perkongsian pengetahuan.','PERANCANGAN'],
    ['🏢','Sokongan fasiliti & operasi','Peluang sokongan operasi dan fasiliti berdasarkan keperluan serta keupayaan koperasi.','PERANCANGAN'],
    ['🤝','Perdagangan, perolehan & komersial','Aktiviti komersial dan perdagangan yang telus, berdaya maju serta mematuhi peraturan.','PERANCANGAN']
  ];
  var leaders = [
    ['Ir. Dr. Nizar','Pengerusi','Kepimpinan strategik dan pemantauan tadbir urus secara kolektif.'],
    ['Siti Sarah','Timbalan Pengerusi','Sokongan kepimpinan dan penyelarasan keutamaan organisasi.'],
    ['Saidatul Farah','Setiausaha','Dokumentasi, rekod mesyuarat dan urusan kesetiausahaan.'],
    ['Zalina','Bendahari','Penyeliaan rekod kewangan dan kawalan transaksi.'],
    ["Mohd Abu Sa’id bin Abdul Razak",'ALK — Pembangunan Perniagaan & Perundingan','Penerokaan peluang, kerjasama dan pembangunan perniagaan.'],
    ['Suhairi','ALK — Teknologi, ICT & Inovasi','Penyelarasan teknologi, sistem digital dan inovasi.'],
    ['Adilah','ALK — Pendidikan, Latihan & Pembangunan Bakat','Pembangunan kandungan pembelajaran dan agenda bakat.']
  ];
  var $ = function(id){return document.getElementById(id);};
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function renderCards(list){$('kh-articles').innerHTML=list.map(function(a){return '<article class="kh-card"><div class="kh-meta"><span>'+esc(a.cat)+'</span><span>'+esc(a.read)+'</span></div><h3>'+esc(a.title)+'</h3><p>'+esc(a.lead)+'</p><button class="btn btn-ghost btn-sm" type="button" data-article="'+esc(a.id)+'">Baca artikel <span aria-hidden="true">→</span></button></article>';}).join('');}
  function openArticle(id){var a=articles.find(function(x){return x.id===id;});if(!a)return;$('kh-modal-title').textContent=a.title;$('kh-modal-meta').textContent=a.cat+' · '+a.read;$('kh-modal-body').innerHTML='<p class="kh-lead">'+esc(a.lead)+'</p>'+a.body.map(function(p){return '<h3>'+esc(p[0])+'</h3><p>'+esc(p[1])+'</p>';}).join('');$('kh-modal').hidden=false;document.body.classList.add('kh-modal-open');$('kh-modal-close').focus();}
  function closeArticle(){$('kh-modal').hidden=true;document.body.classList.remove('kh-modal-open');}
  function init(){
    if(!$('kh-articles'))return;
    renderCards(articles);
    $('kh-count').textContent=articles.length+' artikel';
    $('kh-category').innerHTML=['Semua kategori'].concat(Array.from(new Set(articles.map(function(a){return a.cat;})))).map(function(c){return '<option value="'+esc(c==='Semua kategori'?'':c)+'">'+esc(c)+'</option>';}).join('');
    $('kh-search').addEventListener('input',filterArticles);$('kh-category').addEventListener('change',filterArticles);
    $('kh-articles').addEventListener('click',function(e){var b=e.target.closest('[data-article]');if(b)openArticle(b.dataset.article);});
    $('kh-modal-close').addEventListener('click',closeArticle);$('kh-modal').addEventListener('click',function(e){if(e.target===$('kh-modal'))closeArticle();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('kh-modal').hidden)closeArticle();});
    $('kh-tips').innerHTML=tips.map(function(t,i){return '<li><span class="kh-tip-no">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(t)+'</span></li>';}).join('');
    $('kh-faq').innerHTML=faqs.map(function(f){return '<details class="kh-faq-item"><summary>'+esc(f[0])+'</summary><p>'+esc(f[1])+'</p></details>';}).join('');
    $('kh-pillars').innerHTML=pillars.map(function(p){return '<article class="kh-pillar"><div class="kh-pillar-icon">'+p[0]+'</div><span class="kh-status">'+esc(p[3])+'</span><h3>'+esc(p[1])+'</h3><p>'+esc(p[2])+'</p></article>';}).join('');
    $('kh-leaders').innerHTML=leaders.map(function(p,i){return '<article class="kh-leader"><span class="kh-leader-no">0'+(i+1)+'</span><h3>'+esc(p[0])+'</h3><strong>'+esc(p[1])+'</strong><p>'+esc(p[2])+'</p></article>';}).join('');
  }
  function filterArticles(){var q=$('kh-search').value.toLowerCase().trim(),c=$('kh-category').value;var found=articles.filter(function(a){return(!c||a.cat===c)&&(!q||(a.title+' '+a.lead+' '+a.body.map(function(p){return p.join(' ');}).join(' ')).toLowerCase().indexOf(q)>-1);});renderCards(found);$('kh-count').textContent=found.length+' daripada '+articles.length+' artikel';}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
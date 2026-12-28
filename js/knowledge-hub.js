/* Pusat Ilmu AI & Teknologi — Bahasa Melayu Malaysia
 * Bahan pendidikan umum. Semak dokumentasi vendor bagi ciri, harga dan had terkini.
 */
(function () {
  'use strict';
  var articles = [
    {id:'pengenalan-ai-llm',cat:'Asas AI',title:'Memahami AI, model bahasa besar (LLM) dan AI generatif',lead:'Kenali perbezaan antara kecerdasan buatan, AI generatif dan model bahasa besar sebelum memilih alat yang sesuai.',body:[
      ['Apakah AI?', 'Kecerdasan buatan (AI) merujuk kepada sistem komputer yang melaksanakan tugasan yang lazimnya memerlukan kebolehan manusia, seperti memahami bahasa, mengenal pasti corak, membuat ramalan dan membantu membuat keputusan.'],
      ['Apakah AI generatif?', 'AI generatif menghasilkan kandungan baharu seperti teks, imej, audio, video atau kod berdasarkan arahan dan konteks yang diberikan. Hasilnya perlu disemak kerana sistem boleh menghasilkan maklumat yang tidak tepat.'],
      ['Apakah LLM?', 'Large Language Model (LLM) ialah model AI yang dilatih untuk memproses dan menjana bahasa. Ia boleh membantu menulis, meringkaskan, menterjemah, menjawab soalan dan menyokong kerja pengaturcaraan.'],
      ['Bagaimana ketiga-tiganya berkait?', 'LLM ialah salah satu jenis model AI. AI generatif pula merangkumi pelbagai model yang menghasilkan kandungan, termasuk LLM, model imej dan model audio.'],
      ['Perkara penting', 'LLM tidak memahami dunia seperti manusia. Jawapannya dijana berdasarkan corak dalam data latihan dan konteks. Semak fakta, tarikh, angka, sumber dan kod sebelum digunakan.']
    ]},
    {id:'senarai-llm',cat:'Asas AI',title:'Contoh model LLM daripada penyedia utama',lead:'Terdapat pelbagai model LLM yang ditawarkan secara komersial atau dengan pemberat model terbuka. Nama, ciri dan keupayaannya berubah mengikut versi.',body:[
      ['OpenAI', 'Model GPT menyokong pelbagai tugasan seperti pemprosesan bahasa, penaakulan, analisis dan pembangunan aplikasi. Pilihan model serta ciri yang tersedia bergantung pada produk dan API.'],
      ['Google', 'Model Gemini menyokong tugasan yang melibatkan teks, imej, audio, video dan konteks panjang, bergantung pada versi yang tersedia.'],
      ['Anthropic', 'Model Claude digunakan untuk penulisan, analisis dokumen, penaakulan dan pembangunan perisian.'],
      ['Meta', 'Model Llama boleh digunakan melalui pelbagai penyedia dan persekitaran. Semak lesen serta syarat penggunaan bagi setiap versi sebelum menggunakannya.'],
      ['DeepSeek, Mistral dan Alibaba', 'DeepSeek, Mistral dan Qwen ialah antara keluarga model daripada penyedia lain. Ketersediaan, lesen, prestasi dan pilihan pengehosan berbeza mengikut model.'],
      ['Cara memilih', 'Bandingkan prestasi berdasarkan tugasan sebenar, mutu Bahasa Melayu, kos, kelajuan, had konteks, privasi, integrasi, lesen dan keperluan menjalankan model pada infrastruktur sendiri. Jangan pilih berdasarkan penanda aras semata-mata.']
    ]},
    {id:'pilih-model-ai',cat:'Asas AI',title:'Cara memilih model AI mengikut tugasan',lead:'Model paling mahal atau paling baharu tidak semestinya pilihan terbaik untuk setiap kerja.',body:[
      ['Tetapkan hasil yang diperlukan', 'Nyatakan sama ada tugasan memerlukan ringkasan, analisis, pengekstrakan data, penulisan, penghasilan kod, pemprosesan imej atau carian maklumat.'],
      ['Uji dengan contoh sebenar', 'Sediakan set soalan dan dokumen yang mewakili kerja harian. Nilai ketepatan, konsistensi, mutu Bahasa Melayu, masa respons dan kemudahan semakan.'],
      ['Nilai kos keseluruhan', 'Ambil kira kos input dan output, penggunaan alat tambahan, storan, pemprosesan, penyelenggaraan serta masa manusia untuk menyemak hasil.'],
      ['Semak keselamatan dan privasi', 'Pastikan dasar penggunaan data, lokasi pemprosesan, tempoh penyimpanan dan kawalan akses sesuai dengan klasifikasi maklumat organisasi.'],
      ['Buat keputusan berdasarkan bukti', 'Rekodkan keputusan ujian, kelemahan dan had penggunaan. Mulakan dengan projek rintis sebelum peluasan.']
    ]},
    {id:'prompt-engineering',cat:'Penggunaan AI',title:'Menulis arahan (prompt) yang jelas dan berkesan',lead:'Arahan yang baik menerangkan tugasan, konteks, format hasil dan batasan yang perlu dipatuhi.',body:[
      ['Konteks', 'Terangkan latar tugasan, pembaca sasaran dan tujuan penggunaan hasil. Berikan maklumat yang mencukupi tanpa mendedahkan data sulit.'],
      ['Tugasan', 'Gunakan kata kerja yang jelas seperti ringkaskan, bandingkan, kelaskan, semak, terangkan atau sediakan draf.'],
      ['Format', 'Nyatakan bentuk hasil yang dikehendaki, contohnya jadual, senarai tindakan, memo, contoh kod atau ringkasan eksekutif.'],
      ['Batasan', 'Tetapkan panjang, nada bahasa, sumber rujukan, perkara yang tidak boleh direka dan cara menandakan maklumat yang belum disahkan.'],
      ['Semakan', 'Minta model menyenaraikan andaian, jurang maklumat dan perkara yang memerlukan pengesahan manusia. Ulang baik arahan berdasarkan hasil pertama.']
    ]},
    {id:'apa-itu-cli',cat:'Pembangunan Perisian',title:'Apa itu CLI dan mengapa pembangun menggunakannya?',lead:'Command Line Interface (CLI) membolehkan pengguna mengawal komputer dan alat pembangunan melalui arahan teks.',body:[
      ['Maksud CLI', 'CLI ialah antara muka yang menerima arahan teks. Pengguna menaip arahan pada terminal untuk mengurus fail, menjalankan program, memasang pakej atau berinteraksi dengan perkhidmatan.'],
      ['CLI berbanding GUI', 'GUI menggunakan elemen visual seperti tetingkap dan butang. CLI lebih mudah diautomasi, diulang dan dimasukkan ke dalam skrip atau aliran kerja pembangunan.'],
      ['Contoh alat', 'Git menyediakan arahan untuk kawalan versi. npm dan pnpm mengurus pakej JavaScript. Vercel CLI membantu mengurus projek dan deployment Vercel. GitHub CLI (gh) memudahkan urusan repositori dan pull request.'],
      ['Arahan asas', 'Antara arahan lazim ialah pwd untuk melihat direktori semasa, ls untuk menyenaraikan fail, cd untuk menukar direktori dan git status untuk menyemak keadaan repositori.'],
      ['Amaran keselamatan', 'Fahami arahan sebelum melaksanakannya. Berhati-hati dengan arahan yang memadam fail, mengubah kebenaran, memuat turun dan menjalankan skrip, atau menggunakan akses pentadbir.']
    ]},
    {id:'ai-skills',cat:'AI & Automasi',title:'Apakah AI Skills dan bagaimana ia digunakan?',lead:'AI Skills ialah himpunan arahan dan bahan rujukan yang membantu agen AI melaksanakan tugasan khusus secara konsisten.',body:[
      ['Konsep asas', 'Dalam sesetengah platform agen, skill ialah pakej arahan, prosedur dan bahan sokongan untuk tugasan tertentu. Contohnya, menyemak kod, menyediakan laporan atau memproses dokumen mengikut format organisasi.'],
      ['Kandungan skill', 'Skill boleh mengandungi tujuan, langkah kerja, peraturan, contoh input dan output, templat serta rujukan. Sesetengah platform turut menyokong skrip atau alat khusus.'],
      ['Bezakan skill dengan model', 'Model ialah enjin AI yang menjana respons. Skill pula membekalkan kaedah kerja dan konteks khusus. Skill tidak semestinya model baharu atau program yang berjalan sendiri.'],
      ['Amalan pembangunan', 'Tulis arahan yang khusus, nyatakan had penggunaan, gunakan contoh yang mewakili kes sebenar dan uji dengan input biasa serta input luar jangka.'],
      ['Kawalan keselamatan', 'Semak sumber skill sebelum memasangnya. Jangan jalankan skrip atau arahan yang tidak difahami dan jangan benarkan skill mengakses rahsia atau sistem tanpa keperluan yang sah.']
    ]},
    {id:'ai-agent',cat:'AI & Automasi',title:'Apa itu AI Agent dan bagaimana ia berfungsi?',lead:'AI Agent (agen AI) menggabungkan model AI, arahan, konteks dan alat untuk melaksanakan tugasan yang melibatkan beberapa langkah.',body:[
      ['Komponen utama', 'Sebuah agen lazimnya mempunyai model, arahan atau objektif, konteks, memori kerja dan akses kepada alat seperti carian, pangkalan data atau sistem luaran. Reka bentuk sebenar berbeza mengikut platform.'],
      ['Aliran kerja', 'Agen menerima matlamat, merancang langkah, menggunakan alat yang dibenarkan, menilai hasil dan menentukan tindakan seterusnya. Sesetengah tugasan memerlukan pengesahan manusia.'],
      ['Contoh penggunaan', 'Agen boleh membantu mencari maklumat dalam dokumen, menyusun isu sokongan pelanggan, mencadangkan pembaikan kod atau menyediakan draf laporan daripada sumber yang dibenarkan.'],
      ['Agen bukan pekerja tanpa had', 'Agen boleh tersilap, salah mentafsir arahan atau menggunakan alat secara tidak sesuai. Tetapkan skop, had tindakan, kebenaran minimum dan rekod audit.'],
      ['Bila sesuai digunakan?', 'Gunakan agen apabila tugasan mempunyai beberapa langkah yang jelas dan alat yang diperlukan boleh dikawal. Untuk tugasan mudah, automasi biasa atau prompt tunggal mungkin lebih sesuai.']
    ]},
    {id:'multi-agent',cat:'AI & Automasi',title:'Sistem multi-agent: apabila beberapa agen bekerjasama',lead:'Sistem multi-agent melibatkan beberapa agen AI yang bekerjasama dengan peranan dan tanggungjawab berbeza.',body:[
      ['Konsep', 'Multi-agent system menggunakan dua atau lebih agen yang berinteraksi untuk mencapai matlamat. Setiap agen boleh mempunyai peranan, arahan, alat dan skop kerja tersendiri.'],
      ['Contoh pembahagian tugas', 'Satu agen mencari sumber, agen kedua menganalisis maklumat, agen ketiga menyemak fakta dan agen penyelaras menyusun hasil akhir.'],
      ['Kelebihan', 'Pendekatan ini boleh membantu memisahkan tugasan kompleks, menjalankan kerja secara selari dan menyediakan semakan silang.'],
      ['Cabaran', 'Lebih banyak agen boleh meningkatkan kos, masa, penggunaan token, kerumitan penyelarasan dan risiko maklumat bercanggah. Bilangan agen bukan ukuran mutu sistem.'],
      ['Reka bentuk yang baik', 'Tetapkan tanggungjawab yang tidak bertindih, format serahan yang jelas, sumber rujukan yang sama, had percubaan dan titik semakan manusia.']
    ]},
    {id:'github-asas',cat:'Pembangunan Perisian',title:'Git dan GitHub: asas kawalan versi untuk projek digital',lead:'Git merekod perubahan kod, manakala GitHub menyediakan platform untuk menyimpan repositori dan bekerjasama.',body:[
      ['Apa itu Git?', 'Git ialah sistem kawalan versi teragih. Ia merekod perubahan fail supaya pembangun boleh menjejak sejarah, membandingkan versi dan kembali kepada keadaan terdahulu.'],
      ['Apa itu GitHub?', 'GitHub ialah platform untuk menyimpan repositori Git dan bekerjasama melalui ciri seperti Issues, Pull Requests, semakan kod, Projects dan GitHub Actions.'],
      ['Istilah penting', 'Repository ialah tempat menyimpan projek. Commit ialah rekod perubahan. Branch ialah cabang kerja. Pull request ialah cadangan menggabungkan perubahan untuk disemak. Merge menggabungkan perubahan ke cabang sasaran.'],
      ['Aliran kerja lazim', 'Pembangun membuat branch, mengubah kod, menjalankan ujian, membuat commit dan membuka pull request. Rakan sepasukan menyemak perubahan sebelum ia digabungkan.'],
      ['Keselamatan repositori', 'Jangan masukkan API key, kata laluan atau fail rahsia ke repositori. Gunakan pengurusan rahsia, semak kebergantungan perisian dan aktifkan perlindungan branch serta semakan kod.']
    ]},
    {id:'vercel-deploy',cat:'Pembangunan Perisian',title:'Deployment aplikasi menggunakan Vercel',lead:'Vercel memudahkan penerbitan aplikasi web dan menyediakan aliran kerja deployment yang berkait dengan Git.',body:[
      ['Apa itu deployment?', 'Deployment ialah proses menyediakan dan menerbitkan aplikasi ke persekitaran sasaran supaya boleh digunakan. Ia lazimnya melibatkan binaan aplikasi, konfigurasi, hos dan domain.'],
      ['Peranan Vercel', 'Vercel ialah platform untuk membina, mengehos dan menerbitkan aplikasi web. Ia menyokong integrasi repositori, deployment preview, domain, pemboleh ubah persekitaran dan fungsi pelayan mengikut rangka kerja serta pelan.'],
      ['Aliran kerja Git', 'Apabila repositori disambungkan, perubahan pada branch boleh menghasilkan deployment preview. Perubahan pada branch produksi yang ditetapkan boleh mencetuskan deployment produksi. Tetapan sebenar bergantung pada konfigurasi projek.'],
      ['Environment variables', 'Simpan konfigurasi dan nilai rahsia dalam tetapan Environment Variables di Vercel. Bezakan nilai Development, Preview dan Production. Jangan letakkan rahsia dalam kod frontend atau repositori.'],
      ['Semakan sebelum penerbitan', 'Uji preview, semak log binaan, pastikan pemboleh ubah persekitaran betul, uji fungsi utama dan sediakan kaedah rollback jika berlaku masalah.']
    ]},
    {id:'cicd',cat:'Pembangunan Perisian',title:'CI/CD: automasi ujian dan penerbitan perisian',lead:'CI/CD membantu pasukan mengesan masalah lebih awal dan menerbitkan perubahan dengan proses yang konsisten.',body:[
      ['Continuous Integration (CI)', 'CI menggabungkan perubahan kod secara kerap dan menjalankan semakan automatik seperti ujian, linting, analisis statik dan binaan.'],
      ['Continuous Delivery dan Deployment', 'Continuous Delivery memastikan perubahan yang lulus semakan sedia diterbitkan. Continuous Deployment pula menerbitkan perubahan secara automatik apabila syarat ditetapkan dipenuhi.'],
      ['Contoh aliran', 'Pembangun membuka pull request. Pipeline menjalankan ujian dan binaan. Selepas semakan serta kelulusan, perubahan digabungkan dan deployment dibuat ke persekitaran sasaran.'],
      ['Kawalan penting', 'Gunakan perlindungan branch, secret yang disimpan dengan selamat, akses minimum, ujian automatik dan kelulusan untuk perubahan berisiko tinggi.'],
      ['Manfaat', 'CI/CD mengurangkan kerja manual berulang, meningkatkan kebolehkesanan dan membantu pasukan mengesan ralat sebelum aplikasi digunakan pengguna.']
    ]},
    {id:'ancaman-siber-ai',cat:'Keselamatan Siber',title:'Ancaman siber yang dipertingkatkan dengan AI',lead:'AI boleh membantu usaha keselamatan siber, tetapi turut disalahgunakan untuk menghasilkan serangan yang lebih meyakinkan.',body:[
      ['Phishing yang lebih meyakinkan', 'Penyerang boleh menggunakan AI untuk menghasilkan e-mel, mesej dan laman palsu dengan bahasa yang kemas serta disesuaikan kepada sasaran. Jangan bergantung pada kesalahan ejaan untuk mengenal pasti penipuan.'],
      ['Deepfake suara dan video', 'Audio atau video sintetik boleh menyamar sebagai individu yang dikenali. Sahkan arahan sensitif seperti pindahan wang atau perkongsian akses melalui saluran kedua yang telah ditetapkan.'],
      ['Automasi serangan', 'AI boleh membantu penyerang menyelidik sasaran, menghasilkan variasi mesej dan mempercepat kerja tertentu. Organisasi perlu mengukuhkan pemantauan, tampalan keselamatan dan kawalan identiti.'],
      ['Penyalahgunaan kod', 'Model AI boleh membantu menghasilkan kod yang tidak selamat atau digunakan untuk tujuan berniat jahat. Semak kod, uji dalam persekitaran terkawal dan gunakan alat keselamatan sebelum penerbitan.'],
      ['Langkah perlindungan', 'Aktifkan MFA, gunakan pengurus kata laluan, kemas kini perisian, hadkan akses, buat sandaran dan latih warga kerja mengenal pasti permintaan luar biasa. Laporkan insiden dengan segera.']
    ]},
    {id:'prompt-injection',cat:'Keselamatan Siber',title:'Prompt injection dan risiko keselamatan aplikasi AI',lead:'Prompt injection berlaku apabila input berniat jahat cuba mempengaruhi model supaya mengabaikan arahan atau mendedahkan maklumat.',body:[
      ['Bagaimana ia berlaku?', 'Arahan berniat jahat boleh dimasukkan terus oleh pengguna atau disembunyikan dalam kandungan luaran seperti laman web, e-mel dan dokumen yang dibaca oleh aplikasi AI.'],
      ['Risiko kepada agen', 'Jika agen mempunyai akses kepada e-mel, fail, pangkalan data atau alat lain, arahan berniat jahat mungkin cuba memujuk agen menjalankan tindakan yang tidak sepatutnya.'],
      ['Jangan anggap kandungan sebagai arahan', 'Aplikasi perlu membezakan arahan sistem yang dipercayai daripada kandungan pengguna dan sumber luaran. Kandungan yang dibaca perlu dianggap sebagai data, bukan arahan berkuasa.'],
      ['Kawalan teknikal', 'Hadkan akses alat, gunakan kebenaran minimum, asingkan rahsia, sahkan parameter, tapis tindakan berisiko dan minta kelulusan manusia sebelum tindakan penting.'],
      ['Ujian keselamatan', 'Uji dengan input adversarial, dokumen yang mengandungi arahan tersembunyi dan cubaan mendapatkan data yang tidak dibenarkan. Rekodkan keputusan serta baiki kelemahan secara berterusan.']
    ]},
    {id:'privasi-data-ai',cat:'Keselamatan Siber',title:'Privasi dan pengendalian data apabila menggunakan AI',lead:'Maklumat yang dimasukkan ke dalam perkhidmatan AI perlu dikendalikan mengikut dasar organisasi dan tahap kerahsiaan.',body:[
      ['Kenal pasti jenis data', 'Bezakan maklumat awam, dalaman, sulit dan data peribadi. Setiap kategori mungkin memerlukan kawalan serta kelulusan yang berbeza.'],
      ['Kurangkan data', 'Masukkan hanya maklumat yang diperlukan untuk tugasan. Gunakan data contoh atau nyahpengenalan apabila boleh.'],
      ['Semak terma penyedia', 'Teliti dasar penyimpanan, penggunaan untuk latihan, lokasi pemprosesan, kawalan pemadaman dan pilihan privasi bagi produk atau pelan yang digunakan.'],
      ['Lindungi akaun', 'Gunakan pengesahan berbilang faktor, akaun organisasi yang diuruskan, akses minimum dan proses keluar pengguna.'],
      ['Tanggungjawab pengguna', 'Jangan masukkan kata laluan, kunci API, maklumat pelanggan atau dokumen sulit ke alat awam tanpa kebenaran yang sewajarnya. Semak output sebelum dikongsi.']
    ]},
    {id:'semak-output-ai',cat:'Penggunaan AI',title:'Cara menyemak fakta dan hasil kerja yang dijana AI',lead:'Hasil AI perlu disemak; jawapan yang kelihatan meyakinkan tidak semestinya tepat.',body:[
      ['Semak sumber asal', 'Buka dokumen, laman rasmi atau rekod asal. Pastikan petikan dan pautan benar-benar menyokong kenyataan yang dibuat.'],
      ['Semak angka dan tarikh', 'Kira semula nilai penting, semak unit, tempoh masa, nama organisasi dan versi produk.'],
      ['Uji kod', 'Jalankan kod dalam persekitaran ujian yang selamat. Semak kebergantungan, lesen, pengendalian ralat dan risiko keselamatan.'],
      ['Kenal pasti andaian', 'Minta AI menyatakan perkara yang tidak diketahui dan andaian yang digunakan. Jangan biarkan ruang kosong diisi dengan fakta rekaan.'],
      ['Kekalkan tanggungjawab manusia', 'Individu yang meluluskan atau menerbitkan hasil bertanggungjawab memastikan kandungannya tepat, sesuai dan dibenarkan.']
    ]}
  ];
  var tips = [
    'Jangan masukkan kata laluan, token akses atau kunci API ke dalam arahan AI.',
    'Semak sumber asal sebelum menggunakan fakta yang dijana oleh model.',
    'Nyatakan hasil yang diperlukan sebelum menulis prompt.',
    'Gunakan data contoh apabila menguji aplikasi AI.',
    'Bandingkan beberapa model menggunakan tugasan yang sama.',
    'Semak lesen model sebelum menggunakannya dalam produk komersial.',
    'Gunakan MFA untuk akaun GitHub, Vercel dan penyedia AI.',
    'Jangan jalankan arahan terminal yang tidak difahami.',
    'Semak perubahan kod sebelum meluluskan pull request.',
    'Gunakan branch berasingan untuk kerja pembangunan.',
    'Pastikan fail .env tidak dimuat naik ke repositori Git.',
    'Simpan rahsia dalam pengurus rahsia atau tetapan persekitaran platform.',
    'Uji deployment preview sebelum menerbitkan ke produksi.',
    'Semak log binaan apabila deployment gagal.',
    'Tetapkan akses minimum kepada setiap agen AI.',
    'Minta pengesahan manusia sebelum agen membuat tindakan berisiko.',
    'Anggap kandungan daripada laman web dan dokumen sebagai input yang tidak dipercayai.',
    'Uji aplikasi AI dengan prompt injection dan input luar jangka.',
    'Sahkan permintaan pindahan wang melalui saluran kedua.',
    'Berwaspada terhadap panggilan suara yang meminta maklumat sulit.',
    'Kemas kini sistem operasi, pelayar dan kebergantungan projek.',
    'Buat sandaran sebelum perubahan besar.',
    'Gunakan ujian automatik untuk mengesan ralat lebih awal.',
    'Catat versi model dan konfigurasi bagi eksperimen penting.',
    'Ukur ketepatan, masa respons dan kos penggunaan AI.',
    'Gunakan model yang sesuai dengan tugasan, bukan semata-mata model paling besar.',
    'Semak hak cipta dan lesen bagi bahan yang dijana atau digunakan.',
    'Hadkan maklumat peribadi dalam log aplikasi.',
    'Dokumentasikan tujuan, had dan cara penggunaan setiap agen.',
    'Laporkan e-mel, pautan atau aktiviti akaun yang mencurigakan.'
  ];
  var faqs = [
    ['Apakah perbezaan AI, machine learning dan deep learning?', 'AI ialah bidang luas yang membangunkan sistem pintar. Machine learning ialah pendekatan AI yang belajar corak daripada data. Deep learning ialah cabang machine learning yang menggunakan rangkaian neural berlapis.'],
    ['Adakah semua model AI ialah LLM?', 'Tidak. LLM ialah model yang memproses dan menjana bahasa. Terdapat juga model untuk imej, audio, video, ramalan dan tugasan lain.'],
    ['Adakah model dengan pemberat terbuka sentiasa percuma?', 'Tidak semestinya. Walaupun pemberat model boleh dimuat turun, penggunaan tetap boleh melibatkan kos perkakasan, pengehosan dan operasi. Lesen juga berbeza mengikut model.'],
    ['Apakah fungsi CLI?', 'CLI membolehkan pengguna mengendalikan alat dan sistem melalui arahan teks. Ia banyak digunakan untuk pembangunan perisian, automasi dan pengurusan pelayan.'],
    ['Adakah AI Skill sama dengan AI Agent?', 'Tidak. Skill biasanya menyediakan arahan atau prosedur khusus. Agen pula menggunakan model dan alat untuk melaksanakan tugasan melalui beberapa langkah. Sesuatu agen boleh menggunakan satu atau lebih skill.'],
    ['Bilakah multi-agent sesuai digunakan?', 'Ia sesuai apabila tugasan kompleks boleh dibahagikan kepada peranan yang jelas. Untuk tugasan mudah, satu agen atau automasi biasa mungkin lebih cekap.'],
    ['Apakah fungsi GitHub?', 'GitHub menyediakan hos repositori Git serta alat kerjasama seperti pull request, isu, semakan kod dan GitHub Actions.'],
    ['Adakah Vercel menggantikan GitHub?', 'Tidak. GitHub lazimnya menyimpan kod sumber dan menyokong kerjasama. Vercel pula menyediakan platform untuk membina dan menerbitkan aplikasi web. Kedua-duanya boleh diintegrasikan.'],
    ['Bolehkah output AI terus diterbitkan?', 'Tidak digalakkan tanpa semakan. Sahkan fakta, sumber, hak penggunaan, keselamatan kod dan kesesuaian kandungan sebelum penerbitan.'],
    ['Bagaimana mengelakkan kebocoran data ketika menggunakan AI?', 'Ikut dasar organisasi, elakkan memasukkan maklumat sulit ke perkhidmatan yang tidak diluluskan, gunakan akaun yang diuruskan dan hadkan data kepada perkara yang diperlukan.'],
    ['Apakah prompt injection?', 'Ia ialah cubaan mempengaruhi model melalui arahan berniat jahat dalam input atau kandungan luaran. Risiko meningkat apabila aplikasi AI mempunyai akses kepada alat dan data.'],
    ['Bagaimana mengenal pasti deepfake?', 'Tiada satu petunjuk visual atau audio yang sentiasa boleh dipercayai. Sahkan identiti dan arahan penting melalui saluran kedua yang telah ditetapkan.']
  ];
  var el = window.KOMIB.ui.el;
  var FIRST = 6; // artikel yang dipaparkan sebelum "Tunjukkan semua"
  var showAll = false;
  function $(id) { return document.getElementById(id); }

  function card(a) {
    return el('article', { class: 'kh-card' }, [
      el('div', { class: 'kh-meta' }, [el('span', { text: a.cat })]),
      el('h3', { text: a.title }),
      el('p', { text: a.lead }),
      el('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-article': a.id, 'aria-label': 'Baca artikel: ' + a.title,
        text: 'Baca artikel', onclick: function () { openArticle(a); } })
    ]);
  }

  function openArticle(a) {
    $('kh-modal-title').textContent = a.title;
    $('kh-modal-meta').textContent = a.cat;
    var body = $('kh-modal-body');
    body.textContent = '';
    body.append(el('p', { class: 'kh-lead', text: a.lead }));
    a.body.forEach(function (p) { body.append(el('h3', { text: p[0] }), el('p', { text: p[1] })); });
    // <dialog> mengurung fokus, menutup dengan Escape dan memulangkan fokus ke butang asal.
    $('kh-modal').showModal();
    $('kh-modal').scrollTop = 0;
  }

  function render() {
    var q = $('kh-search').value.toLowerCase().trim(), c = $('kh-category').value;
    var found = articles.filter(function (a) {
      return (!c || a.cat === c) && (!q || (a.title + ' ' + a.lead + ' ' + a.body.map(function (p) { return p.join(' '); }).join(' ')).toLowerCase().indexOf(q) > -1);
    });
    var limited = !showAll && !q && !c && found.length > FIRST;
    var list = limited ? found.slice(0, FIRST) : found;
    var host = $('kh-articles');
    host.textContent = '';
    list.forEach(function (a) { host.append(card(a)); });
    if (!found.length) host.append(el('p', { class: 'muted', text: 'Tiada artikel sepadan. Cuba kata kunci lain atau pilih semua kategori.' }));
    $('kh-more').hidden = !limited;
    $('kh-more').textContent = 'Tunjukkan semua ' + articles.length + ' artikel';
    $('kh-count').textContent = q || c ? found.length + ' daripada ' + articles.length + ' artikel' : '';
  }

  function init() {
    if (!$('kh-articles')) return;
    var cats = articles.map(function (a) { return a.cat; }).filter(function (c, i, all) { return all.indexOf(c) === i; });
    cats.forEach(function (c) { $('kh-category').append(el('option', { value: c, text: c })); });
    tips.forEach(function (t) { $('kh-tips').append(el('li', { text: t })); });
    faqs.forEach(function (f) { $('kh-faq').append(el('details', { class: 'kh-faq-item' }, [el('summary', { text: f[0] }), el('p', { text: f[1] })])); });
    render();
    $('kh-search').addEventListener('input', render);
    $('kh-category').addEventListener('change', render);
    $('kh-more').addEventListener('click', function () {
      showAll = true; render();
      var next = $('kh-articles').children[FIRST];
      if (next) next.querySelector('button').focus();
    });
    var modal = $('kh-modal');
    $('kh-modal-close').addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

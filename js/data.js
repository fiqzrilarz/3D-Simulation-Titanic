// Kandungan: bahagian kapal, kronologi, rujukan. Masa t = minit selepas pelanggaran (23:40).
const VIEWS = { // [kamera, sasaran]
  all: [[205, 52, 250], [4, 14, 0]], bow: [[188, 20, 44], [112, 9, 0]], bridge: [[108, 31, 25], [70, 19, 0]], funnel: [[72, 46, 58], [22, 28, 0]],
  boats: [[-4, 27, 48], [-46, 19, 12]], prom: [[42, 21, 52], [28, 14, 14]], nest: [[126, 36, 17], [96, 27, 0]], poop: [[-164, 30, 40], [-110, 13, 0]],
  props: [[-160, -8, 34], [-119, -4, 0]], roof: [[62, 62, 34], [18, 20, 0]], cut: [[0, 16, 262], [0, 12, 0]], boilers: [[42, 2, 70], [36, -2, 0]], engines: [[-38, 0, 52], [-38, -3, 0]], stair: [[41, 14, 40], [41, 11, 0]]
};
const PARTS = [
  { id: 'all', n: 'Keseluruhan', p: null, h: 'Kapal tiga skru, 46,328 tan kasar', t: 'Dibina Harland & Wolff di Belfast untuk White Star Line. Panjang keseluruhan 882 kaki 9 inci (269.1 m), lebar 92 kaki 6 inci (28.2 m), draf 34 kaki 7 inci (10.5 m) dengan sesaran 52,310 tan.' },
  { id: 'bow', n: 'Haluan & sauh', p: [126, 13.5, 0], h: 'Dek haluan sepanjang 125 kaki', t: 'Batang haluan hampir tegak. Di sini terletak rantai dan sauh, kapstan, palka No. 1 dan kren sauh tengah. Tingkap bulat menurun mengikut lengkung dek (sheer): dek D di haluan 13 kaki lebih tinggi daripada di tengah kapal.' },
  { id: 'nest', n: 'Sarang gagak', p: [95, 28.5, 0], h: 'Kira-kira 95 kaki di atas air', t: 'Peninjau Frederick Fleet dan Reginald Lee bertugas di sini. Fleet membunyikan loceng tiga kali dan menelefon anjungan: "Iceberg, right ahead." Tiang utama menjulang kira-kira 205 kaki di atas garis air.' },
  { id: 'bridge', n: 'Anjungan', p: [74, 21, 0], h: '190 kaki dari haluan', t: 'Rumah kemudi berada di belakang ruang terbuka yang dipasang telegraf enjin. Sayap anjungan menjulur ke kedua-dua sisi. Dari sini suis elektrik menutup 12 pintu kedap air di bilik dandang dan enjin.' },
  { id: 'funnel', n: 'Corong', p: [22.6, 40, 0], h: 'Empat corong bujur, 24½ × 19 kaki', t: 'Condong 2 inci bagi setiap kaki ketinggian (kira-kira 9.5°). Tiga yang pertama membawa asap dandang. Corong keempat berada di atas ruang turbin dan digunakan untuk pengudaraan serta asap dapur.' },
  { id: 'prom', n: 'Promenad dek A', p: [44, 16.5, 14], h: 'Skrin besi 192 kaki', t: 'Separuh hadapan dek A ditutup dengan tingkap. Inilah cara paling mudah membezakan Titanic daripada kembarnya Olympic, yang promenad dek A-nya terbuka sepenuhnya. Tingkap dek B di bawahnya juga lebih rapat.' },
  { id: 'boats', n: 'Bot penyelamat', p: [-48, 20.5, 13], h: '20 bot untuk 1,178 orang', t: '14 bot kayu (65 orang), 2 kuter kecemasan (40 orang) dan 4 bot lipat Engelhardt (47 orang), pada davit Welin. Jumlah ini hanya cukup untuk kira-kira separuh daripada orang di atas kapal.' },
  { id: 'roof', n: 'Dek bot', p: [41, 22.5, 0], h: 'Kubah, gimnasium, pelantar kompas', t: 'Kubah kaca di atas tangga besar, kuarters pegawai dan bilik Marconi di sekeliling corong pertama, bumbung lounge yang dinaikkan, serta pelantar kompas piawai antara corong kedua dan ketiga.' },
  { id: 'poop', n: 'Buritan', p: [-116, 15.5, 0], h: 'Dek poop sepanjang 105 kaki', t: 'Kawasan terbuka penumpang kelas ketiga, dengan jambatan dok untuk mengendalikan kapal semasa berlabuh. Kuartermaster Rowe berjaga di sini apabila ais melintas kurang 10 kaki dari sisi kapal.' },
  { id: 'props', n: 'Kipas & kemudi', p: [-118, -6.8, 6], h: 'Tiga kipas, satu kemudi', t: 'Kipas sisi berdiameter 23½ kaki, tiga bilah. Kipas tengah dimodelkan dengan tiga bilah mengikut buku nota Harland & Wolff; gambar lama lazimnya menunjukkan empat bilah, dan perkara ini masih dibahaskan.', dry: 1 },
  { id: 'cut', n: 'Keratan kapal', p: null, h: '15 sekatan, 16 petak', t: 'Garis merah ialah sekatan kedap air A hingga P. Sekatan C hingga J hanya sampai ke dek E, kira-kira 11 kaki di atas garis air. Apabila haluan tunduk, air melimpah dari satu petak ke petak berikutnya.', cut: 1 },
  { id: 'boilers', n: 'Bilik dandang', p: [36, -4, 0], h: '29 dandang dalam enam bilik', t: '24 dandang dua hujung dan 5 satu hujung membakar arang batu. Bunker arang (hitam) merentangi kapal di hadapan dan belakang setiap bilik.', cut: 1 },
  { id: 'engines', n: 'Bilik enjin', p: [-32, -2, 0], h: 'Dua enjin salingan dan satu turbin', t: 'Dua enjin empat silinder memutar kipas sisi. Wap terpakai kemudian memutar turbin tekanan rendah untuk kipas tengah. Kuasa berdaftar 50,000 kuasa kuda.', cut: 1 },
  { id: 'stair', n: 'Tangga besar', p: [41, 14, 0], h: 'Dari dek bot ke dek E', t: 'Tangga kelas pertama hadapan di bawah kubah kaca, antara corong pertama dan kedua. Ruang makan kelas pertama terletak di dek D di belakangnya, sepanjang 112 kaki.', cut: 1 }
];
const EVENTS = [ // [minit, tajuk, teks]
  [-1, 'Laju 22½ knot, laut tenang', 'Tiada bulan dan tiada ombak yang memecah di kaki ais, jadi ais sukar dilihat.'],
  [-.62, '"Iceberg, right ahead!"', 'Ais kelihatan kira-kira 500 ela di hadapan. Murdoch mengarahkan "hard-a-starboard", iaitu haluan membelok ke port, dan enjin diundurkan.'],
  [0, '23:40 – Ais bergesel di starboard', 'Haluan sudah berpusing kira-kira dua poin (22½°), tetapi ais di bawah air menyentuh badan kapal.'],
  [.17, 'Enam petak bocor', 'Kerosakan merentangi kira-kira 300 kaki dalam masa kurang 10 saat. Jumlah luas bukaan hanya sekitar 12 kaki persegi.'],
  [1.2, 'Kapal bergerak perlahan lalu berhenti', 'Pintu kedap air telah ditutup dari anjungan. Ais hilang di belakang.'],
  [10, '23:50 – Air 14 kaki di atas lunas', 'Lima petak hadapan dinaiki air dan kapal senget 5° ke starboard.'],
  [20, '00:00 – Bilik mel terapung', 'Dek haluan mula dinaiki air di bahagian bawah. Arahan membuka penutup bot diberikan sekitar waktu ini.'],
  [47, '00:27 – Isyarat CQD pertama', 'Operator Marconi, Phillips dan Bride, mula memanggil bantuan.'],
  [60, '00:40 – Bot 7 diturunkan', 'Bot pertama meninggalkan kapal. Roket kecemasan pertama dilancarkan pada 00:47.'],
  [100, '01:20 – Haluan turun 4°', 'Senget ke starboard hilang. Air mula kelihatan di bilik dandang 4.'],
  [115, '01:35 – Senget beralih ke port', 'Bot 13 dan 15 baru diturunkan. Dek haluan masih di atas air.'],
  [130, '01:50 – Dek telaga hadapan tenggelam', 'Kapal tunduk 5½° dan senget kira-kira 10° ke port. Roket terakhir dilancarkan sekitar 01:52.'],
  [145, '02:05 – Bot lipat D diturunkan', 'Bot terakhir yang dilancarkan dari davit. Lebih 1,500 orang masih di atas kapal.'],
  [155, '02:15 – Air mencapai anjungan', 'Kapal tunduk kira-kira 10° dan sudutnya bertambah dengan cepat. Corong pertama tumbang.'],
  [157, '02:17 – Lampu padam, kapal patah', 'Badan kapal patah berhampiran corong ketiga. Sudut sebenar ketika itu masih dibahaskan.'],
  [157.7, 'Buritan jatuh kembali', 'Bahagian buritan rebah hampir mendatar, kemudian mula dipenuhi air.'],
  [158.5, 'Buritan menegak', 'Saksi melihat buritan naik hampir tegak lurus sebelum turun.'],
  [160, '02:20 – Titanic tenggelam', 'Kira-kira 1,500 orang terkorban. Kapal Carpathia menyelamatkan lebih 700 orang selepas fajar.']
];
// Pelancaran bot mengikut jadual semakan Halpern: [nama, x, sisi (+ starboard), minit]
const BOATS = [['7', 33.5, 1, 60], ['5', 43.7, 1, 65], ['3', 54, 1, 75], ['1', 63.6, 1, 85], ['9', -33, 1, 95], ['11', -43.5, 1, 105], ['13', -53.7, 1, 110], ['15', -63.8, 1, 113],
['6', 43.7, -1, 75], ['8', 33.5, -1, 85], ['16', -63.8, -1, 100], ['12', -43.5, -1, 105], ['14', -53.7, -1, 110], ['2', 63.6, -1, 125], ['10', -33, -1, 130], ['4', 54, -1, 135], ['C', 63.6, 1, 140], ['D', 63.6, -1, 145], ['A', 56, 1, 157], ['B', 56, -1, 157]];
// Paras air tiap petak: [minit, meter di atas lunas]. Titik awal dari keterangan saksi dalam laporan British; selebihnya rekonstruksi.
const FLOOD = [
  [[0, 0], [5, 5], [45, 7], [60, 14], [75, 30]], [[0, 0], [10, 4.3], [15, 8.9], [20, 10.5], [45, 16], [75, 30]], [[0, 0], [10, 4.3], [25, 10], [40, 14.8], [80, 24], [100, 30]],
  [[0, 0], [10, 6.5], [20, 8.4], [30, 9.4], [60, 14], [100, 20], [130, 30]], [[0, 0], [2, 2.4], [10, 4], [35, 9.5], [60, 13.9], [110, 18], [135, 30]], [[0, 0], [10, 1.4], [62, 2], [68, 5], [90, 11], [105, 13.9], [135, 18], [150, 30]],
  [[0, 0], [98, 0], [101, 2], [118, 6], [135, 13.9], [150, 20], [156, 30]], [[0, 0], [128, 0], [146, 9], [154, 16], [157, 26]], [[0, 0], [142, 0], [155, 9], [157, 18], [158, 40]], [[0, 0], [149, 0], [156.5, 6], [158, 40]],
  [[0, 0], [156.9, 0], [157.6, 6], [158.6, 22], [159.5, 60]], [[0, 0], [157.1, 0], [158.2, 9], [159.2, 40]], [[0, 0], [157.5, 0], [158.6, 9], [159.4, 40]], [[0, 0], [158, 0], [159, 9], [159.6, 40]], [[0, 0], [158.6, 0], [159.7, 30]], [[0, 0], [159.2, 0], [159.9, 30]]];
const DIMS = [['Panjang keseluruhan', '882 kaki 9 inci', 269.1], ['Lebar maksimum', '92 kaki 6 inci', 28.2], ['Garis air ke dek bot', '58 kaki', 17.7], ['Draf pada malam itu', '34 kaki 7 inci', 10.5], ['Garis air ke puncak tiang', 'kira-kira 205 kaki', 62.5], ['Tinggi ais (anggaran saksi)', '50–100 kaki', 30]];
const REFS = [
  ['Laporan rasmi siasatan British dan Amerika, 1912', 'https://www.gutenberg.org/files/39415/39415-h/39415-h.htm', 'Ukuran, tinggi dek, panjang 16 petak, dandang, bot dan paras air mengikut masa.'],
  ['Siasatan British: The Collision', 'https://www.titanicinquiry.org/BOTInq/BOTReport/botRepCollision.php', 'Belokan dua poin, 37 saat, jarak 500 ela.'],
  ['Pelan sisi beranotasi, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Titanic_side_plan_annotated_English.png', 'Kedudukan corong, tiang, bot, kren dan bukaan akibat ais diukur daripada pelan ini.'],
  ['Samuel Halpern: Lifeboats, Launch Times, List and Trim II', 'https://www.titanicology.com/Titanica/LifeboatLaunchTimesList%26TrimPart2.pdf', 'Masa bot, sudut tunduk dan sudut senget mengikut masa.'],
  ['Titanic Connections: The Funnels', 'https://titanicconnections.com/tag/funnels/', 'Keratan bujur corong 24½ × 19 kaki.'],
  ['Model Monkey: Titanic funnels', 'https://www.model-monkey.com/product-page/1-400-titanic-funnels', 'Tinggi corong dan kecondongan 9.46° mengikut pelan temali Harland & Wolff.'],
  ['Mark Chirnside: Titanic’s Centre Propeller', 'https://markchirnside.co.uk/titanics-centre-propeller-dossier/', 'Bukti kipas tengah tiga bilah.'],
  ['Wikipedia: Iceberg that sank the Titanic', 'https://en.wikipedia.org/wiki/Iceberg_that_sank_the_Titanic', 'Saiz ais: tinggi 50–100 kaki, panjang kira-kira 400 kaki.'],
  ['TU Hamburg: The Sinking Sequence of RMS Titanic', 'https://www.tuhh.de/ssi/en/marine-casualty-simulations/rms-titanic', 'Simulasi kebanjiran berperingkat hingga kapal patah.']];

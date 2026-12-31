import type { Language } from '../types';

export interface Translations {
  brand: string;
  subtitle: string;
  sendWish: string;
  exploreSky: string;
  countdownHeading: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  welcome2027: string;
  celebrationSubtitle: string;
  celebrationContinue: string;
  wishesWorldwide: string;
  onlineNow: string;
  randomWish: string;
  locateMyWish: string;
  community: string;
  admin: string;
  searchPlaceholder: string;
  searchEmpty: string;
  firstWishTitle: string;
  firstWishBody: string;
  myWishNotFound: string;
  loadingSky: string;
  connectionError: string;
  retry: string;
  // Controls hint
  panZoomHint: string;
  // Composer Modal
  composeTitle: string;
  composeSubtitle: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  anonymousLabel: string;
  countryLabel: string;
  countryPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  youtubeLabel: string;
  youtubePlaceholder: string;
  youtubeValid: string;
  youtubeInvalid: string;
  youtubeLoading: string;
  starColorLabel: string;
  livePreviewLabel: string;
  previewPlaceholder: string;
  submitWish: string;
  submitting: string;
  submissionsPaused: string;
  // Validation / moderation messages
  messageTooShort: string;
  messageTooLong: string;
  messageFlagged: string;
  cooldownActive: string;
  // Launch confirmation
  launchTitle: string;
  launchPending: string;
  viewMyStar: string;
  // Wish Detail
  anonymousName: string;
  fromCountry: string;
  attachedSong: string;
  playSong: string;
  pauseSong: string;
  stopSong: string;
  sendStar: string;
  starSent: string;
  shareWish: string;
  linkCopied: string;
  reportWish: string;
  locateOnSky: string;
  // Report Modal
  reportTitle: string;
  reportSubtitle: string;
  reportReasonLabel: string;
  reasonSpam: string;
  reasonHarassment: string;
  reasonInappropriate: string;
  reasonOther: string;
  reportDetailsLabel: string;
  reportDetailsPlaceholder: string;
  submitReport: string;
  reportSubmitted: string;
  cancel: string;
  close: string;
  // Community Drawer
  tabRecent: string;
  tabTop: string;
  tabCountries: string;
  noWishesYet: string;
  noCountriesYet: string;
  starsLabel: string;
  // Admin Dashboard
  adminTitle: string;
  adminSignInPrompt: string;
  signInGoogle: string;
  signOut: string;
  notAuthorized: string;
  adminTabWishes: string;
  adminTabPending: string;
  adminTabReports: string;
  adminTabSettings: string;
  statusApproved: string;
  statusPending: string;
  statusHidden: string;
  statusRejected: string;
  actionApprove: string;
  actionHide: string;
  actionReject: string;
  actionDelete: string;
  actionResolve: string;
  actionDismiss: string;
  totalSubmitted: string;
  pendingReview: string;
  openReports: string;
  settingsHeading: string;
  targetIsoLabel: string;
  timezoneLabel: string;
  submissionsEnabledLabel: string;
  autoApproveLabel: string;
  celebrationActiveLabel: string;
  saveSettings: string;
  settingsSaved: string;
  noPendingWishes: string;
  noOpenReports: string;
  confirmDeleteWish: string;
  confirm: string;
  previewFireworks: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: 'Dear 2027',
    subtitle: 'Somewhere beneath the same sky, we all have a wish.',
    sendWish: 'Send Your Wish',
    exploreSky: 'Explore the Sky',
    countdownHeading: 'Until 2027',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    welcome2027: 'Welcome to 2027',
    celebrationSubtitle: 'May every star sent into this sky find its way home.',
    celebrationContinue: 'Continue to the Sky',
    wishesWorldwide: 'wishes in the sky',
    onlineNow: 'online now',
    randomWish: 'Random Wish',
    locateMyWish: 'My Wish',
    community: 'Community',
    admin: 'Admin',
    searchPlaceholder: 'Search wishes, names, or countries...',
    searchEmpty: 'No matching stars found in the sky.',
    firstWishTitle: 'The sky is quiet, waiting for its first star.',
    firstWishBody: 'Write a hope, a promise, or a song for 2027 and release it into the night.',
    myWishNotFound: 'You have not sent a wish from this device yet.',
    loadingSky: 'Tuning the night sky...',
    connectionError: 'Unable to reach the sky right now. Please check your connection.',
    retry: 'Try Again',
    panZoomHint: 'Drag to drift · Scroll or pinch to zoom · Select a star to read',
    composeTitle: 'Write a Letter to 2027',
    composeSubtitle: 'Your message becomes a glowing star shared across the night sky.',
    displayNameLabel: 'Display name (optional)',
    displayNamePlaceholder: 'Your name or initials',
    anonymousLabel: 'Send anonymously',
    countryLabel: 'Country (optional)',
    countryPlaceholder: 'e.g. Indonesia, Japan, Brazil',
    messageLabel: 'Your wish for 2027',
    messagePlaceholder: 'Write what you hope to carry into the new year...',
    youtubeLabel: 'YouTube song link (optional)',
    youtubePlaceholder: 'https://youtu.be/... or https://youtube.com/watch?v=...',
    youtubeValid: 'Valid YouTube link attached',
    youtubeInvalid: 'Enter a valid youtube.com or youtu.be link.',
    youtubeLoading: 'Looking up song title...',
    starColorLabel: 'Star color',
    livePreviewLabel: 'Letter preview',
    previewPlaceholder: 'Your words will appear here like starlight...',
    submitWish: 'Send to the Sky',
    submitting: 'Releasing...',
    submissionsPaused: 'Submissions are currently paused by the moderators.',
    messageTooShort: 'Please write at least 2 characters for your wish.',
    messageTooLong: 'Your wish must be 500 characters or fewer.',
    messageFlagged: 'Your message contains restricted words or spam links. It has been held for review.',
    cooldownActive: 'Please pause a moment before sending another wish.',
    launchTitle: 'Your wish has joined the sky.',
    launchPending: 'Your letter has been received and is awaiting moderator review.',
    viewMyStar: 'View my star',
    anonymousName: 'Anonymous',
    fromCountry: 'From',
    attachedSong: 'Attached song',
    playSong: 'Play song',
    pauseSong: 'Pause',
    stopSong: 'Stop',
    sendStar: 'Send a Star',
    starSent: 'Star Sent',
    shareWish: 'Share',
    linkCopied: 'Share link copied.',
    reportWish: 'Report',
    locateOnSky: 'Center in sky',
    reportTitle: 'Report a Wish',
    reportSubtitle: 'Help keep this shared sky peaceful and kind for everyone.',
    reportReasonLabel: 'Reason',
    reasonSpam: 'Spam or advertising',
    reasonHarassment: 'Harassment or hate',
    reasonInappropriate: 'Inappropriate content',
    reasonOther: 'Other',
    reportDetailsLabel: 'Details (optional)',
    reportDetailsPlaceholder: 'Add any brief context for moderators...',
    submitReport: 'Submit Report',
    reportSubmitted: 'Thank you. Moderators will review this report.',
    cancel: 'Cancel',
    close: 'Close',
    tabRecent: 'Recent',
    tabTop: 'Most Starred',
    tabCountries: 'Countries',
    noWishesYet: 'No public wishes yet. Be the first to send one.',
    noCountriesYet: 'Countries will appear here as wishes arrive.',
    starsLabel: 'stars',
    adminTitle: 'Moderation Console',
    adminSignInPrompt: 'Sign in with an authorized administrator Google account to manage wishes, reports, and New Year event settings.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    notAuthorized: 'This account does not have administrator access.',
    adminTabWishes: 'All Wishes',
    adminTabPending: 'Pending',
    adminTabReports: 'Reports',
    adminTabSettings: 'Event Settings',
    statusApproved: 'Approved',
    statusPending: 'Pending',
    statusHidden: 'Hidden',
    statusRejected: 'Rejected',
    actionApprove: 'Approve',
    actionHide: 'Hide',
    actionReject: 'Reject',
    actionDelete: 'Delete',
    actionResolve: 'Resolve',
    actionDismiss: 'Dismiss',
    totalSubmitted: 'Total Wishes',
    pendingReview: 'Pending Review',
    openReports: 'Open Reports',
    settingsHeading: 'New Year 2027 Event & Moderation',
    targetIsoLabel: 'Countdown target (ISO 8601)',
    timezoneLabel: 'Event timezone label',
    submissionsEnabledLabel: 'Allow new wish submissions',
    autoApproveLabel: 'Publish clean wishes immediately',
    celebrationActiveLabel: 'Activate Welcome to 2027 fireworks celebration',
    saveSettings: 'Save Settings',
    settingsSaved: 'Settings updated.',
    noPendingWishes: 'No wishes are waiting for review.',
    noOpenReports: 'No open moderation reports.',
    confirmDeleteWish: 'Permanently delete this wish from the sky?',
    confirm: 'Delete Permanently',
    previewFireworks: 'Launch Celebration',
  },
  id: {
    brand: 'Dear 2027',
    subtitle: 'Di suatu tempat di bawah langit yang sama, kita semua memiliki sebuah harapan.',
    sendWish: 'Kirim Harapanmu',
    exploreSky: 'Jelajahi Langit',
    countdownHeading: 'Menuju 2027',
    days: 'Hari',
    hours: 'Jam',
    minutes: 'Menit',
    seconds: 'Detik',
    welcome2027: 'Selamat Datang di 2027',
    celebrationSubtitle: 'Semoga setiap bintang yang dikirim ke langit ini menemukan jalan pulang.',
    celebrationContinue: 'Lanjutkan ke Langit',
    wishesWorldwide: 'harapan di langit',
    onlineNow: 'sedang online',
    randomWish: 'Harapan Acak',
    locateMyWish: 'Harapanku',
    community: 'Komunitas',
    admin: 'Admin',
    searchPlaceholder: 'Cari harapan, nama, atau negara...',
    searchEmpty: 'Tidak ada bintang yang cocok ditemukan.',
    firstWishTitle: 'Langit masih tenang, menanti bintang pertamanya.',
    firstWishBody: 'Tuliskan harapan, doa, atau lagu untuk 2027 dan lepaskan ke langit malam.',
    myWishNotFound: 'Kamu belum mengirim harapan dari perangkat ini.',
    loadingSky: 'Menyiapkan langit malam...',
    connectionError: 'Tidak dapat terhubung ke langit saat ini. Periksa koneksi internetmu.',
    retry: 'Coba Lagi',
    panZoomHint: 'Geser untuk menjelajah · Gulir atau cubit untuk zoom · Ketuk bintang untuk membaca',
    composeTitle: 'Tulis Surat untuk 2027',
    composeSubtitle: 'Pesanmu akan menjadi bintang bercahaya di langit malam bersama.',
    displayNameLabel: 'Nama tampilan (opsional)',
    displayNamePlaceholder: 'Namamu atau inisial',
    anonymousLabel: 'Kirim secara anonim',
    countryLabel: 'Negara (opsional)',
    countryPlaceholder: 'mis. Indonesia, Jepang, Malaysia',
    messageLabel: 'Harapanmu untuk 2027',
    messagePlaceholder: 'Tuliskan hal yang ingin kamu bawa ke tahun baru...',
    youtubeLabel: 'Tautan lagu YouTube (opsional)',
    youtubePlaceholder: 'https://youtu.be/... atau https://youtube.com/watch?v=...',
    youtubeValid: 'Tautan YouTube valid terpasang',
    youtubeInvalid: 'Masukkan tautan youtube.com atau youtu.be yang valid.',
    youtubeLoading: 'Mencari judul lagu...',
    starColorLabel: 'Warna bintang',
    livePreviewLabel: 'Pratinjau surat',
    previewPlaceholder: 'Kata-katamu akan tampil di sini seperti cahaya bintang...',
    submitWish: 'Kirim ke Langit',
    submitting: 'Melepaskan...',
    submissionsPaused: 'Pengiriman harapan sementara dijeda oleh moderator.',
    messageTooShort: 'Tuliskan setidaknya 2 karakter untuk harapanmu.',
    messageTooLong: 'Harapanmu maksimal 500 karakter.',
    messageFlagged: 'Pesanmu mengandung kata terlarang atau tautan spam dan sedang ditinjau.',
    cooldownActive: 'Tunggu sejenak sebelum mengirim harapan berikutnya.',
    launchTitle: 'Harapanmu telah bergabung di langit.',
    launchPending: 'Suratmu telah diterima dan menunggu peninjauan moderator.',
    viewMyStar: 'Lihat bintangku',
    anonymousName: 'Anonim',
    fromCountry: 'Dari',
    attachedSong: 'Lagu terlampir',
    playSong: 'Putar lagu',
    pauseSong: 'Jeda',
    stopSong: 'Berhenti',
    sendStar: 'Kirim Bintang',
    starSent: 'Bintang Terkirim',
    shareWish: 'Bagikan',
    linkCopied: 'Tautan berbagi disalin.',
    reportWish: 'Laporkan',
    locateOnSky: 'Pusatkan di langit',
    reportTitle: 'Laporkan Harapan',
    reportSubtitle: 'Bantu menjaga langit bersama ini tetap damai dan hangat untuk semua.',
    reportReasonLabel: 'Alasan',
    reasonSpam: 'Spam atau promosi',
    reasonHarassment: 'Pelecehan atau ujaran kebencian',
    reasonInappropriate: 'Konten tidak pantas',
    reasonOther: 'Lainnya',
    reportDetailsLabel: 'Keterangan (opsional)',
    reportDetailsPlaceholder: 'Tambahkan konteks singkat untuk moderator...',
    submitReport: 'Kirim Laporan',
    reportSubmitted: 'Terima kasih. Moderator akan meninjau laporan ini.',
    cancel: 'Batal',
    close: 'Tutup',
    tabRecent: 'Terbaru',
    tabTop: 'Terbanyak Bintang',
    tabCountries: 'Negara',
    noWishesYet: 'Belum ada harapan publik. Jadilah yang pertama mengirim.',
    noCountriesYet: 'Daftar negara akan tampil seiring harapan yang masuk.',
    starsLabel: 'bintang',
    adminTitle: 'Konsol Moderasi',
    adminSignInPrompt: 'Masuk dengan akun Google administrator yang sah untuk mengelola harapan, laporan, dan pengaturan acara Tahun Baru.',
    signInGoogle: 'Masuk dengan Google',
    signOut: 'Keluar',
    notAuthorized: 'Akun ini tidak memiliki akses administrator.',
    adminTabWishes: 'Semua Harapan',
    adminTabPending: 'Menunggu',
    adminTabReports: 'Laporan',
    adminTabSettings: 'Pengaturan Acara',
    statusApproved: 'Disetujui',
    statusPending: 'Menunggu',
    statusHidden: 'Disembunyikan',
    statusRejected: 'Ditolak',
    actionApprove: 'Setujui',
    actionHide: 'Sembunyikan',
    actionReject: 'Tolak',
    actionDelete: 'Hapus',
    actionResolve: 'Selesai',
    actionDismiss: 'Abaikan',
    totalSubmitted: 'Total Harapan',
    pendingReview: 'Menunggu Tinjauan',
    openReports: 'Laporan Terbuka',
    settingsHeading: 'Pengaturan Tahun Baru 2027 & Moderasi',
    targetIsoLabel: 'Target hitung mundur (ISO 8601)',
    timezoneLabel: 'Label zona waktu acara',
    submissionsEnabledLabel: 'Izinkan pengiriman harapan baru',
    autoApproveLabel: 'Terbitkan harapan aman secara langsung',
    celebrationActiveLabel: 'Aktifkan perayaan kembang api Selamat Datang 2027',
    saveSettings: 'Simpan Pengaturan',
    settingsSaved: 'Pengaturan berhasil diperbarui.',
    noPendingWishes: 'Tidak ada harapan yang menunggu tinjauan.',
    noOpenReports: 'Tidak ada laporan moderasi terbuka.',
    confirmDeleteWish: 'Hapus permanen harapan ini dari langit?',
    confirm: 'Hapus Permanen',
    previewFireworks: 'Mulai Perayaan',
  },
};

export function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem('dear2027_lang');
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // ignore storage errors
  }
  const navLang = (navigator.language || '').toLowerCase();
  return navLang.startsWith('id') ? 'id' : 'en';
}
